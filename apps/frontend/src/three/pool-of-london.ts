import * as THREE from 'three';
import { BEACON, FAR_LAMPS, type FarTower, farRow, farTower } from './far-roofs';
import { TRIANGLE } from './front-shapes';
import { block, course, OCTAGON, OGEE, teeth, turretShaft } from './masonry';
import { makeRng } from './rng';
import { lit, type StreetKit, shade, tinted } from './street-kit';

type Rng = () => number;

const BRICK = [0x7d5a48, 0x8d7a63, 0x6f5145, 0x988a74, 0x84695a];

function glassSpire(kit: StreetKit, x: number, z: number, rng: Rng) {
  const [half, high] = [3.5, 33];
  kit.at(x, 0, z, 0.2, () => {
    for (const [x, wide, top, tone] of [
      [-0.42, 1.2, 1, 0x33444f],
      [0.4, 1.24, 0.95, 0x2b3a46],
    ])
      kit.shape(TRIANGLE, 'solid', tone, [x * half, 0, half], [wide * half, high * top, 1], [-half / high, 0, x * 0.1]);
    const flank = new THREE.ConeGeometry(half * 1.36, high * 0.97, 4, 1, true)
      .rotateY(Math.PI / 4)
      .translate(0, high * 0.485, 0);
    kit.shape(flank, 'solid', 0x24313d, [0, 0, -0.25], [1, 1, 1]);
    flank.dispose();
    for (let y = 1.6; y < high - 3; y += 1.25) {
      const across = half * 2 * (1 - y / high);
      const near = half * (1 - y / high) + 0.06;
      kit.sheet('trim', 0x51606c, [-across / 2, y, near], [across, 0, 0], [0, 0.07, 0]);
      if (rng() < 0.45) continue;
      const run = across * (0.2 + rng() * 0.5);
      const from = (rng() - 0.5) * (across - run) - run / 2;
      kit.sheet('glow', FAR_LAMPS[Math.floor(rng() * 2)], [from, y - 0.8, near + 0.05], [run, 0, 0], [0, 0.5, 0]);
    }
    kit.bud('glow', BEACON, [0, high + 0.2, 0], 0.14, 0);
  });
}

export function whiteTower(kit: StreetKit, x: number, z: number): void {
  const stone = 0xc9bfa6;
  kit.at(x, 2, z, -0.18, () => {
    kit.box('trim', stone, [0, 2, -4.5], [11, 9.5, 9]);
    for (let i = 0; i <= 5; i++) kit.box('trim', stone, [-5.3 + i * 2.12, 2, 0.12], [0.5, 9, 0.3]);
    for (const y of [5, 8.2]) course(kit, stone, [-5.5, 5.5], y, 0.18, 0.14);
    for (let i = 0; i < 5; i++) {
      for (const [y, h] of [
        [5.7, 1.3],
        [8.8, 1.5],
      ])
        kit.sheet('solid', 0x14171b, [-4.6 + i * 2.12, y, 0.03], [0.62, 0, 0], [0, h, 0]);
    }
    teeth(kit, stone, [-5.5, 5.5], 13, 11.5, [0.55, 0.55, 0.4], -0.2);
    for (const side of [-1, 1]) {
      kit.box('trim', stone, [side * 5.1, 2, -0.1], [1.9, 12.2, 1.9]);
      teeth(kit, stone, [side * 5.1 - 0.95, side * 5.1 + 0.95], 3, 14.2, [0.55, 0.4, 0.3], 0.7);
      kit.shape(OGEE, 'solid', 0x5e6a68, [side * 5.1, 14.2, -0.1], [0.82, 2.9, 0.82]);
      kit.rod('solid', 0xc79a48, [side * 5.1, 17, -0.1], [side * 5.1, 18.1, -0.1], 0.04);
      kit.shape(OGEE, 'solid', 0x5e6a68, [side * 4.7, 13.4, -8], [0.82, 2.9, 0.82]);
    }
    kit.box('trim', 0x9a917d, [0, -2, 5], [31, 4.4, 1.6]);
    teeth(kit, 0x9a917d, [-15.5, 15.5], 27, 2.4, [0.55, 0.5, 0.5], 5.4);
    for (const at of [-12, 3, 14]) {
      turretShaft(kit, 0x9a917d, [at, -2, 5.4], 1.7, 4.4, [3.8]);
      kit.shape(OCTAGON, 'trim', 0x9a917d, [at, 4.4, 5.4], [1.5, 0.4, 1.5]);
    }
  });
}

export function pool(kit: StreetKit): void {
  const rng = makeRng(1840);
  const quay = shade(0x5c5a55);
  for (const side of [-1, 1]) {
    block(kit, 'trim', quay, [side * 59, -0.3, -72], [100, 2.2, 20]);
    course(kit, 0x7d7a73, side < 0 ? [-109, -9] : [9, 109], 1.7, 0.24, 0.18, -62);
    kit.box('trim', quay, [side * 72, -0.3, -56], [44, 2.2, 13]);
    for (let i = 0; i < 9; i++) {
      const x = side * (11 + i * 4.4);
      kit.rod('solid', 0x22282c, [x, 1.9, -62.4], [x, 3.3, -62.4], 0.05);
      kit.bud('glow', lit(0xffcf96, 1.5), [x, 3.45, -62.4], 0.13, 0);
    }
  }
  const row = { walls: BRICK, home: 0.32, foot: 1.9 };
  farRow(kit, { ...row, from: -92, to: -9.5, z: -65, low: 4.5, high: 9.5 }, rng);
  farRow(kit, { ...row, from: 9.5, to: 21, z: -65, low: 4.5, high: 7 }, rng);
  farRow(kit, { ...row, from: 44, to: 100, z: -65, low: 6, high: 10 }, rng);
  farRow(kit, { ...row, from: -100, to: -53, z: -52, low: 6, high: 10 }, rng);
  farRow(kit, { ...row, from: 53, to: 100, z: -52, low: 6, high: 10 }, rng);
  glassSpire(kit, -33, -74, rng);
  const towers: readonly FarTower[] = [
    { x: 17.5, z: -80, size: [6, 22], taper: 0.35 },
    { x: 26.5, z: -84, size: [7.5, 27] },
    { x: 37.5, z: -82, size: [6.6, 31], taper: 0.62 },
    { x: 47, z: -84, size: [8, 20] },
    { x: 57, z: -80, size: [6, 25], taper: 0.2 },
    { x: -14.5, z: -82, size: [5, 12] },
    { x: -47, z: -82, size: [7, 15] },
    { x: -58, z: -80, size: [6, 19], taper: 0.15 },
  ];
  for (const tower of towers) farTower(kit, tower, rng);
  kit.box('trim', tinted(0x6a6f73, 0.9), [0, -0.3, -96], [60, 1.6, 2]);
}
