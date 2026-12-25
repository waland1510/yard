import * as THREE from 'three';
import { ST_PAULS, TOWER_HILL, WATERLOO } from '../core/map-data';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import type { SightName } from './aerial-plan';
import { paintTexture } from './canvas-textures';
import type { CityLook, CityPaint } from './city-look';
import { RIVER, RIVER_HALF_WIDTH } from './night-river';
import { cityPosition } from './night-scale';
import { glowTexture } from './night-sky';
import { makeRng, pickFloat } from './rng';

const ROAD_CLEARANCE = 0.62;

function distanceToSegment(px: number, pz: number, a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const length = dx * dx + dz * dz;
  const t = length === 0 ? 0 : THREE.MathUtils.clamp(((px - a.x) * dx + (pz - a.z) * dz) / length, 0, 1);
  return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
}

function windowTexture(seed: number, { wall, dark, warm, cool }: CityPaint['plain']): THREE.CanvasTexture {
  const rng = makeRng(seed);
  return paintTexture(64, 128, (ctx) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 64, 128);
    for (let y = 6; y < 122; y += 11) {
      for (let x = 5; x < 58; x += 11) {
        const lit = rng() < 0.42;
        ctx.fillStyle = lit ? (rng() < 0.8 ? warm : cool) : dark;
        ctx.globalAlpha = lit ? pickFloat(rng, 0.45, 1) : 1;
        ctx.fillRect(x, y, 6, 7);
      }
    }
    ctx.globalAlpha = 1;
  });
}

type Has = (sight: SightName) => boolean;

function buildSkyline(material: THREE.Material, has: Has): THREE.Group {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, node: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(cityPosition(node)).add(new THREE.Vector3(x, y, z));
    group.add(mesh);
    return mesh;
  };

  if (has('wheel')) {
    add(new THREE.TorusGeometry(2, 0.07, 8, 48), WATERLOO, -1.5, 2.3, 1.5).name = 'eye';
    for (let i = 0; i < 6; i++) {
      const spoke = add(new THREE.CylinderGeometry(0.015, 0.015, 4, 4), WATERLOO, -1.5, 2.3, 1.5);
      spoke.rotation.z = (i * Math.PI) / 6;
    }
  }

  if (has('stPauls')) {
    add(new THREE.CylinderGeometry(0.85, 0.95, 1.5, 20), ST_PAULS, 1.4, 0.75, 1.4);
    add(new THREE.SphereGeometry(0.85, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ST_PAULS, 1.4, 1.5, 1.4);
    add(new THREE.ConeGeometry(0.12, 1.1, 8), ST_PAULS, 1.4, 2.8, 1.4);
  }

  if (!has('tower')) return group;
  for (const [x, z] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ]) {
    add(new THREE.CylinderGeometry(0.26, 0.28, 2, 10), TOWER_HILL, 1.8 + x, 1, 1.8 + z);
    add(new THREE.ConeGeometry(0.32, 0.6, 10), TOWER_HILL, 1.8 + x, 2.3, 1.8 + z);
  }
  add(new THREE.BoxGeometry(1.5, 1.5, 1.5), TOWER_HILL, 1.8, 0.75, 1.8);
  return group;
}

export function buildPlainCity(
  { paint: { plain }, without, clearings }: CityLook,
  keep: <T extends THREE.Texture>(texture: T) => T
): THREE.Group {
  const group = new THREE.Group();
  const rng = makeRng(24);
  const has: Has = (sight) => !without.includes(sight);
  const riverPoints = RIVER.getSpacedPoints(160);

  const roads = ALL_EDGES.filter((e) => e.kind === 'taxi' || e.kind === 'bus').map((e) => ({
    a: cityPosition(e.a),
    b: cityPosition(e.b),
  }));
  const lamps: number[] = [];
  const tarmac = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: plain.road }),
    roads.length
  );
  const pose = new THREE.Object3D();
  roads.forEach(({ a, b }, i) => {
    const length = a.distanceTo(b);
    pose.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2);
    pose.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
    pose.scale.set(0.34, 1, length);
    pose.updateMatrix();
    tarmac.setMatrixAt(i, pose.matrix);
    for (let d = 0.6; d < length; d += 1.15) {
      const p = a.clone().lerp(b, d / length);
      lamps.push(p.x + pickFloat(rng, -0.16, 0.16), 0.24, p.z + pickFloat(rng, -0.16, 0.16));
    }
  });
  tarmac.frustumCulled = false;
  group.add(tarmac);

  const lampGeometry = new THREE.BufferGeometry();
  lampGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  const lampPoints = new THREE.Points(
    lampGeometry,
    new THREE.PointsMaterial({
      map: keep(glowTexture()),
      color: new THREE.Color(...plain.lamp),
      size: 0.42,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(lampPoints);

  const stops = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14),
    new THREE.MeshBasicMaterial({ color: plain.stop }),
    ALL_NODE_IDS.length
  );
  pose.rotation.set(0, 0, 0);
  pose.scale.setScalar(1);
  ALL_NODE_IDS.forEach((id, i) => {
    pose.position.copy(cityPosition(id, 0.1));
    pose.updateMatrix();
    stops.setMatrixAt(i, pose.matrix);
  });
  stops.frustumCulled = false;
  group.add(stops);

  const skylineMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(...plain.skyline) });
  group.add(buildSkyline(skylineMaterial, has));
  const monuments = (
    [
      ['wheel', WATERLOO, -1.5, 1.5],
      ['stPauls', ST_PAULS, 1.4, 1.4],
      ['tower', TOWER_HILL, 1.8, 1.8],
    ] as const
  )
    .filter(([sight]) => has(sight))
    .map(([, node, x, z]) => cityPosition(node).add(new THREE.Vector3(x, 0, z)));

  const plots: THREE.Matrix4[][] = [[], [], []];
  for (let x = -116; x <= 116; x += 1.45) {
    for (let z = -96; z <= 96; z += 1.45) {
      const px = x + pickFloat(rng, -0.25, 0.25);
      const pz = z + pickFloat(rng, -0.25, 0.25);
      if (riverPoints.some((p) => Math.hypot(p.x - px, p.z - pz) < RIVER_HALF_WIDTH + 0.9)) continue;
      if (clearings.some((c) => Math.hypot(c.x - px, c.z - pz) < c.radius)) continue;
      if (monuments.some((p) => Math.hypot(p.x - px, p.z - pz) < 2.5)) continue;
      if (roads.some(({ a, b }) => distanceToSegment(px, pz, a, b) < ROAD_CLEARANCE)) continue;
      const tower = rng() < 0.035;
      const height = tower ? pickFloat(rng, 2.4, 4.6) : pickFloat(rng, 0.45, 1.5);
      const width = pickFloat(rng, 0.6, 0.95);
      pose.position.set(px, height / 2, pz);
      pose.scale.set(width, height, pickFloat(rng, 0.6, 0.95));
      pose.updateMatrix();
      plots[Math.floor(rng() * plots.length)].push(pose.matrix.clone());
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const roof = new THREE.MeshBasicMaterial({ color: plain.roof });
  plots.forEach((plot, variant) => {
    const map = keep(windowTexture(700 + variant, plain));
    const wall = (shade: number) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(shade) });
    const [bright, dim] = [wall(1.15), wall(0.7)];
    const block = new THREE.InstancedMesh(box, [bright, dim, roof, roof, bright, dim], plot.length);
    plot.forEach((matrix, i) => {
      block.setMatrixAt(i, matrix);
    });
    block.frustumCulled = false;
    group.add(block);
  });
  return group;
}
