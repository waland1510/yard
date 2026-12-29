import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { evenSnow } from './even-snow';
import type { Grove } from './foliage';
import { grassTufts, type Tuft } from './grass-tufts';
import { GROUND_TILE, groundMaterial } from './ground-surfaces';
import { landmarkDetails } from './landmark-details';
import { patchMaterial } from './material-patch';
import { makeRng, pickFloat, pickFrom } from './rng';
import { WATER_LEVEL } from './serpentine';

type Rng = () => number;

const SHORE: readonly (readonly [depth: number, out: number])[] = [
  [6.9, 11.2],
  [8.2, 7.4],
  [10, 5.1],
  [12.4, 4.9],
  [14.6, 7],
  [17, 10.4],
  [22, 11.4],
  [30, 13.2],
  [41, 16.5],
  [52, 20],
  [64, 27],
];
const NEAR = 7.5;
const DECK = 23.4;
const FAR = 54;
const BACK = 79;
const WIDE = 92;
/** Past the ends of the boardwalk the lawn meets the pavement, and rises from it. */
const VERGE = { from: 5.3, foot: 0.045, slope: 0.3, to: 12 } as const;

function outAt(depth: number): number {
  const next = SHORE.findIndex(([at]) => at >= depth);
  if (next <= 0) return SHORE[next === 0 ? 0 : SHORE.length - 1][1];
  const [[from, a], [to, b]] = [SHORE[next - 1], SHORE[next]];
  const t = (depth - from) / (to - from);
  return a + (b - a) * t * t * (3 - 2 * t);
}

const ripple = (v: number) => Math.sin(v * 1.7) * 0.22 + Math.sin(v * 3.9 + 1) * 0.12;

const farAt = (x: number) => FAR + 0.6 + 0.6 * Math.sin(x * 0.11) + ripple(x);

function nearAt(out: number): number {
  if (out > DECK) return 5.36;
  return NEAR - 0.95 * THREE.MathUtils.smoothstep(out, 9, 13);
}

const isVerge = (x: number, depth: number) => Math.abs(x) > DECK && depth < VERGE.to;

export function bankHeight(x: number, z: number): number {
  const [out, depth] = [Math.abs(x), -z];
  const beside = Math.min(
    out - outAt(depth) + ripple(depth + Math.sign(x)),
    depth - nearAt(out) + ripple(out) * (out > 13 ? 0.15 : 0.8)
  );
  const verge = isVerge(x, depth) ? VERGE.foot + (depth - VERGE.from) * VERGE.slope : Number.POSITIVE_INFINITY;
  const inland = Math.max(beside, depth - farAt(x));
  if (inland < 0) return Math.min(verge, WATER_LEVEL + inland * 0.6);
  const swell = 0.16 * Math.sin(x * 0.31 + 1) * Math.sin(z * 0.27) + 0.05 * Math.sin(x * 1.3) * Math.cos(z * 1.1);
  const bank =
    WATER_LEVEL +
    0.42 * (1 - Math.exp(-inland * 1.9)) +
    0.62 * (1 - Math.exp(-inland * 0.24)) +
    swell * Math.min(1, inland / 3);
  return Math.min(verge, bank);
}

const steps = (count: number, at: (t: number) => number) => Array.from({ length: count + 1 }, (_, i) => at(i / count));

function lawn(across: readonly number[], depths: readonly number[]): THREE.BufferGeometry {
  const [position, uv, colour]: [number[], number[], number[]] = [[], [], []];
  const index: number[] = [];
  const tone = new THREE.Color();
  const mud = new THREE.Color(0x66583c);
  depths.forEach((depth, row) => {
    across.forEach((x, column) => {
      const z = -depth;
      const y = bankHeight(x, z);
      position.push(x, y, z);
      uv.push(x / GROUND_TILE.grass, z / GROUND_TILE.grass);
      const wet = isVerge(x, depth) ? 0 : 1 - THREE.MathUtils.smoothstep(y, WATER_LEVEL - 0.05, WATER_LEVEL + 0.32);
      tone.setScalar(0.86 + 0.14 * Math.sin(x * 0.7) * Math.cos(z * 0.6)).lerp(mud, wet * 0.85);
      colour.push(tone.r, tone.g, tone.b);
      if (row === depths.length - 1 || column === across.length - 1) return;
      const at = row * across.length + column;
      const [right, back] = [at + 1, at + across.length];
      index.push(at, right, back, right, back + 1, back);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const GREENS = [0x6f7d3a, 0x7f8a42, 0x5d6d33, 0x8f8f4c] as const;
const REEDS = [0x6b7638, 0x7d8240, 0x8d8649, 0x5b6a34] as const;

function meadow(rng: Rng): Tuft[] {
  const tufts: Tuft[] = [];
  while (tufts.length < 1650) {
    const depth = NEAR + 0.05 + rng() ** 1.6 * 13;
    const x = (rng() < 0.5 ? -1 : 1) * (4.4 + rng() * 14);
    const y = bankHeight(x, -depth);
    if (y < WATER_LEVEL + 0.03) continue;
    const edge = y < WATER_LEVEL + 0.3;
    const height = edge ? pickFloat(rng, 0.2, 0.46) : pickFloat(rng, 0.09, 0.21);
    const colour = new THREE.Color(pickFrom(rng, GREENS)).multiplyScalar(pickFloat(rng, 0.7, 1.05));
    tufts.push({ at: [x, y - 0.02, -depth], height, spread: pickFloat(rng, 0.2, 0.42), colour });
  }
  return tufts;
}

function reedBed(rng: Rng): Tuft[] {
  return Array.from({ length: 170 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const clump = Math.floor(rng() * 5);
    const x = side * (2.5 + clump * 1.7 + (rng() + rng() - 1) * 0.9);
    const z = -6.86 - rng() * (0.5 + clump * 0.12);
    const colour = new THREE.Color(pickFrom(rng, REEDS)).multiplyScalar(pickFloat(rng, 0.75, 1.1));
    return {
      at: [x, WATER_LEVEL - 0.1, z],
      height: pickFloat(rng, 0.62, 1.42),
      spread: pickFloat(rng, 0.2, 0.36),
      colour,
    };
  });
}

function bulrushes(group: THREE.Group, rng: Rng) {
  const { block, round, addTo } = landmarkDetails();
  const stem = new THREE.MeshStandardMaterial({ color: 0x77743d, roughness: 0.9 });
  const head = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 1 });
  const velvet = new THREE.CapsuleGeometry(1, 5, 4, 10).scale(1, 1 / 7, 1);
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (2.5 + rng() * 6.6);
    const z = -6.9 - rng() * 0.8;
    const tall = pickFloat(rng, 0.8, 1.46);
    const lean = (rng() - 0.5) * 0.2;
    const top = [x - Math.sin(lean) * tall, WATER_LEVEL + Math.cos(lean) * tall] as const;
    block(stem, (x + top[0]) / 2, (WATER_LEVEL + top[1]) / 2, z, 0.008, tall, 0.008, 0, round, lean);
    block(head, top[0], top[1], z, 0.019, 0.15, 0.019, 0, velvet, lean);
    block(stem, top[0] - Math.sin(lean) * 0.12, top[1] + 0.12, z, 0.004, 0.12, 0.004, 0, round, lean);
  }
  addTo(group);
}

const WOODS = [0x72793c, 0x868543, 0xa98338, 0x8f5a30, 0xb8963f, 0x7a8040] as const;

export function plantBanks(grove: Grove, rng: Rng, isTaken: (x: number, z: number) => boolean) {
  const tree = (species: 'plane' | 'lime', x: number, z: number, height: number, detail: number) =>
    grove.tree(species, [x, bankHeight(x, z) - 0.06, z], height, pickFrom(rng, WOODS), detail);
  for (let i = 0; i < 84; i++) tree('plane', (rng() - 0.5) * 150, -(FAR + 2) - rng() * 19, pickFloat(rng, 8, 13), 0.18);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const [x, z] = [side * (15 + 0.4 * i + (i % 2) * 5.4 + rng() * 1.8), -12 - 2.1 * i];
      tree(i % 3 ? 'plane' : 'lime', x, z, pickFloat(rng, 9.5, 14.5), i < 5 ? 0.9 : 0.4);
      const spread = [pickFloat(rng, 1, 1.9), pickFloat(rng, 0.6, 1.2), pickFloat(rng, 1, 1.7)] as const;
      const [bx, bz] = [x - pickFloat(rng, 1.6, 2.6) * side, z - rng()];
      grove.bush([bx, bankHeight(bx, bz) + spread[1] * 0.4, bz], spread, pickFrom(rng, WOODS), {
        cards: 90,
        leaf: 0.5,
      });
    }
    for (let i = 0; i < 16; i++) {
      const [x, z] = [side * pickFloat(rng, 26, 80), -14 - rng() * 40];
      if (!isTaken(x, z)) tree('plane', x, z, pickFloat(rng, 9, 15), 0.3);
    }
    const [x, z] = [side * 8.7, side < 0 ? -10.7 : -12.7];
    grove.tree('willow', [x, bankHeight(x, z) - 0.06, z], 11.2, 0xb4ac4e);
    for (let i = 0; i < 15; i++) {
      const [bx, bz] = [x + (rng() - 0.3) * 6 * side, z + (rng() - 0.5) * 4.4];
      const size = pickFloat(rng, 0.28, 0.62);
      const y = bankHeight(bx, bz);
      if (y < WATER_LEVEL + 0.2) continue;
      grove.bush([bx, y + size * 0.3, bz], [size, size * 0.75, size], pickFrom(rng, WOODS), { cards: 45, leaf: 0.55 });
    }
  }
}

/** `evenSnow` stops at the waterline, and the verge lies as low as that. */
function snowyVerge<T extends THREE.Material>(lawn: T): T {
  const verge = `step( ${DECK.toFixed(1)}, abs( coverAt.z ) ) * step( coverAt.x, ${VERGE.to.toFixed(1)} )`;
  return patchMaterial(lawn, 'snowy-verge', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'coverAt.y + ( coverWide',
      `coverAt.y + ${verge} + ( coverWide`
    );
  });
}

export function parkBanks(group: THREE.Group): (t: number) => void {
  const material = snowyVerge(
    evenSnow(groundMaterial('grass', { quality: 'high', tint: 0xc6c48c, vertexColors: true }), WATER_LEVEL - 0.02)
  );
  material.userData.surface = 'none';
  const beside = steps(52, (t) => 5.3 + (FAR - 5.3) * t ** 1.8);
  const right = steps(64, (t) => 4 + (WIDE - 4) * t ** 2.2);
  const left = right.map((x) => -x).reverse();
  const across = steps(56, (t) => WIDE * (2 * t - 1));
  const lawns = [
    lawn(left, beside),
    lawn(right, beside),
    lawn(
      across,
      steps(9, (t) => FAR - 0.8 + (BACK - FAR) * t ** 2)
    ),
  ];
  const ground = new THREE.Mesh(mergeGeometries(lawns), material);
  for (const each of lawns) each.dispose();
  ground.name = 'park-banks';
  ground.receiveShadow = true;
  group.add(ground);
  const grass = grassTufts(meadow(makeRng(1730)), { seed: 5, slender: 0.03 });
  const reeds = grassTufts(reedBed(makeRng(1851)), { seed: 9, slender: 0.045 });
  bulrushes(group, makeRng(1826));
  group.add(grass.mesh, reeds.mesh);
  return (t) => {
    grass.tick(t);
    reeds.tick(t);
  };
}
