import * as THREE from 'three';
import { openVolume } from '../book-props';
import { darker, peg, WHOLE } from '../court-kit';
import { DISC, FINE_RING } from '../front-shapes';
import { bevelled, turned } from '../street-furniture';
import type { Point, Shade, StreetKit } from '../street-kit';
import { goblin } from './bank-goblins';

const [OAK, DARK, BRASS, GOLD, INK] = [0x5a3520, 0x2e1b10, 0xc8923a, 0xf0b83c, 0x1c1620];
const TOP = 1.6;

function carcass(kit: StreetKit) {
  if (!kit.fine) {
    kit.box('trim', OAK, [0, 0, 0], [1.5, 1.5, 0.75]);
    kit.box('trim', 0x7a4a2c, [0, 1.5, 0], [1.72, 0.09, 0.95]);
    kit.box('trim', DARK, [0, 0.2, 0.39], [1.15, 1.1, 0.04]);
    return;
  }
  const block = (size: Point, at: Point, colour: Shade = OAK, edge = 0.012) =>
    kit.shape(bevelled(...size, edge), 'trim', colour, at, WHOLE);
  kit.box('trim', DARK, [0, 0, -0.02], [1.42, 1.5, 0.66]);
  block([1.58, 0.17, 0.84], [0, 0.085, 0]);
  block([1.52, 0.05, 0.79], [0, 0.19, 0], 0x7a4a2c);
  for (const x of [-0.71, -0.25, 0.25, 0.71]) block([0.09, 1.26, 0.07], [x, 0.84, 0.33]);
  for (const y of [0.28, 1.4]) block([1.36, 0.12, 0.05], [0, y, 0.325]);
  for (const x of [-0.48, 0, 0.48]) block([0.3, 0.86, 0.035], [x, 0.84, 0.325], 0x6d4127, 0.017);
  for (const side of [-1, 1]) {
    for (const z of [-0.31, 0.27]) block([0.06, 1.26, 0.1], [side * 0.72, 0.84, z]);
    block([0.035, 0.98, 0.42], [side * 0.715, 0.84, -0.02], 0x6d4127, 0.016);
  }
  block([1.6, 0.07, 0.83], [0, 1.485, 0], 0x7a4a2c, 0.02);
  block([1.74, 0.05, 0.97], [0, TOP - 0.05, 0], OAK, 0.018);
  for (const x of [-0.8, 0.8]) {
    kit.rod('trim', BRASS, [x, TOP - 0.03, 0.42], [x, TOP + 0.11, 0.42], 0.014);
    kit.rod('trim', BRASS, [x, TOP + 0.1, 0.42], [x, TOP + 0.1, -0.3], 0.011);
  }
  kit.rod('trim', BRASS, [-0.81, TOP + 0.1, 0.42], [0.81, TOP + 0.1, 0.42], 0.011);
}

const PILLAR = [
  [0, 0],
  [0.13, 0],
  [0.135, 0.02],
  [0.1, 0.045],
  [0.04, 0.07],
  [0.03, 0.12],
  [0.045, 0.16],
  [0.024, 0.2],
  [0.02, 0.62],
  [0.036, 0.66],
  [0.022, 0.7],
  [0.02, 0.88],
  [0.04, 0.92],
  [0.026, 0.96],
  [0.001, 1.02],
] as const;
const PAN = [
  [0, -0.052],
  [0.07, -0.046],
  [0.13, -0.02],
  [0.158, 0.012],
  [0.166, 0.014],
  [0.15, 0.002],
  [0.1, -0.026],
  [0, -0.036],
] as const;

function scales(kit: StreetKit, x: number, z: number) {
  const [reach, dip] = [0.38, 0.09];
  const sides = kit.fine ? 14 : 6;
  kit.at(x, TOP - 0.025, z, 0.2, () => {
    kit.shape(turned('counting scales', PILLAR, sides), 'trim', BRASS, [0, 0, 0], WHOLE);
    for (const side of [-1, 1]) {
      const tip: Point = [side * reach, 0.88 + side * dip, 0];
      kit.rod('trim', BRASS, [0, 0.88, 0], tip, 0.014);
      if (kit.fine) kit.shape(FINE_RING, 'trim', BRASS, [tip[0], tip[1] - 0.02, 0], [0.018, 0.018, 0.05]);
      const pan = tip[1] - 0.46;
      for (let k = 0; k < 3; k++) {
        const turn = (k / 3) * Math.PI * 2 + 0.5;
        const rim: Point = [tip[0] + Math.sin(turn) * 0.155, pan + 0.01, Math.cos(turn) * 0.155];
        kit.rod('trim', darker(BRASS, 1.2), rim, [tip[0], tip[1] - 0.03, 0], 0.0045);
      }
      kit.shape(turned('scale pan', PAN, sides), 'trim', darker(BRASS, 1.15), [tip[0], pan, 0], WHOLE);
      if (side < 0) stack(kit, [tip[0], pan - 0.036, 0], 4);
      else {
        kit.post('trim', 0x4a4650, [tip[0], pan - 0.036, 0], 0.045, 0.08);
        kit.ball('trim', 0x4a4650, [tip[0], pan + 0.05, 0], [0.018, 0.018, 0.018]);
      }
    }
  });
}

function stack(kit: StreetKit, [x, y, z]: Point, count: number) {
  for (let i = 0; i < count; i++) {
    const [dx, dz] = [Math.sin(i * 2.7) * 0.008, Math.cos(i * 1.9) * 0.008];
    kit.post('trim', darker(GOLD, i % 2 ? 0.88 : 1.04), [x + dx, y + i * 0.017, z + dz], 0.052, 0.0155);
  }
}

function inkAndQuill(kit: StreetKit, [x, y, z]: Point) {
  kit.post('trim', INK, [x, y, z], 0.045, 0.06);
  kit.post('trim', BRASS, [x, y + 0.055, z], 0.03, 0.02);
  const [foot, tip]: [Point, Point] = [
    [x, y + 0.04, z],
    [x + 0.11, y + 0.4, z - 0.1],
  ];
  kit.rod('trim', 0xeae2cf, foot, tip, 0.004);
  const vane = new THREE.Shape()
    .moveTo(0, -0.17)
    .quadraticCurveTo(0.045, -0.02, 0.012, 0.17)
    .quadraticCurveTo(-0.05, 0.02, 0, -0.17);
  const [front, back] = [new THREE.ShapeGeometry(vane, 5), new THREE.ShapeGeometry(vane, 5).rotateY(Math.PI)];
  for (const half of [front, back]) {
    kit.shape(half, 'trim', 0xd8cdb8, [x + 0.075, y + 0.28, z - 0.067], WHOLE, [-0.25, 0.5, -0.3]);
    half.dispose();
  }
}

export function countingDesk(kit: StreetKit, x: number, z: number, yaw: number) {
  kit.at(x, 0, z, yaw, () => {
    carcass(kit);
    goblin(kit, 'trim', {
      at: [-0.32, 1.02, -0.58],
      size: 1.15,
      coat: 0x23202c,
      hands: [
        [-0.2, 0.58, 0.42],
        [0.36, 0.62, 0.44],
      ],
      nod: 0.42,
      glance: 0.2,
    });
    kit.box('trim', DARK, [-0.32, 0, -0.62], [0.72, 1.02, 0.5], 0x4a2c1a);
    scales(kit, 0.42, 0.02);
    if (!kit.fine) {
      kit.box('trim', 0xd8cdb8, [-0.4, TOP - 0.02, 0.1], [0.6, 0.06, 0.42]);
      return;
    }
    kit.shape(DISC, 'trim', DARK, [0, 0.88, 0.346], [0.105, 0.105, 1]);
    kit.shape(FINE_RING, 'trim', BRASS, [0, 0.88, 0.348], [0.115, 0.115, 0.2]);
    kit.shape(DISC, 'trim', BRASS, [0, 0.905, 0.349], [0.032, 0.032, 1]);
    kit.slab('trim', BRASS, [0, 0.85, 0.35], [0.026, 0.09, 0.006]);
    const slope = new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.24).setPosition(-0.4, TOP + 0.03, 0.12);
    kit.slab('trim', 0x6d4127, [-0.4, TOP - 0.002, 0.1], [0.68, 0.05, 0.5], [0.24, 0, 0]);
    kit.within(slope, () => {
      kit.within(new THREE.Matrix4().makeRotationZ(Math.PI), () => openVolume(kit, 1.5, 0x5c1f2a));
    });
    inkAndQuill(kit, [-0.02, TOP - 0.025, -0.24]);
    for (const [dx, dz, count] of [
      [0.72, 0.28, 6],
      [0.6, 0.33, 3],
      [0.12, 0.3, 4],
    ])
      stack(kit, [dx, TOP - 0.025, dz], count);
    peg(kit, 'trim', 0x4a2c1a, [0.05, TOP - 0.008, 0.18], [0.22, TOP - 0.008, 0.08], 0.011);
  });
}
