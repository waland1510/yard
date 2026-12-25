import * as THREE from 'three';
import { CONE, DISC, DRUM, RING, TRIANGLE } from '../front-shapes';
import { type StreetKit, tinted } from '../street-kit';

const [WALL, BAY, PORCH] = [-19.5, -18.55, -18];
const [EAVES, PEAK] = [7.5, 11.6];
const TRIM = 0xf4eddc;
const GLASS = 0x33454f;
const SLATE = 0x4c4f58;
const BUFF = 0xe3c58c;

interface Home {
  /** Where the bay stands; the door is on the side of `inward`. */
  x: number;
  inward: 1 | -1;
  brick: number;
  paint: number;
  porch: readonly [from: number, to: number];
}

const HOMES: readonly Home[] = [
  { x: -10.7, inward: 1, brick: 0xc98a5c, paint: 0x2f6b6a, porch: [-9, -6.3] },
  { x: -4.4, inward: 1, brick: 0xb9553f, paint: 0x3d6b45, porch: [-2.8, 0] },
  { x: 4.4, inward: -1, brick: 0xa84a3a, paint: 0x7a3550, porch: [0, 2.8] },
  { x: 10.7, inward: -1, brick: 0xc98a5c, paint: 0x35507a, porch: [6.3, 9] },
];

function sash(kit: StreetKit, x: number, y: number, z: number, w: number, h: number) {
  kit.slab('solid', TRIM, [x, y + h / 2, z], [w + 0.24, h + 0.2, 0.1]);
  kit.slab('solid', GLASS, [x, y + h / 2, z + 0.04], [w, h, 0.06]);
  kit.slab('solid', TRIM, [x, y + h / 2, z + 0.07], [w, 0.07, 0.04]);
  kit.slab('solid', BUFF, [x, y + h + 0.22, z + 0.02], [w + 0.5, 0.26, 0.1]);
  if (kit.fine) kit.slab('solid', TRIM, [x, y - 0.12, z + 0.08], [w + 0.4, 0.1, 0.26]);
}

/** Wooden lace down the slope of a gable, which is what the neighbourhood is protected for. */
function bargeboards(kit: StreetKit, x: number, half: number, paint: number) {
  const run = Math.hypot(half, PEAK - EAVES);
  const lean = Math.atan2(PEAK - EAVES, half);
  for (const side of [-1, 1]) {
    const middle = [x + (side * half) / 2, (EAVES + PEAK) / 2, BAY + 0.22] as const;
    kit.slab('solid', TRIM, middle, [run + 0.5, 0.26, 0.09], [0, 0, -side * lean]);
    kit.slab('solid', SLATE, [middle[0], middle[1] + 0.2, BAY - 1.6], [run + 0.6, 0.12, 4], [0, 0, -side * lean]);
    const loops = kit.fine ? 9 : 5;
    for (let i = 0; i < loops; i++) {
      const t = (i + 0.7) / loops;
      kit.shape(
        RING,
        'solid',
        paint,
        [x + side * half * t * 0.94, PEAK - (PEAK - EAVES) * t - 0.36, BAY + 0.22],
        [0.17, 0.17, 0.5]
      );
    }
  }
  kit.slab('solid', TRIM, [x, PEAK - 1, BAY + 0.24], [half * 0.52, 0.12, 0.08]);
  kit.post('solid', TRIM, [x, PEAK - 1.5, BAY + 0.24], 0.07, 2.2);
  kit.shape(CONE, 'solid', TRIM, [x, PEAK + 0.7, BAY + 0.24], [0.1, 0.5, 0.1]);
}

function porch(kit: StreetKit, { porch: [from, to], paint }: Home) {
  const [middle, wide, deep] = [(from + to) / 2, to - from, PORCH - WALL];
  const z = (PORCH + WALL) / 2;
  kit.box('solid', 0x8d7a66, [middle, 0, z], [wide, 0.24, deep]);
  kit.slab('solid', tinted(paint, 1.2), [middle, 3.5, z + 0.1], [wide + 0.3, 0.12, deep + 0.5], [0.24, 0, 0]);
  kit.slab('solid', TRIM, [middle, 3.12, PORCH - 0.08], [wide, 0.24, 0.12]);
  for (const x of [from + 0.12, to - 0.12]) {
    kit.post('solid', TRIM, [x, 0.24, PORCH - 0.08], 0.08, 2.9);
    kit.shape(DRUM, 'solid', paint, [x, 1.2, PORCH - 0.08], [0.11, 0.16, 0.11]);
    const turn = x < middle ? 1 : -1;
    for (const [out, down, size] of [
      [0.22, 0.2, 0.2],
      [0.52, 0.12, 0.12],
    ])
      kit.shape(RING, 'solid', TRIM, [x + turn * out, 3 - down, PORCH - 0.08], [size, size, 0.5]);
  }
  const spindles = kit.fine ? 13 : 7;
  for (let i = 1; i < spindles; i++) {
    const x = from + (wide * i) / spindles;
    kit.slab('solid', TRIM, [x, 0.62, PORCH - 0.08], [0.05, 0.66, 0.05]);
    if (kit.fine) kit.slab('solid', TRIM, [x, 2.94, PORCH - 0.08], [0.05, 0.2, 0.05]);
  }
  kit.slab('solid', TRIM, [middle, 0.98, PORCH - 0.08], [wide, 0.08, 0.1]);

  const door = WALL + 0.06;
  kit.slab('solid', TRIM, [middle, 1.62, door], [1.36, 2.8, 0.1]);
  kit.slab('solid', paint, [middle, 1.34, door + 0.05], [1, 2.16, 0.08]);
  kit.slab('solid', GLASS, [middle, 2.72, door + 0.05], [1, 0.4, 0.08]);
  kit.slab('solid', GLASS, [middle, 1.86, door + 0.09], [0.6, 0.76, 0.04]);
  kit.ball('solid', 0xd9b04a, [middle + 0.38, 1.3, door + 0.13], [0.05, 0.05, 0.05]);
}

function home(kit: StreetKit, spec: Home) {
  const { x, inward, brick, paint } = spec;
  const wide = 6.3;
  const half = 1.6;
  const middle = x + inward * (wide / 2 - half - 0.15);
  kit.box('wall', brick, [middle, 0, WALL - 3.5], [wide, EAVES, 7]);
  kit.box('wall', brick, [x, 0, (WALL + BAY) / 2], [half * 2, EAVES, BAY - WALL]);
  kit.shape(TRIANGLE, 'wall', brick, [x, EAVES, BAY], [half * 2, PEAK - EAVES, 1]);
  kit.slab('solid', SLATE, [middle, EAVES + 1.2, WALL - 1.5], [wide, 0.14, 4.2], [0.66, 0, 0]);
  for (const y of [3.75, EAVES - 0.3]) {
    kit.box('solid', BUFF, [x, y, (WALL + BAY) / 2 + 0.05], [half * 2 + 0.1, 0.24, BAY - WALL]);
    kit.box('solid', BUFF, [middle, y, WALL - 0.4], [wide, 0.24, 0.9]);
  }
  for (const side of [-1, 1]) for (const y of [1, 4.7]) sash(kit, x + side * 0.72, y, BAY, 0.86, y > 2 ? 1.9 : 2.1);
  sash(kit, x + inward * 3.1, 4.75, WALL, 0.95, 1.8);
  kit.shape(DISC, 'solid', TRIM, [x, EAVES + 1.25, BAY + 0.04], [0.58, 0.58, 1]);
  kit.shape(DISC, 'solid', GLASS, [x, EAVES + 1.25, BAY + 0.07], [0.44, 0.44, 1]);
  bargeboards(kit, x, half + 0.12, paint);
  porch(kit, spec);
  const stack = x + inward * 3.6;
  kit.box('wall', brick, [stack, EAVES, WALL - 1.9], [0.9, 4.4, 0.7]);
  kit.box('solid', BUFF, [stack, EAVES + 4.3, WALL - 1.9], [1.1, 0.22, 0.9]);
  for (const side of [-0.22, 0.22]) kit.post('solid', 0xb5613c, [stack + side, EAVES + 4.5, WALL - 1.9], 0.12, 0.5);
}

/** Four bay-and-gable houses where London had its flat painted terrace. */
export function gables(kit: StreetKit) {
  for (const spec of HOMES) home(kit, spec);
}

export const inTheTerrace = (x: number, y: number, z: number) => Math.abs(x) < 12.3 && z < -17.4 && y > 0.1;

/** The boxes of the plain tier are judged by their middles, and its houses are wider. */
export const inThePlainTerrace = (x: number, y: number, z: number) => Math.abs(x) < 11.1 && z < -17.4 && y > 0.1;

export const curlyLeaf = (() => {
  const [along, points, faces] = [6, [] as number[], [] as number[]];
  for (let leaf = 0; leaf < 8; leaf++) {
    const turn = leaf * 2.4;
    const flat = leaf < 5 ? 1 : 0.5;
    const from = points.length / 3;
    for (let i = 0; i <= along; i++) {
      const t = i / along;
      const [out, up] = [0.1 + t * 0.9 * flat, 0.15 + Math.sin(t * 2.1) * (1.25 - flat * 0.55)];
      const wide = 0.42 * Math.sin(Math.PI * (0.12 + t * 0.8));
      const curl = 0.13 * (i % 2 ? 1 : -1);
      for (const [across, lift] of [
        [-wide, curl],
        [0, 0],
        [wide, -curl],
      ]) {
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        points.push(c * out - s * across, up + lift, s * out + c * across);
      }
    }
    for (let i = 0; i < along; i++)
      for (const k of [0, 1]) {
        const a = from + i * 3 + k;
        faces.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      points.flatMap((_, i) => (i % 3 ? [] : [0.5, 0.5])),
      2
    )
  );
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
})();
