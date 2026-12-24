import * as THREE from 'three';
import { DISC, DRUM, RING, within } from './front-shapes';
import { lathed } from './lathe';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom } from './rng';
import { BULB, lit, type Point, type Shade, type StreetKit, tinted } from './street-kit';
import { lantern } from './street-props';
import type { Trade } from './wizard-art';
import { CASK_BOARDS, CASK_HOOPS } from './wizard-cask';

type Rng = () => number;

export const IRON = 0x1d1b22;
const BRASS = 0xb88a3c;
const TIMBER = [0x8a5c38, 0x74492c, 0x9a6c42];
const FLAME = lit(0xffb659, 2.1);

const POT_SIDE = [
  [0.12, 0.1],
  [0.42, 0.22],
  [0.5, 0.5],
  [0.44, 0.74],
  [0.4, 0.8],
  [0.48, 0.88],
  [0.4, 0.86],
  [0.36, 0.72],
] as const;
const POT = lathed(POT_SIDE, 12);
const CAST_POT = lathed(
  [
    [0, 0.08],
    [0.16, 0.1],
    [0.3, 0.15],
    [0.42, 0.25],
    [0.485, 0.38],
    [0.5, 0.5],
    [0.485, 0.62],
    [0.445, 0.73],
    [0.41, 0.79],
    [0.41, 0.82],
    [0.47, 0.865],
    [0.48, 0.89],
    [0.455, 0.9],
    [0.4, 0.87],
    [0.37, 0.78],
    [0.36, 0.7],
  ],
  20
);
const CASK = lathed(
  [
    [0.36, 0],
    [0.46, 0.3],
    [0.46, 0.6],
    [0.36, 0.9],
    [0, 0.88],
  ],
  10
);
const HOOP = new THREE.TorusGeometry(1, 0.02, 4, 20);
const BRUSH = lathed(
  [
    [0.02, 0],
    [0.12, 0.12],
    [0.11, 0.34],
    [0.05, 0.52],
    [0.03, 0.56],
  ],
  7
);

const CLOSE = 19;
const isClose = (kit: StreetKit) => kit.fine && within(kit, CLOSE);

export function cauldron(kit: StreetKit, [x, y, z]: Point, size: number, metal: Shade) {
  const close = isClose(kit);
  kit.shape(close ? CAST_POT : POT, close ? 'iron' : 'solid', metal, [x, y, z], [size, size, size]);
  kit.shape(DISC, 'trim', 0x0b0a10, [x, y + size * 0.74, z], [size * 0.38, size * 0.38, 1], [-Math.PI / 2, 0, 0]);
  if (!kit.fine) return;
  for (const side of [-1, 1])
    kit.shape(
      RING,
      close ? 'iron' : 'trim',
      metal,
      [x + side * size * 0.5, y + size * 0.62, z],
      [size * 0.11, size * 0.11, size * 0.2]
    );
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.1 + 0.5;
    const [dx, dz] = [Math.cos(angle) * size * 0.3, Math.sin(angle) * size * 0.3];
    kit.rod(
      close ? 'iron' : 'trim',
      metal,
      [x + dx, y + size * 0.24, z + dz],
      [x + dx * 1.2, y, z + dz * 1.2],
      size * 0.045
    );
  }
}

export function cask(kit: StreetKit, [x, y, z]: Point, size: number, wood: Shade) {
  if (isClose(kit)) {
    const turn: Point = [0, x * 7 + z * 3, 0];
    kit.shape(CASK_BOARDS, 'solid', wood, [x, y, z], [size, size, size], turn);
    kit.shape(CASK_HOOPS, 'iron', 0x3a3638, [x, y, z], [size, size, size], turn);
    return;
  }
  kit.shape(CASK, 'solid', wood, [x, y, z], [size, size, size]);
  for (const [at, r] of [
    [0.13, 0.415],
    [0.72, 0.43],
  ])
    kit.shape(DRUM, 'trim', IRON, [x, y + at * size, z], [r * size, 0.06 * size, r * size]);
}

export function crate(kit: StreetKit, planks: UvRect, [x, y, z]: Point, size: number, turn: number, colour: Shade) {
  kit.at(x, y, z, turn, () => {
    const half = size / 2;
    for (const yaw of [0, Math.PI / 2, -Math.PI / 2])
      kit.at(0, 0, 0, yaw, () =>
        kit.sheet('cutout', colour, [-half, 0, half], [size, 0, 0], [0, size * 0.8, 0], colour, planks)
      );
    kit.sheet('cutout', tinted(0xffffff, 1.1), [-half, size * 0.8, half], [size, 0, 0], [0, 0, -size], colour, planks);
    if (!kit.fine) return;
    for (const side of [-1, 1])
      kit.box('trim', tinted(0x7a5030, 0.8), [side * (half - 0.03), 0, half], [0.07, size * 0.8, 0.03]);
  });
}

export function broom(kit: StreetKit, x: number, z: number, lean: number, wood: Shade) {
  const top: Point = [x + lean, 1.5, z - 0.16];
  kit.rod('trim', wood, [x, 0.4, z], top, 0.018);
  kit.shape(BRUSH, 'trim', 0xa97a38, [x, 0, z], [1, 1, 1]);
  kit.box('trim', 0x5a2030, [x, 0.43, z], [0.11, 0.035, 0.11]);
}

export function birdCage(kit: StreetKit, [x, y, z]: Point, size: number, bird: Shade) {
  const wire = BRASS;
  const close = isClose(kit);
  const layer = close ? 'iron' : 'trim';
  kit.shape(DRUM, layer, wire, [x, y, z], [size * 0.42, size * 0.07, size * 0.42]);
  const ribs = close ? 14 : kit.fine ? 9 : 5;
  const dome = close ? [0, 0.4, 0.75, 1] : [0, 1];
  const gauge = size * (close ? 0.0075 : 0.014);
  for (let i = 0; i < ribs; i++) {
    const angle = (i / ribs) * Math.PI * 2;
    const bend = (rise: number): Point => {
      const out = size * 0.4 * (close ? Math.sqrt(1 - rise * rise) : 1 - rise);
      return [x + Math.cos(angle) * out, y + size * (0.72 + 0.28 * rise), z + Math.sin(angle) * out];
    };
    const [fx, , fz] = bend(0);
    kit.rod(layer, wire, [fx, y, fz], bend(0), gauge);
    for (let k = 1; k < dome.length; k++) kit.rod(layer, wire, bend(dome[k - 1]), bend(dome[k]), gauge);
  }
  if (close) {
    for (const up of [0.36, 0.72])
      kit.shape(HOOP, layer, wire, [x, y + size * up, z], [size * 0.4, size * 0.4, size * 0.4], [Math.PI / 2, 0, 0]);
    kit.shape(RING, layer, wire, [x, y + size * 1.05, z], [size * 0.05, size * 0.05, size * 0.12]);
    kit.rod('trim', 0x6b4426, [x - size * 0.38, y + size * 0.2, z], [x + size * 0.38, y + size * 0.2, z], size * 0.014);
    kit.ball('trim', bird, [x, y + size * 0.33, z - size * 0.14], [size * 0.07, size * 0.05, size * 0.17]);
    for (const side of [-1, 1])
      kit.ball(
        'trim',
        new THREE.Color(bird).multiplyScalar(0.82),
        [x + side * size * 0.12, y + size * 0.37, z - size * 0.03],
        [size * 0.05, size * 0.15, size * 0.15]
      );
  }
  kit.ball('trim', bird, [x, y + size * 0.36, z], [size * 0.15, size * 0.2, size * 0.17]);
  kit.ball('trim', bird, [x, y + size * 0.6, z + size * 0.03], [size * 0.11, size * 0.1, size * 0.11]);
  kit.shape(BULB, 'trim', 0xe0a040, [x, y + size * 0.59, z + size * 0.14], [size * 0.03, size * 0.03, size * 0.06]);
}

const COVERS = [0x7a2430, 0x2e5a4c, 0x8a6428, 0x33406e, 0x5c2f5e, 0xc9b48a, 0x3a2a24];

export function bookPile(kit: StreetKit, rng: Rng, [x, y, z]: Point, count: number) {
  let at = y;
  for (let i = 0; i < count; i++) {
    const thick = pickFloat(rng, 0.035, 0.075);
    const [w, d] = [pickFloat(rng, 0.24, 0.34), pickFloat(rng, 0.18, 0.25)];
    kit.at(x + pickFloat(rng, -0.03, 0.03), at, z, pickFloat(rng, -0.5, 0.5), () => {
      const cover = pickFrom(rng, COVERS);
      kit.box('trim', cover, [0, 0, 0], [w, thick, d]);
      kit.box('trim', 0xe6d8b4, [0, thick * 0.18, 0.004], [w * 0.94, thick * 0.64, d]);
    });
    at += thick;
  }
}

/** Must stay within 0.7 m of the wall, clear of the people walking by. */
export function pavementGoods(kit: StreetKit, rng: Rng, trade: Trade, x: number, planks: UvRect) {
  const wood = pickFrom(rng, TIMBER);
  if (trade === 'cauldrons') {
    const metals = [0x2a2730, 0x8a4c2a, 0x3a3844, 0x6e6a70];
    const [a, b, c] = [0, 1, 2].map(() => pickFrom(rng, metals));
    cauldron(kit, [x - 0.3, 0.05, 0.36], 0.6, a);
    cauldron(kit, [x + 0.28, 0.05, 0.3], 0.5, b);
    cauldron(kit, [x - 0.06, 0.52, 0.3], 0.42, c);
    return;
  }
  if (trade === 'brooms') {
    cask(kit, [x, 0.05, 0.36], 0.62, wood);
    for (let i = 0; i < 5; i++)
      broom(kit, x - 0.75 + i * 0.13, 0.22, pickFloat(rng, -0.12, 0.12), pickFrom(rng, TIMBER));
    return;
  }
  if (trade === 'books') {
    kit.box('solid', wood, [x, 0.62, 0.36], [1.2, 0.05, 0.5]);
    for (const dx of [-0.52, 0.52]) kit.box('solid', wood, [x + dx, 0.05, 0.36], [0.06, 0.58, 0.42]);
    for (const dx of [-0.4, -0.02, 0.38]) bookPile(kit, rng, [x + dx, 0.67, 0.36], 3 + Math.floor(rng() * 5));
    bookPile(kit, rng, [x - 0.85, 0.05, 0.32], 7);
    return;
  }
  if (trade === 'cages') {
    crate(kit, planks, [x, 0.05, 0.36], 0.62, 0.1, wood);
    birdCage(kit, [x, 0.55, 0.36], 0.66, 0xefe6d2);
    birdCage(kit, [x + 0.66, 0.05, 0.34], 0.55, 0x4a3a34);
    return;
  }
  crate(kit, planks, [x - 0.28, 0.05, 0.36], 0.58, pickFloat(rng, -0.2, 0.2), wood);
  cask(kit, [x + 0.38, 0.05, 0.34], 0.72, pickFrom(rng, TIMBER));
  crate(kit, planks, [x - 0.24, 0.52, 0.32], 0.42, pickFloat(rng, -0.5, 0.5), wood);
  const fruit = pickFrom(rng, [0xd98232, 0x7d8a3a, 0x8c2f3c]);
  for (let i = 0; i < 6; i++)
    kit.ball('trim', fruit, [x - 0.36 + (i % 3) * 0.12, 0.87, 0.25 + Math.floor(i / 3) * 0.13], [0.07, 0.06, 0.07]);
}

export function wallLantern(kit: StreetKit, x: number, y: number, out = 0.42) {
  kit.rod('trim', IRON, [x, y, 0], [x, y, out], 0.016);
  kit.rod('trim', IRON, [x, y - 0.3, 0.01], [x, y - 0.02, out * 0.75], 0.012);
  kit.rod('trim', IRON, [x, y, out], [x, y - 0.1, out], 0.01);
  kit.slab('glow', FLAME, [x, y - 0.27, out], [0.13, 0.22, 0.13]);
  kit.light({ colour: 0xffb566, intensity: 0.16, reach: 5 }, [x, y - 0.27, out]);
  kit.box('trim', IRON, [x, y - 0.17, out], [0.2, 0.05, 0.2]);
  kit.box('trim', IRON, [x, y - 0.12, out], [0.1, 0.05, 0.1]);
  kit.slab('trim', IRON, [x, y - 0.395, out], [0.17, 0.03, 0.17]);
  if (kit.fine)
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      kit.rod(
        'trim',
        IRON,
        [x + dx * 0.07, y - 0.39, out + dz * 0.07],
        [x + dx * 0.085, y - 0.16, out + dz * 0.085],
        0.009
      );
}

export function streetLantern(kit: StreetKit, near: boolean) {
  lantern(kit, IRON, FLAME, near);
  if (!near || !kit.fine) return;
  for (const side of [-1, 1]) {
    kit.shape(RING, 'trim', IRON, [side * 0.24, 3.12, 0], [0.13, 0.13, 0.16]);
    kit.shape(RING, 'trim', IRON, [side * 0.13, 2.9, 0], [0.07, 0.07, 0.14]);
    kit.shape(BULB, 'trim', BRASS, [side * 0.38, 3.28, 0], [0.04, 0.06, 0.04]);
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    kit.rod('trim', IRON, [Math.sin(angle) * 0.22, 4.22, Math.cos(angle) * 0.22], [0, 4.44, 0], 0.014);
  }
}

export function raven(kit: StreetKit, [x, y, z]: Point, turn: number) {
  const feather = 0x17151f;
  kit.at(x, y, z, turn, () => {
    kit.ball('trim', feather, [0, 0.14, 0], [0.09, 0.1, 0.17]);
    kit.ball('trim', feather, [0, 0.27, 0.12], [0.065, 0.065, 0.075]);
    kit.shape(BULB, 'trim', 0x2c2836, [0, 0.265, 0.22], [0.02, 0.022, 0.07]);
    kit.slab('trim', feather, [0, 0.09, -0.21], [0.08, 0.025, 0.2], [0.35, 0, 0]);
    for (const side of [-1, 1]) kit.rod('trim', IRON, [side * 0.035, 0, 0.02], [side * 0.03, 0.08, 0], 0.008);
  });
}

export function fingerPost(kit: StreetKit, arms: readonly UvRect[]) {
  kit.post('solid', IRON, [0, 0, 0], 0.06, 2.9);
  kit.shape(BULB, 'trim', BRASS, [0, 3, 0], [0.08, 0.14, 0.08]);
  arms.forEach((arm, i) => {
    kit.at(0, 2.35 - i * 0.27, 0, [0.35, -0.55, 0.9][i % 3], () => {
      kit.slab('trim', 0x2a1f1a, [0.62, 0.11, 0], [1.16, 0.24, 0.045]);
      kit.pane(arm, 0.62, 0.005, 0.026, 1.12, 0.21);
      kit.sheet('pane', 0xffffff, [1.18, 0.005, -0.026], [-1.12, 0, 0], [0, 0.21, 0], 0xffffff, arm);
    });
  });
}

export function pump(kit: StreetKit) {
  kit.box('solid', 0x8a8088, [0, 0, 0.02], [0.62, 0.34, 0.5]);
  kit.box('trim', 0x1a2230, [0, 0.29, 0.03], [0.5, 0.06, 0.38]);
  kit.post('solid', IRON, [0, 0.3, -0.14], 0.085, 1.05);
  kit.ball('solid', IRON, [0, 1.4, -0.14], [0.12, 0.1, 0.12]);
  kit.shape(BULB, 'trim', BRASS, [0, 1.55, -0.14], [0.05, 0.1, 0.05]);
  kit.rod('trim', IRON, [0, 1.02, -0.14], [0, 0.92, 0.1], 0.035);
  kit.rod('trim', IRON, [0, 1.22, -0.14], [0.3, 1.36, -0.14], 0.02);
  kit.rod('trim', IRON, [0.3, 1.36, -0.14], [0.36, 0.86, -0.14], 0.018);
}
