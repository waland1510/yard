import * as THREE from 'three';
import { TONGUE } from './awnings';
import { pigeon } from './court-finds';
import { darker, peg, WHOLE } from './court-kit';
import { CONE, DISC, FINE_RING, TRIANGLE } from './front-shapes';
import { BALL, JAR } from './goods-shapes';
import { HEART } from './heart-shape';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import type { Point, Shade, StreetKit } from './street-kit';

const [CREAM, PINK, MINT, BRASS, STEEL, WAFER] = [0xfff3e6, 0xf0a2b6, 0xa9d8cf, 0xd8ae62, 0xc3cacf, 0xdba15a];
const FLAVOURS = [0xf08aa8, 0xffe08a, 0xfff7ea, 0x9fcf8f, 0x7a4a34, 0xb79ae0];
const CANOPY = { y: 1.96, half: 0.86, reach: 0.52, rise: 0.24 };
const WHEEL = { x: 0.3, r: 0.29 };

const SCOOP = turned(
  'gelato scoop',
  [
    [0.92, 0],
    [1.06, 0.1],
    [1.02, 0.3],
    [0.9, 0.62],
    [0.62, 0.9],
    [0.3, 1.03],
    [0.001, 1.06],
  ],
  18
);
const SWIRL = turned(
  'gelato swirl',
  [
    [1, 0],
    [1.02, 0.12],
    [0.84, 0.24],
    [0.88, 0.36],
    [0.66, 0.5],
    [0.68, 0.6],
    [0.42, 0.74],
    [0.42, 0.82],
    [0.16, 1],
    [0.001, 1.08],
  ],
  20
);

function cone(kit: StreetKit, at: Point, size: number, flavours: readonly Shade[], tilt: Point = [0, 0, 0]) {
  kit.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at), () => {
    kit.shape(CONE, 'solid', WAFER, [0, size, 0], [size * 0.36, -size, size * 0.36]);
    kit.shape(
      FINE_RING,
      'solid',
      darker(WAFER, 0.86),
      [0, size, 0],
      [size * 0.36, size * 0.36, size * 0.7],
      [Math.PI / 2, 0, 0]
    );
    flavours.forEach((flavour, i) => {
      const r = size * (0.37 - i * 0.05);
      kit.shape(SCOOP, 'solid', flavour, [0, size * (1 + i * 0.42), 0], [r, r * 1.05, r]);
    });
  });
}

function wheel(kit: StreetKit, at: Point, r: number) {
  kit.at(...at, 0, () => {
    kit.shape(FINE_RING, 'solid', 0x5c5358, [0, 0, 0], [r * 0.95, r * 0.95, r * 0.75]);
    kit.shape(FINE_RING, 'solid', PINK, [0, 0, 0], [r * 0.85, r * 0.85, r * 0.6]);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      peg(kit, 'solid', CREAM, [0, 0, 0], [Math.cos(turn) * r * 0.84, Math.sin(turn) * r * 0.84, 0], 0.0085);
    }
    peg(kit, 'iron', BRASS, [0, 0, -0.035], [0, 0, 0.035], 0.036);
  });
}

function tubs(kit: StreetKit) {
  for (let i = 0; i < 6; i++) {
    const [x, z] = [(i % 3) * 0.29 - 0.42, i < 3 ? 0.15 : -0.14];
    kit.shape(FINE_RING, 'iron', STEEL, [x, 1.012, z], [0.124, 0.124, 0.14], [Math.PI / 2, 0, 0]);
    if (i === 4) {
      kit.shape(SCOOP, 'iron', STEEL, [x, 1.012, z], [0.112, 0.075, 0.112]);
      kit.shape(BALL, 'iron', BRASS, [x, 1.108, z], [0.021, 0.024, 0.021]);
      continue;
    }
    kit.shape(DISC, 'solid', darker(FLAVOURS[i], 0.82), [x, 1.0095, z], [0.118, 0.118, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(SWIRL, 'solid', FLAVOURS[i], [x, 1.01, z], [0.106, 0.105, 0.106], [0, i, 0]);
    if (i % 2) continue;
    peg(kit, 'iron', STEEL, [x + 0.02, 1.06, z], [x + 0.1, 1.24, z + 0.03], 0.0065);
    kit.shape(bevelled(0.034, 0.02, 0.012, 0.004), 'solid', MINT, [x + 0.105, 1.25, z + 0.032], WHOLE);
  }
  for (const [i, x] of [0.44, 0.585].entries()) {
    kit.shape(FINE_RING, 'iron', BRASS, [x, 1.13, 0.12], [0.052, 0.052, 0.09], [Math.PI / 2, 0, 0]);
    peg(kit, 'iron', BRASS, [x, 1.005, 0.065], [x, 1.13, 0.065], 0.006);
    for (let k = 0; k < 6 - i * 2; k++)
      kit.shape(CONE, 'solid', darker(WAFER, 0.92 + (k % 2) * 0.12), [x, 1.2 + k * 0.034, 0.12], [0.052, -0.17, 0.052]);
  }
  kit.shape(JAR, 'solid', 0xf6e3bb, [0.52, 1.005, -0.16], [0.058, 0.15, 0.058]);
  kit.shape(JAR, 'glass', 0xffffff, [0.52, 1.005, -0.16], [0.066, 0.2, 0.066]);
  kit.shape(SCOOP, 'iron', BRASS, [0.52, 1.18, -0.16], [0.056, 0.03, 0.056]);
}

function canopy(kit: StreetKit) {
  const { y, half, reach, rise } = CANOPY;
  const stripes = 10;
  const each = (half * 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const colour = i % 2 ? CREAM : MINT;
    const from = -half + i * each;
    for (const side of [-1, 1]) {
      const left = side > 0 ? from : from + each;
      const across: Point = [side * each, 0, 0];
      kit.sheet('solid', colour, [left, y, side * reach], across, [0, rise, -side * reach]);
      kit.sheet(
        'solid',
        darker(colour, 0.7),
        [left + side * each, y - 0.008, side * reach],
        [-side * each, 0, 0],
        [0, rise, -side * reach]
      );
      kit.sheet('solid', colour, [left, y - 0.075, side * reach], across, [0, 0.08, 0]);
      kit.sheet(
        'solid',
        darker(colour, 0.7),
        [left + side * each, y - 0.075, side * reach],
        [-side * each, 0, 0],
        [0, 0.08, 0]
      );
      kit.shape(TONGUE, 'solid', colour, [from + each / 2, y - 0.075, side * reach], [each, 0.075, 1]);
    }
  }
  for (const side of [-1, 1])
    for (const yaw of [side * (Math.PI / 2), -side * (Math.PI / 2)])
      kit.shape(
        TRIANGLE,
        'solid',
        yaw * side > 0 ? CREAM : darker(CREAM, 0.72),
        [side * half, y, 0],
        [reach * 2, rise, 1],
        [0, yaw, 0]
      );
  peg(kit, 'solid', PINK, [-half - 0.03, y + rise, 0], [half + 0.03, y + rise, 0], 0.02);
  for (let i = 0; i < 9; i++) {
    const x = (i / 8 - 0.5) * half * 1.94;
    kit.shape(BALL, i % 2 ? 'beat' : 'pulse', 0xfff0c4, [x, y + 0.012, reach + 0.024], [0.02, 0.024, 0.02]);
  }
  for (const x of [-0.6, 0.6])
    for (const z of [-0.26, 0.26])
      for (let i = 0; i < 9; i++)
        peg(kit, 'solid', i % 2 ? PINK : CREAM, [x, 1 + i * 0.107, z], [x, 1.108 + i * 0.107, z], 0.0165);
  cone(kit, [0, y + rise - 0.05, 0], 0.3, [0xf08aa8, 0xfff7ea], [0, 0.4, 0]);
  kit.shape(BALL, 'iron', 0xd2263c, [0.01, y + rise + 0.545, 0], [0.035, 0.034, 0.035]);
  kit.rod('solid', 0x4a7a3a, [0.01, y + rise + 0.57, 0], [0.04, y + rise + 0.63, 0], 0.005);
}

const HANDLE = limb(
  [
    [0.6, 0.72, 0, 0.017],
    [0.72, 0.76, 0, 0.017],
    [0.84, 0.9, 0, 0.017],
    [0.92, 0.95, 0, 0.017],
  ],
  { sides: 8 }
);

function full(kit: StreetKit, sign: UvRect) {
  kit.shape(bevelled(1.28, 0.5, 0.58, 0.035), 'solid', CREAM, [0, 0.72, 0], WHOLE);
  kit.shape(bevelled(1.31, 0.12, 0.61, 0.02), 'solid', PINK, [0, 0.51, 0], WHOLE);
  kit.shape(bevelled(1.302, 0.014, 0.602, 0.005), 'iron', BRASS, [0, 0.581, 0], WHOLE);
  kit.shape(bevelled(1.42, 0.045, 0.7, 0.016), 'iron', 0xe6eaec, [0, 0.985, 0], WHOLE);
  for (const x of [-0.5, 0.5])
    kit.shape(bevelled(0.06, 0.05, 0.5, 0.01), 'solid', darker(CREAM, 0.8), [x, 0.43, 0], WHOLE);
  for (const yaw of [0, Math.PI])
    kit.at(0, 0, 0, yaw, () => {
      kit.shape(bevelled(1.06, 0.235, 0.014, 0.005), 'iron', BRASS, [0, 0.735, 0.292], WHOLE);
      kit.pane(sign, 0, 0.63, 0.3005, 1.02, 0.205);
      for (const x of [-0.585, 0.585]) kit.shape(HEART, 'solid', PINK, [x, 0.735, 0.291], [0.085, 0.085, 0.012]);
      const scallops = 13;
      for (let i = 0; i < scallops; i++)
        kit.shape(
          TONGUE,
          'solid',
          i % 2 ? PINK : MINT,
          [(i - (scallops - 1) / 2) * 0.106, 0.963, 0.312],
          [0.106, 0.05, 1]
        );
    });
  for (const side of [-1, 1])
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      kit.shape(bevelled(0.4, 0.235, 0.014, 0.005), 'solid', side < 0 ? MINT : PINK, [0, 0.735, 0.642], WHOLE);
      kit.shape(HEART, 'solid', CREAM, [0, 0.735, 0.65], [0.13, 0.13, 0.012]);
    });
  peg(kit, 'iron', STEEL, [WHEEL.x, WHEEL.r, -0.37], [WHEEL.x, WHEEL.r, 0.37], 0.016);
  for (const side of [-1, 1]) {
    wheel(kit, [WHEEL.x, WHEEL.r, side * 0.345], WHEEL.r);
    kit.shape(bevelled(0.05, 0.18, 0.03, 0.008), 'solid', darker(CREAM, 0.8), [WHEEL.x, 0.37, side * 0.27], WHOLE);
    kit.shape(HANDLE, 'iron', STEEL, [0, 0, side * 0.22], WHOLE);
    peg(kit, 'solid', darker(CREAM, 0.86), [-0.5, 0.02, side * 0.2], [-0.5, 0.42, side * 0.2], 0.02);
    kit.shape(BALL, 'iron', BRASS, [-0.5, 0.022, side * 0.2], [0.028, 0.022, 0.028]);
  }
  peg(kit, 'solid', PINK, [0.92, 0.95, -0.24], [0.92, 0.95, 0.24], 0.021);
  tubs(kit);
  canopy(kit);
  prices(kit);
  spilt(kit);
}

function prices(kit: StreetKit) {
  kit.within(new THREE.Matrix4().makeRotationX(-0.2).setPosition(-0.6, 1.17, 0.31), () => {
    kit.shape(bevelled(0.2, 0.28, 0.012, 0.004), 'solid', PINK, [0, 0, 0], WHOLE);
    kit.slab('solid', 0xfffaf2, [0, 0, 0.0065], [0.176, 0.256, 0.003]);
    for (let i = 0; i < 3; i++) {
      const y = 0.075 - i * 0.078;
      kit.shape(CONE, 'solid', WAFER, [-0.05, y, 0.011], [0.014, -0.036, 0.004]);
      for (let k = 0; k <= i; k++)
        kit.shape(
          BALL,
          'solid',
          FLAVOURS[(k * 2 + i) % 6],
          [-0.05, y + 0.008 + k * 0.017, 0.011],
          [0.014, 0.012, 0.004]
        );
      for (let k = 0; k <= i; k++)
        kit.shape(HEART, 'solid', 0xd8447a, [0.005 + k * 0.03, y, 0.008], [0.022, 0.022, 0.004]);
    }
  });
}

function spilt(kit: StreetKit) {
  kit.shape(BALL, 'solid', FLAVOURS[0], [-0.42, 0, 0.82], [0.085, 0.018, 0.07]);
  kit.shape(BALL, 'solid', FLAVOURS[0], [-0.49, 0, 0.78], [0.045, 0.01, 0.036]);
  cone(kit, [-0.35, 0.16, 0.84], 0.13, [FLAVOURS[0]], [Math.PI - 0.35, 0, 0.3]);
  pigeon(kit, [-0.82, 0, 0.98], 1.9, 0xf6f4f1);
}

function sketch(kit: StreetKit, sign: UvRect) {
  kit.slab('solid', CREAM, [0, 0.76, 0], [1.28, 0.42, 0.58]);
  kit.slab('solid', PINK, [0, 0.51, 0], [1.3, 0.12, 0.6]);
  kit.slab('trim', 0xe6eaec, [0, 0.985, 0], [1.42, 0.045, 0.7]);
  for (const yaw of [0, Math.PI])
    kit.at(0, 0, 0, yaw, () => {
      kit.pane(sign, 0, 0.63, 0.3005, 1.02, 0.205);
      const { y, half, reach, rise } = CANOPY;
      const each = half / 2;
      for (let i = 0; i < 4; i++)
        kit.sheet(
          'solid',
          i % 2 ? CREAM : MINT,
          [-half + i * each, y - 0.1, reach],
          [each, 0, 0],
          [0, rise + 0.1, -reach]
        );
    });
  for (const x of [-0.6, 0.6]) kit.slab('trim', CREAM, [x, 1.46, 0], [0.034, 0.95, 0.5]);
  if (!kit.fine) return;
  for (let i = 0; i < 3; i++) kit.bud('trim', FLAVOURS[i], [-0.42 + i * 0.29, 1.03, 0], 0.12, i);
  for (const side of [-1, 1])
    kit.at(WHEEL.x, WHEEL.r, side * 0.335, side < 0 ? Math.PI : 0, () => {
      kit.shape(DISC, 'solid', 0x5c5358, [0, 0, 0], [WHEEL.r, WHEEL.r, 1]);
      kit.shape(DISC, 'solid', CREAM, [0, 0, 0.004], [WHEEL.r * 0.84, WHEEL.r * 0.84, 1]);
    });
}

export function gelatoCart(kit: StreetKit, sign: UvRect) {
  onApproach(kit, (own, close) => (close ? full(own, sign) : sketch(own, sign)), { parts: 2 });
}
