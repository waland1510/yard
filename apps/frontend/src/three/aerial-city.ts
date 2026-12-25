import * as THREE from 'three';
import { cityMaterial, roadMaterial, speckled } from './aerial-paint';
import { type AerialPlan, type Plot, planLondon, type Road } from './aerial-plan';
import { farBlock, flatBlock, glassTower, terrace } from './aerial-shapes';
import { buildSights } from './aerial-sights';
import { paintTexture } from './canvas-textures';
import type { CityLook, CityPaint, CityShape, Light } from './city-look';
import { RIVER, RIVER_HALF_WIDTH } from './night-river';
import { glowTexture } from './night-sky';
import { makeRng, pickFloat } from './rng';

const CHUNK = { x: 44, z: 34 };

function raise(group: THREE.Group, plots: readonly Plot[], shapes: readonly CityShape[], material: THREE.Material) {
  const sites = new Map<string, { shape: CityShape; plots: Plot[] }>();
  for (const plot of plots) {
    const fit = Math.min(...shapes.map(({ wide }) => Math.abs(wide - plot.wide)));
    const fitting = shapes.filter(({ wide }) => Math.abs(wide - plot.wide) <= fit + 1e-6);
    const shape = fitting[Math.floor(plot.seed * fitting.length)];
    const key = `${shapes.indexOf(shape)}:${Math.floor(plot.x / CHUNK.x)}:${Math.floor(plot.z / CHUNK.z)}`;
    const site = sites.get(key) ?? { shape, plots: [] };
    site.plots.push(plot);
    sites.set(key, site);
  }
  const pose = new THREE.Object3D();
  for (const { shape, plots: here } of sites.values()) {
    const geometry = shape.geometry.clone();
    const traits = new Float32Array(here.length * 4);
    const block = new THREE.InstancedMesh(geometry, material, here.length);
    here.forEach(({ x, z, turn, wide, deep, tall, seed, glow, shops }, i) => {
      pose.position.set(x, 0, z);
      pose.rotation.set(0, turn, 0);
      pose.scale.set(wide / shape.wide, tall, deep / shape.deep);
      pose.updateMatrix();
      block.setMatrixAt(i, pose.matrix);
      traits.set([seed, glow, (seed * 13.7) % 1, shops ? 1 : 0], i * 4);
    });
    geometry.setAttribute('trait', new THREE.InstancedBufferAttribute(traits, 4));
    group.add(block);
  }
  for (const { geometry } of shapes) geometry.dispose();
}

const terraces = (sizes: readonly (readonly [number, number, number])[], kitchens: boolean): CityShape[] =>
  sizes.map(([wide, deep, stacks], i) => ({
    geometry: terrace(wide, deep, 0x7e1 + i * 7 + stacks, stacks, kitchens),
    wide,
    deep,
  }));

const block = (geometry: THREE.BufferGeometry): CityShape => ({ geometry, wide: 1, deep: 1 });

function layRoads(roads: readonly Road[], material: THREE.Material) {
  const strips = roads.flatMap((road) => {
    const whole = { road, from: 0, to: road.length, height: 0.05 };
    return road.bridge ? [whole, { road, from: road.bridge[0], to: road.bridge[1], height: 0.158 }] : [whole];
  });
  const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const stretch = new Float32Array(strips.length * 3);
  const mesh = new THREE.InstancedMesh(geometry, material, strips.length);
  const pose = new THREE.Object3D();
  strips.forEach(({ road, from, to, height }, i) => {
    pose.position
      .copy(road.a)
      .lerp(road.b, (from + to) / 2 / road.length)
      .setY(height);
    pose.rotation.set(0, road.turn, 0);
    pose.scale.set(0.4, 1, to - from);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    stretch.set([road.seed, from, road.length], i * 3);
  });
  geometry.setAttribute('stretch', new THREE.InstancedBufferAttribute(stretch, 3));
  mesh.frustumCulled = false;
  return mesh;
}

interface Speck {
  at: readonly [number, number, number];
  girth: number;
  colour: Light;
}

function scatter(specks: readonly Speck[], material: THREE.PointsMaterial) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      specks.flatMap(({ at }) => [...at]),
      3
    )
  );
  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      specks.flatMap(({ colour }) => [...colour]),
      3
    )
  );
  geometry.setAttribute(
    'girth',
    new THREE.Float32BufferAttribute(
      specks.map(({ girth }) => girth),
      1
    )
  );
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

function crownTexture() {
  const rng = makeRng(0x7ee);
  return paintTexture(64, 64, (ctx) => {
    for (let i = 0; i < 46; i++) {
      const [turn, out] = [rng() * Math.PI * 2, Math.sqrt(rng()) * 21];
      const [x, y] = [32 + Math.cos(turn) * out, 33 + Math.sin(turn) * out * 0.9];
      const light = Math.round(95 + (1 - y / 64) * 120 + rng() * 40);
      ctx.fillStyle = `rgb(${light}, ${light}, ${light})`;
      ctx.beginPath();
      ctx.arc(x, y, pickFloat(rng, 4, 9), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

const EMBANKMENT = 0.13;

function lampsAndTrees({ lamps, trees }: AerialPlan, { lamps: { main, side, pale: white, bank }, leaves }: CityPaint) {
  const rng = makeRng(0x1a3);
  const [lights, crowns]: [Speck[], Speck[]] = [[], []];
  for (let i = 0; i < lamps.at.length / 2; i++) {
    const [x, z] = [lamps.at[i * 2], lamps.at[i * 2 + 1]];
    const major = i < lamps.major;
    const pale = !major && rng() < 0.35;
    lights.push({
      at: [x, major ? 0.24 : 0.17, z],
      girth: major ? 0.25 : pickFloat(rng, 0.15, 0.2),
      colour: pale ? white : major ? main : side,
    });
  }
  const crown = (x: number, z: number, girth: number) => {
    const tone = pickFloat(rng, 0.7, 1.35);
    crowns.push({ at: [x, girth * 0.17, z], girth, colour: [leaves[0] * tone, leaves[1] * tone, leaves[2] * tone] });
  };
  for (let i = 0; i < trees.length; i += 2) crown(trees[i], trees[i + 1], pickFloat(rng, 0.42, 0.86));
  const banks = Math.round(RIVER.getLength() / 0.62);
  for (let i = 0; i < banks; i++) {
    const at = RIVER.getPointAt(i / banks);
    if (Math.abs(at.x) > 80) continue;
    const along = RIVER.getTangentAt(i / banks);
    for (const side of [-1, 1]) {
      const [nx, nz] = [-along.z * side, along.x * side];
      const edge = RIVER_HALF_WIDTH + 0.03;
      lights.push({ at: [at.x + nx * edge, 0.24, at.z + nz * edge], girth: 0.23, colour: bank });
      if (i % 2)
        crown(
          at.x + nx * (edge + 0.15) + along.x * 0.3,
          at.z + nz * (edge + 0.15) + along.z * 0.3,
          pickFloat(rng, 0.4, 0.6)
        );
    }
  }
  return { lights, crowns };
}

function embankment(color: number) {
  const steps = 460;
  const positions: number[] = [];
  const index: number[] = [];
  for (const side of [-1, 1]) {
    const base = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const at = RIVER.getPointAt(i / steps);
      const along = RIVER.getTangentAt(i / steps);
      for (const [out, y] of [
        [-0.01, 0],
        [0, EMBANKMENT],
        [0.05, EMBANKMENT],
        [0.06, 0.02],
      ]) {
        const reach = side * (RIVER_HALF_WIDTH + out);
        positions.push(at.x - along.z * reach, y, at.z + along.x * reach);
      }
      if (i === steps) continue;
      for (let k = 0; k < 3; k++) {
        const a = base + i * 4 + k;
        index.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
}

function lawns(parks: AerialPlan['parks'], paint: CityPaint) {
  const group = new THREE.Group();
  const disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const grass = new THREE.MeshBasicMaterial({ color: paint.grass });
  const pond = new THREE.MeshBasicMaterial({ color: paint.pond });
  for (const { x, z, wide, deep, lake } of parks) {
    const lawn = new THREE.Mesh(disc, grass);
    lawn.position.set(x, 0.012, z);
    lawn.scale.set(wide, 1, deep);
    group.add(lawn);
    if (!lake) continue;
    const water = new THREE.Mesh(disc, pond);
    water.position.set(x + wide * 0.1, 0.02, z - deep * 0.1);
    water.scale.set(wide * 0.48, 1, deep * 0.22);
    group.add(water);
  }
  return group;
}

const londonHouses = {
  rows: () =>
    terraces(
      [
        [2.3, 0.36, 5],
        [2.3, 0.36, 4],
        [0.7, 0.36, 2],
      ],
      true
    ),
  frontages: () =>
    terraces(
      [
        [0.62, 0.44, 1],
        [0.95, 0.44, 2],
        [1.25, 0.44, 3],
        [1.6, 0.44, 3],
      ],
      false
    ),
  blocks: () => [1, 2].map((seed) => block(flatBlock(seed))),
  towers: () => [1, 2, 3].map((seed) => block(glassTower(seed))),
  outskirts: () => [block(farBlock())],
};
const DISTRICTS = ['rows', 'frontages', 'blocks', 'towers', 'outskirts'] as const;

export function buildAerialCity(look: CityLook, keep: <T extends THREE.Texture>(texture: T) => T) {
  const { paint } = look;
  const plan = planLondon(look.clearings);
  const group = new THREE.Group();
  const walls = cityMaterial(paint);
  const roads = roadMaterial(paint);
  const own = look.houses?.() ?? {};
  for (const district of DISTRICTS) raise(group, plan[district], own[district] ?? londonHouses[district](), walls);

  const { lights, crowns } = lampsAndTrees(plan, paint);
  group.add(
    layRoads(plan.roads, roads),
    lawns(plan.parks, paint),
    embankment(paint.embankment),
    buildSights(plan, look),
    scatter(crowns, speckled({ map: keep(crownTexture()), size: 1, alphaTest: 0.5 })),
    scatter(
      lights,
      speckled({
        map: keep(glowTexture()),
        size: 1,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  return {
    group,
    plan,
    tick: (t: number) => {
      roads.uniforms.time.value = t;
    },
  };
}
