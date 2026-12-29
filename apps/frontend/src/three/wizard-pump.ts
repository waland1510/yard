import * as THREE from 'three';
import { darker, peg, WHOLE } from './court-kit';
import { DISC, FINE_RING } from './front-shapes';
import { BALL, BOTTLE, PAIL, PEA, WIRE } from './goods-shapes';
import { onApproach } from './near-front';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import { BULB, type Point, type StreetKit } from './street-kit';

const [STONE, IRON, BRASS, MOSS, TIN] = [0x5f6a6c, 0x1f2a28, 0xc79a45, 0x46562a, 0x5f6a70];
const TROUGH = { w: 0.86, d: 0.56, z: 0.2, rim: 0.42, water: 0.335 };
const COLUMN_Z = -0.24;

const SHAFT = turned(
  'pump column',
  [
    [0.17, 0],
    [0.17, 0.05],
    [0.13, 0.08],
    [0.115, 0.13],
    [0.098, 0.2],
    [0.094, 0.78],
    [0.12, 0.8],
    [0.125, 0.83],
    [0.104, 0.86],
    [0.1, 1.24],
    [0.135, 1.27],
    [0.14, 1.31],
    [0.12, 1.33],
    [0.115, 1.38],
    [0.085, 1.45],
    [0.04, 1.49],
    [0.03, 1.52],
    [0.001, 1.53],
  ],
  28
);
const SPOUT = limb(
  [
    [0, 1.02, COLUMN_Z + 0.05, 0.05],
    [0, 1.035, COLUMN_Z + 0.16, 0.043],
    [0, 1.02, COLUMN_Z + 0.27, 0.04],
    [0, 0.95, COLUMN_Z + 0.34, 0.044],
    [0, 0.9, COLUMN_Z + 0.35, 0.05],
  ],
  { sides: 14, steps: 20 }
);
const LEVER = limb(
  [
    [0.09, 1.2, COLUMN_Z, 0.018],
    [0.2, 1.27, COLUMN_Z, 0.021],
    [0.33, 1.2, COLUMN_Z, 0.018],
    [0.39, 1.02, COLUMN_Z, 0.015],
    [0.41, 0.82, COLUMN_Z, 0.015],
    [0.46, 0.72, COLUMN_Z, 0.017],
  ],
  { sides: 9, steps: 26 }
);

const BAIL = new THREE.TorusGeometry(1, 0.045, 5, 16, Math.PI);

function trough(kit: StreetKit) {
  const { w, d, z, rim, water } = TROUGH;
  const block = (wide: number, high: number, deep: number, at: Point, tone: number, edge = 0.02) =>
    kit.shape(bevelled(wide, high, deep, edge), 'solid', darker(STONE, tone), at, WHOLE);
  block(w + 0.1, 0.09, d + 0.1, [0, 0.045, z], 0.78);
  for (const side of [-1, 1]) {
    for (const [i, share] of [-0.33, 0, 0.33].entries())
      block(
        w / 3 - 0.006,
        rim - 0.15,
        0.09,
        [share * w, 0.09 + (rim - 0.15) / 2, z + side * (d / 2 - 0.045)],
        0.88 + ((i * 2 + side) % 3) * 0.05
      );
    block(0.09, rim - 0.15, d - 0.19, [side * (w / 2 - 0.045), 0.09 + (rim - 0.15) / 2, z], 0.94);
    block(w + 0.05, 0.065, 0.13, [0, rim - 0.0325, z + side * (d / 2 - 0.045)], 1.04, 0.024);
    block(0.13, 0.065, d - 0.21, [side * (w / 2 - 0.045), rim - 0.0325, z], 1, 0.024);
  }
  kit.slab('iron', 0x17262b, [0, water - 0.01, z], [w - 0.17, 0.02, d - 0.17]);
  kit.sheet('glass', 0xffffff, [-w / 2 + 0.085, water + 0.002, z + d / 2 - 0.085], [w - 0.17, 0, 0], [0, 0, 0.17 - d]);
  for (const [r, tone] of [
    [0.05, 0x5f8088],
    [0.095, 0x3d5a62],
    [0.145, 0x2a4149],
  ])
    kit.shape(WIRE, 'iron', tone, [0, water + 0.002, 0.11], [r, r * 0.86, 0.05], [Math.PI / 2, 0, 0]);
  for (let clump = 0; clump < 11; clump++) {
    const [t, side] = [(kit.extra() - 0.5) * 0.94, clump % 4];
    const long = side < 2;
    const out = long ? d / 2 + 0.03 : w / 2 + 0.03;
    const sign = side % 2 ? 1 : -1;
    for (let i = 0; i < 9; i++) {
      const [along, off, size] = [(kit.extra() - 0.5) * 0.13, (kit.extra() - 0.5) * 0.034, 0.008 + kit.extra() * 0.014];
      const [x, dz] = long ? [t * w + along, sign * (out + off)] : [sign * (out + off), t * d + along];
      kit.shape(PEA, 'solid', darker(MOSS, 0.7 + kit.extra() * 0.7), [x, 0.09, z + dz], [size, size * 0.55, size]);
    }
  }
}

function toad(kit: StreetKit, at: Point, yaw: number) {
  const [skin, belly] = [0x71803a, 0xc9c08a];
  kit.at(...at, yaw, () => {
    kit.shape(BALL, 'solid', skin, [0, 0.036, -0.01], [0.046, 0.036, 0.055], [-0.35, 0, 0]);
    kit.shape(BALL, 'solid', belly, [0, 0.03, 0.014], [0.036, 0.026, 0.034]);
    kit.shape(BALL, 'solid', skin, [0, 0.058, 0.034], [0.034, 0.022, 0.03]);
    kit.shape(BALL, 'solid', belly, [0, 0.05, 0.04], [0.029, 0.014, 0.026]);
    for (const side of [-1, 1]) {
      kit.shape(
        BALL,
        'solid',
        darker(skin, 0.86),
        [side * 0.044, 0.02, -0.022],
        [0.019, 0.02, 0.034],
        [0, side * 0.5, 0]
      );
      kit.shape(BALL, 'solid', darker(skin, 0.9), [side * 0.052, 0.005, 0.006], [0.017, 0.006, 0.023]);
      kit.rod('solid', skin, [side * 0.028, 0.036, 0.026], [side * 0.036, 0.004, 0.046], 0.008);
      kit.shape(BALL, 'solid', skin, [side * 0.038, 0.004, 0.052], [0.011, 0.004, 0.012]);
      kit.shape(PEA, 'solid', skin, [side * 0.021, 0.076, 0.036], [0.012, 0.012, 0.012]);
      kit.shape(PEA, 'iron', 0xe0a92c, [side * 0.026, 0.078, 0.042], [0.008, 0.008, 0.008]);
      kit.shape(PEA, 'iron', 0x0b0a08, [side * 0.029, 0.078, 0.047], [0.005, 0.003, 0.0045]);
    }
    for (let i = 0; i < 9; i++) {
      const turn = kit.extra() * Math.PI * 2;
      const r = kit.extra() * 0.034;
      kit.shape(
        PEA,
        'solid',
        darker(skin, 0.72),
        [Math.cos(turn) * r, 0.066 - r * 0.5, -0.02 + Math.sin(turn) * r],
        [0.006, 0.004, 0.006]
      );
    }
  });
}

function message(kit: StreetKit) {
  const lie = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(0, 0.5, Math.PI / 2 - 0.16))
    .setPosition(0.27, TROUGH.water + 0.012, TROUGH.z + 0.02);
  kit.within(lie, () => {
    kit.shape(BOTTLE, 'iron', 0x3c7a5e, [0, 0, 0], [0.034, 0.19, 0.034]);
    peg(kit, 'solid', 0xe9d7a6, [0.012, 0.03, 0.02], [0.012, 0.12, 0.02], 0.014);
    peg(kit, 'solid', 0xa06a3c, [0, 0.185, 0], [0, 0.212, 0], 0.0115);
  });
}

function bucket(kit: StreetKit) {
  kit.at(-0.62, 0, 0.12, 0.5, () => {
    kit.shape(PAIL, 'iron', TIN, [0, 0, 0], [0.135, 0.25, 0.135]);
    for (const y of [0.06, 0.17])
      kit.shape(
        FINE_RING,
        'iron',
        darker(TIN, 0.8),
        [0, y, 0],
        [0.104 + y * 0.1, 0.104 + y * 0.1, 0.06],
        [Math.PI / 2, 0, 0]
      );
    kit.shape(DISC, 'iron', 0x18282e, [0, 0.19, 0], [0.118, 0.118, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(BAIL, 'iron', darker(TIN, 0.7), [0, 0.235, 0], [0.134, 0.1, 0.12], [1.1, 0, 0]);
  });
}

function full(kit: StreetKit, found: number) {
  kit.shape(bevelled(1.02, 0.05, 1.04, 0.018), 'solid', darker(STONE, 0.7), [0, 0.012, 0.03], WHOLE);
  trough(kit);
  kit.shape(bevelled(0.4, 0.1, 0.34, 0.02), 'solid', darker(STONE, 0.9), [0, 0.08, COLUMN_Z - 0.03], WHOLE);
  kit.shape(SHAFT, 'iron', IRON, [0, 0.12, COLUMN_Z], WHOLE);
  for (const y of [0.5, 0.62, 0.74])
    kit.shape(FINE_RING, 'iron', darker(IRON, 0.8), [0, y, COLUMN_Z], [0.098, 0.098, 0.05], [Math.PI / 2, 0, 0]);
  kit.shape(FINE_RING, 'iron', BRASS, [0, 0.95, COLUMN_Z], [0.118, 0.118, 0.13], [Math.PI / 2, 0, 0]);
  kit.shape(BULB, 'iron', BRASS, [0, 1.71, COLUMN_Z], [0.035, 0.075, 0.035]);
  kit.shape(BALL, 'iron', BRASS, [0, 1.655, COLUMN_Z], [0.034, 0.03, 0.034]);
  kit.shape(SPOUT, 'iron', IRON, [0, 0, 0], WHOLE);
  kit.shape(FINE_RING, 'iron', BRASS, [0, 0.9, COLUMN_Z + 0.35], [0.052, 0.052, 0.1], [Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'iron', 0x050607, [0, 0.899, COLUMN_Z + 0.35], [0.044, 0.044, 1], [Math.PI / 2, 0, 0]);
  kit.rod('iron', 0x9fc3cc, [0, 0.9, COLUMN_Z + 0.35], [0, TROUGH.water, COLUMN_Z + 0.352], 0.006);
  kit.shape(bevelled(0.05, 0.14, 0.05, 0.01), 'iron', IRON, [0.115, 1.2, COLUMN_Z], WHOLE);
  peg(kit, 'iron', BRASS, [0.115, 1.215, COLUMN_Z - 0.04], [0.115, 1.215, COLUMN_Z + 0.04], 0.014);
  kit.shape(LEVER, 'iron', IRON, [0, 0, 0], WHOLE);
  kit.shape(BALL, 'iron', BRASS, [0.47, 0.705, COLUMN_Z], [0.026, 0.026, 0.026]);
  kit.at(0, 1.06, COLUMN_Z + 0.105, 0, () => {
    kit.shape(BALL, 'iron', BRASS, [0, 0.16, 0], [0.03, 0.038, 0.012]);
    for (const side of [-1, 1]) {
      kit.shape(BULB, 'iron', BRASS, [side * 0.026, 0.205, -0.002], [0.013, 0.03, 0.008], [0, 0, side * -0.35]);
      kit.shape(PEA, 'iron', 0x0c0a08, [side * 0.012, 0.17, 0.011], [0.0065, 0.0075, 0.004]);
    }
    kit.shape(BULB, 'iron', darker(BRASS, 0.8), [0, 0.152, 0.013], [0.006, 0.012, 0.006]);
  });
  bucket(kit);
  if (found < 0.55) toad(kit, [-0.33, TROUGH.rim, TROUGH.z + TROUGH.d / 2 - 0.045], 0.4);
  else message(kit);
}

function sketch(kit: StreetKit) {
  const { w, d, z, rim } = TROUGH;
  kit.slab('solid', STONE, [0, rim / 2, z], [w, rim, d]);
  kit.slab('trim', 0x17262b, [0, rim, z], [w - 0.2, 0.01, d - 0.2]);
  kit.post('solid', IRON, [0, 0, COLUMN_Z], 0.1, 1.5);
  kit.shape(BULB, 'trim', BRASS, [0, 1.68, COLUMN_Z], [0.05, 0.1, 0.05]);
  kit.rod('trim', IRON, [0, 1.05, COLUMN_Z], [0, 0.94, COLUMN_Z + 0.34], 0.045);
  kit.rod('trim', IRON, [0.05, 1.2, COLUMN_Z], [0.34, 1.2, COLUMN_Z], 0.02);
  kit.rod('trim', IRON, [0.34, 1.2, COLUMN_Z], [0.44, 0.74, COLUMN_Z], 0.018);
}

export function pump(kit: StreetKit) {
  const found = kit.extra();
  onApproach(kit, (own, close) => (close ? full(own, found) : sketch(own)));
}
