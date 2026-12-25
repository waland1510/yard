import * as THREE from 'three';
import { allNodes } from '../../core/map-data';
import { ALL_EDGES } from '../../game/london-coords';
import type { AerialPlan } from '../aerial-plan';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';
import { cityPosition } from '../night-scale';
import { makeRng, pickFloat } from '../rng';
import { dollPaint } from './film-dusk';
import { offshore } from './film-map';

const [TRUNK, FROND, TIP] = [0xc48a72, 0x3fae94, 0xa6ecc0].map((colour) => new THREE.Color(colour));

function palmShape(fronds: number) {
  const [positions, normals, colours]: [number[], number[], number[]] = [[], [], []];
  const corner = (x: number, y: number, z: number, colour: THREE.Color, up: number) => {
    positions.push(x, y, z);
    normals.push(x * (1 - up), up, z * (1 - up));
    colours.push(colour.r, colour.g, colour.b);
  };
  for (let i = 0; i < 3; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 3) * Math.PI * 2);
    corner(Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045, TRUNK, 0.2);
    corner(Math.cos(b) * 0.045, 0, Math.sin(b) * 0.045, TRUNK, 0.2);
    corner(0, 0.94, 0, TRUNK, 0.2);
  }
  for (let i = 0; i < fronds; i++) {
    const angle = (i / fronds) * Math.PI * 2;
    const [c, s, w] = [Math.cos(angle), Math.sin(angle), 0.095];
    const [near, far] = [
      { r: 0.27, y: 1.04 },
      { r: 0.58, y: 0.7 },
    ];
    corner(0, 0.92, 0, FROND, 0.9);
    corner(c * near.r - s * w, near.y, s * near.r + c * w, FROND, 0.9);
    corner(c * near.r + s * w, near.y, s * near.r - c * w, FROND, 0.9);
    corner(c * near.r - s * w, near.y, s * near.r + c * w, FROND, 0.9);
    corner(c * far.r, far.y, s * far.r, TIP, 0.9);
    corner(c * near.r + s * w, near.y, s * near.r - c * w, FROND, 0.9);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

function toSegment(x: number, z: number, a: THREE.Vector3, b: THREE.Vector3) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

/** Along the beach, along the lagoon and, where the streets are laid out, down both sides of the boulevards. */
export function buildPalms(group: THREE.Group, plan: AerialPlan | null) {
  const fine = plan !== null;
  const rng = makeRng(0x9a1a);
  const places: { x: number; z: number; tall: number }[] = [];
  const stops = allNodes().map(({ id }) => cityPosition(id));
  const roads = ALL_EDGES.filter(({ kind }) => kind === 'taxi' || kind === 'bus').map(
    ({ a, b }) => [cityPosition(a), cityPosition(b)] as const
  );
  const course = RIVER.getSpacedPoints(300);

  const beach = fine ? 300 : 130;
  for (let i = 0; i <= beach; i++) {
    const { x, z } = offshore(i / beach, pickFloat(rng, -1.5, -0.7));
    if (course.some((p) => Math.hypot(p.x - x, p.z - z) < RIVER_HALF_WIDTH + 1)) continue;
    places.push({ x, z, tall: pickFloat(rng, 0.8, 1.25) });
  }
  const banks = fine ? 260 : 120;
  for (let i = 0; i <= banks; i++) {
    const [at, along] = [RIVER.getPointAt(i / banks), RIVER.getTangentAt(i / banks)];
    if (Math.abs(at.x) > 64) continue;
    const out = (i % 2 ? 1 : -1) * (RIVER_HALF_WIDTH + 0.34);
    const [x, z] = [at.x - along.z * out, at.z + along.x * out];
    if (stops.some((stop) => Math.hypot(stop.x - x, stop.z - z) < 0.9)) continue;
    if (roads.some(([a, b]) => toSegment(x, z, a, b) < 0.36)) continue;
    places.push({ x, z, tall: pickFloat(rng, 0.62, 0.86) });
  }
  if (plan) {
    const { at, major } = plan.lamps;
    for (let i = 0; i < major; i += 5) {
      const [x, z] = [at[i * 2], at[i * 2 + 1]];
      if (stops.some((stop) => Math.hypot(stop.x - x, stop.z - z) < 0.8)) continue;
      if (course.some((p) => Math.hypot(p.x - x, p.z - z) < RIVER_HALF_WIDTH + 0.3)) continue;
      places.push({ x, z, tall: pickFloat(rng, 0.5, 0.68) });
    }
  }

  const palms = new THREE.InstancedMesh(palmShape(fine ? 8 : 6), dollPaint(), places.length);
  palms.name = 'palms';
  palms.frustumCulled = false;
  const [pose, tone] = [new THREE.Object3D(), new THREE.Color()];
  places.forEach(({ x, z, tall }, i) => {
    pose.position.set(x, 0.02, z);
    pose.rotation.set(pickFloat(rng, -0.12, 0.12), rng() * 6, pickFloat(rng, -0.12, 0.12));
    pose.scale.setScalar(tall);
    pose.updateMatrix();
    palms.setMatrixAt(i, pose.matrix);
    palms.setColorAt(i, tone.setScalar(pickFloat(rng, 0.8, 1.2)));
  });
  group.add(palms);
}
