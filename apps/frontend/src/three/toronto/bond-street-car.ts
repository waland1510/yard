import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { DISC, flatUv, made, type Quad, RING, spansOf } from '../front-shapes';
import { BALL } from '../goods-shapes';
import type { Profile } from '../lathe';
import type { UvRect } from '../mesh-batch';
import { sawn } from '../pub-signs';
import { limb } from '../stagecraft/bank-limb';
import { turned } from '../street-furniture';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { DARK } from './pieces';
import { rocco } from './rocco';
import { supercar } from './supercar';

const SIDES = [-1, 1] as const;
const YELLOW = 0xffc914;
const TICKET = 0xfff3a0;

/** Along the car from nose to tail: x, half its width, then the heights of its sill, shoulder and spine. */
type Station = readonly [x: number, half: number, sill: number, shoulder: number, spine: number];

const BODY: readonly Station[] = [
  [2.3, 0.66, 0.3, 0.42, 0.44],
  [2.05, 0.88, 0.2, 0.52, 0.56],
  [1.35, 0.97, 0.18, 0.72, 0.7],
  [0.6, 0.95, 0.18, 0.78, 0.8],
  [-0.5, 0.96, 0.18, 0.84, 0.9],
  [-1.45, 1.02, 0.18, 0.96, 0.98],
  [-2.05, 0.98, 0.3, 0.94, 0.92],
  [-2.25, 0.88, 0.46, 0.84, 0.86],
];
const CABIN: readonly Station[] = [
  [1.1, 0.72, 0.6, 0.7, 0.74],
  [0.2, 0.76, 0.7, 1.08, 1.13],
  [-0.45, 0.76, 0.7, 1.13, 1.19],
  [-1.6, 0.6, 0.8, 0.98, 1.0],
];

function hull(stations: readonly Station[], tuck: number) {
  const ring = ([x, half, sill, shoulder, spine]: Station): Point[] => {
    const waist = sill + (shoulder - sill) * 0.5;
    const top = half * tuck;
    return [
      [x, sill, half * 0.9],
      [x, waist, half],
      [x, shoulder, top],
      [x, spine, 0],
      [x, shoulder, -top],
      [x, waist, -half],
      [x, sill, -half * 0.9],
    ];
  };
  const rings = stations.map(ring);
  const skin = rings
    .slice(1)
    .flatMap((tail, i) =>
      spansOf(tail.map((_, j) => [j, 0] as const)).map(
        ([[a], [b]]): Quad => [tail[a], rings[i][a], rings[i][b], tail[b]]
      )
    );
  const cap = (points: Point[], turned: boolean): Quad[] =>
    [0, 1, 2].map((j) => {
      const quad: Quad = [points[j], points[6 - j], points[5 - j], points[j + 1]];
      return turned ? [quad[3], quad[2], quad[1], quad[0]] : quad;
    });
  return made([...skin, ...cap(rings[0], false), ...cap(rings[rings.length - 1], true)], flatUv);
}

const SHELL = hull(BODY, 0.9);
const GLASS = hull(CABIN, 0.72);
const CUP: Profile = [
  [0, 0],
  [1.06, 0],
  [1.12, 0.07],
  [1.58, 4.16],
  [1.65, 4.2],
  [1.65, 4.3],
  [1.5, 4.32],
];
const SLEEVE: Profile = [
  [1.24, 1.1],
  [1.33, 1.13],
  [1.53, 2.97],
  [1.45, 3],
];
const LID: Profile = [
  [1.6, 4.2],
  [1.73, 4.22],
  [1.73, 4.4],
  [1.62, 4.46],
  [1.54, 4.78],
  [1.46, 4.85],
  [1.36, 4.82],
  [1.3, 4.7],
  [0, 4.66],
];
const LABEL = new THREE.CylinderGeometry(1.5, 1.37, 1.5, 18, 1, true, -1.3, 1.5).translate(0, 2.06, 0);

function wheel(kit: StreetKit, x: number, side: number) {
  kit.at(x, 0.35, side * 0.9, side > 0 ? 0 : Math.PI, () => {
    kit.shape(DISC, 'solid', 0x14120e, [0, 0.03, 0.085], [0.43, 0.43, 1]);
    kit.rod('solid', 0x24262a, [0, 0, -0.1], [0, 0, 0.12], 0.35);
    kit.shape(DISC, 'solid', 0x24262a, [0, 0, 0.12], [0.35, 0.35, 1]);
    kit.shape(DISC, 'solid', 0xc9d0d5, [0, 0, 0.13], [0.25, 0.25, 1]);
    for (let i = 0; i < 5; i++) kit.slab('solid', DARK, [0, 0, 0.135], [0.05, 0.46, 0.01], [0, 0, (i / 5) * Math.PI]);
  });
}

const PARKED: readonly (readonly [x: number, y: number, z: number, yaw: number, nod: number, roll: number])[] = [
  [0.86, 0.93, -0.34, 0.4, 0, -0.41],
  [0.72, 1, -0.05, -0.35, 0, -0.41],
  [0.58, 1.06, 0.24, 0.2, 0, -0.41],
  [0.9, 0.925, 0.4, -0.15, 0, -0.41],
  [0.62, 1.04, -0.42, 0.7, 0, -0.41],
  [0.18, 0.98, 0.75, 0, -0.62, 0.12],
  [-0.12, 1, 0.755, 0, -0.62, -0.1],
];

function tickets(kit: StreetKit) {
  for (const [i, [x, y, z, yaw, nod, roll]] of PARKED.entries()) {
    const onGlass = nod !== 0;
    kit.within(new THREE.Matrix4().makeRotationZ(roll).setPosition(x, y, z), () => {
      kit.slab('solid', i % 2 ? TICKET : 0xffffff, [0, 0, 0], onGlass ? [0.17, 0.26, 0.01] : [0.3, 0.01, 0.17], [
        nod,
        onGlass ? 0 : yaw,
        0,
      ]);
      if (!onGlass) kit.slab('solid', 0xb3162c, [0, 0.0055, 0], [0.26, 0.004, 0.03], [0, yaw, 0]);
    });
  }
}

/** The nose points along +x. */
export function sportsCar(kit: StreetKit, plate: UvRect, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    if (kit.fine) supercar(kit, YELLOW, plate);
    else roughCar(kit);
    tickets(kit);
    tinyDog(kit, [-0.12, 1.18, 0.1], 0.1);
    const seat: Point = [1.5, kit.fine ? 0.635 : 0.7, 0.1];
    rocco(kit, seat, { size: 1.05, yaw: 0.25 });
    kit.at(...seat, 0.25, () => {
      for (const side of SIDES) kit.slab('solid', DARK, [side * 0.082, 0.672, 0.23], [0.137, 0.078, 0.037]);
      kit.slab('solid', DARK, [0, 0.686, 0.234], [0.27, 0.023, 0.028]);
    });
  });
}

function roughCar(kit: StreetKit) {
  kit.shape(SHELL, 'solid', YELLOW, [0, 0, 0], [1, 1, 1]);
  kit.shape(GLASS, 'solid', 0x26323c, [0, 0, 0], [1, 1, 1]);
  kit.slab('solid', YELLOW, [-0.2, 1.17, 0], [0.75, 0.05, 0.86], [0, 0, -0.05]);
  for (const side of SIDES) {
    for (const at of [1.42, -1.4]) wheel(kit, at, side);
    kit.slab('solid', DARK, [-0.72, 0.62, side * 0.965], [0.5, 0.2, 0.06], [0, 0, 0.3]);
    kit.slab('solid', DARK, [0, 0.24, side * 0.93], [2, 0.09, 0.08]);
    kit.slab('glow', lit(0xfff4d0, 2.2), [2.0, 0.56, side * 0.62], [0.3, 0.05, 0.32], [0, side * -0.5, -0.3]);
    kit.slab('glow', lit(0xff3524, 1.8), [-2.24, 0.74, side * 0.6], [0.06, 0.1, 0.42]);
    kit.box('solid', DARK, [-1.95, 0.9, side * 0.62], [0.12, 0.32, 0.06]);
    kit.slab('solid', YELLOW, [0.55, 0.98, side * 1.0], [0.16, 0.13, 0.22]);
    kit.ball('pulse', lit(0xffa21c, 2.6), [2.02, 0.42, side * 0.86], [0.08, 0.06, 0.08]);
  }
  kit.slab('solid', tinted(YELLOW, 0.92), [-2.0, 1.25, 0], [0.42, 0.05, 1.9], [0, 0, 0.12]);
}

function tinyDog(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  const [coat, tan, ink] = [0xff5fa2, 0xd9a566, 0x1c1a1a];
  kit.at(x, y, z, yaw, () => {
    kit.ball('solid', coat, [0, 0.27, 0], [0.12, 0.12, 0.2]);
    kit.ball('solid', 0xffffff, [0, 0.35, 0.15], [0.12, 0.06, 0.09]);
    kit.ball('solid', tan, [0, 0.47, 0.2], [0.115, 0.11, 0.11]);
    kit.ball('solid', tan, [0, 0.43, 0.31], [0.05, 0.045, 0.07]);
    kit.ball('solid', ink, [0, 0.45, 0.38], [0.022, 0.02, 0.02]);
    for (const side of SIDES) {
      kit.ball('solid', ink, [side * 0.055, 0.5, 0.29], [0.024, 0.028, 0.02]);
      kit.slab('solid', tan, [side * 0.12, 0.6, 0.18], [0.1, 0.2, 0.03], [0, 0, side * -0.5]);
      for (const at of [-0.12, 0.13]) kit.rod('solid', tan, [side * 0.07, 0, at], [side * 0.07, 0.2, at], 0.022);
    }
    kit.rod('solid', tan, [0, 0.3, -0.18], [0, 0.46, -0.3], 0.018);
    kit.ball('solid', 0xffd84a, [0, 0.61, 0.2], [0.05, 0.035, 0.03]);
  });
}

const TAG = sawn(
  'price tag',
  [
    [-1.36, 0],
    [1.36, 0],
    [1.36, 2.1],
    [0.86, 2.62],
    [-0.86, 2.62],
    [-1.36, 2.1],
  ],
  0.06,
  0.012
);

export function dearCoffee(kit: StreetKit, [x, y, z]: Point, { tag, sleeve }: { tag: UvRect; sleeve: UvRect }) {
  const [paper, gold] = [0xfdf6e8, 0xc99a4a];
  const sides = kit.fine ? 40 : 16;
  kit.at(x, y, z, 0, () => {
    kit.shape(turned('dear cup', CUP, sides), 'solid', paper, [0, 0, 0], WHOLE);
    kit.shape(turned('dear sleeve', SLEEVE, sides), 'solid', gold, [0, 0, 0], WHOLE);
    kit.shape(turned('dear lid', LID, sides), 'solid', DARK, [0, 0, 0], WHOLE);
    kit.shape(LABEL, 'pane', 0xffffff, [0, 0, 0], WHOLE, [0, 0, 0], sleeve);
    if (kit.fine) kit.shape(BALL, 'solid', 0x0c0c0e, [0.5, 4.69, 1], [0.2, 0.03, 0.09]);
    const hole: Point = [1.75, 3.12, 1.95];
    const string = limb(
      [
        [0.62, 4.72, 1.05, 0.022],
        [1.2, 4.98, 1.55, 0.022],
        [1.66, 4.4, 1.98, 0.022],
        [...hole, 0.022],
      ],
      { sides: 5, steps: kit.fine ? 18 : 8 }
    );
    kit.shape(string, 'solid', 0xe8e0cc, [0, 0, 0], WHOLE);
    string.dispose();
    kit.at(1.75, 0.72, 1.92, -0.12, () => {
      kit.shape(TAG, 'solid', 0xfff6df, [0, 0, 0], WHOLE);
      kit.pane(tag, 0, 0.06, 0.034, 2.5, 2.06);
      kit.shape(RING, 'solid', 0xb3162c, [0, 2.38, 0.03], [0.1, 0.1, 0.12]);
      kit.shape(DISC, 'solid', 0x2a2320, [0, 2.38, 0.034], [0.07, 0.07, 1]);
    });
  });
}
