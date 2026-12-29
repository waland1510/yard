import * as THREE from 'three';
import { DISC } from './front-shapes';
import { chandelier } from './shop-window';
import { lit, type StreetKit, tinted } from './street-kit';

/** What has to stay free behind the doors, whose plane is z = 0. */
export const HALL = { half: 4.7, foot: 1.02, top: 6.9, deep: 9 } as const;

const CREAM = 0x8f7f63;
const MARBLE = 0x6d5038;
const GREEN = 0x23443a;
const WOOD = 0x4d2c1a;
const PANEL = 0x6f4427;
const BRASS = 0xb98a3e;
const STEEL = 0x7d868c;
const AISLE = 2.75;
const PAIRS = [-1.5, -3.7, -5.9, -8.1] as const;

function shell(kit: StreetKit) {
  const { half, foot, top, deep } = HALL;
  const tall = top - foot;
  const [low, high] = [tinted(CREAM, 0.72), tinted(CREAM, 1.05)];
  kit.sheet('solid', low, [-half, foot, -deep], [half * 2, 0, 0], [0, tall, 0], high);
  kit.sheet('solid', tinted(CREAM, 0.6), [-half, foot, 0], [0, 0, -deep], [0, tall, 0], high);
  kit.sheet('solid', tinted(CREAM, 0.6), [half, foot, -deep], [0, 0, deep], [0, tall, 0], high);
  kit.floor('solid', tinted(CREAM, 0.9), half, -deep, -half, 0, top);
  const [across, along] = [8, 8];
  const [w, d] = [(half * 2) / across, deep / along];
  for (let i = 0; i < across; i++)
    for (let k = 0; k < along; k++) {
      const [x, z] = [-half + i * w, -deep + k * d];
      kit.floor('solid', (i + k) % 2 ? 0xb9ad96 : 0x39443f, x, z, x + w, z + d, foot);
    }
  for (const side of [-1, 1]) {
    kit.box('solid', GREEN, [side * (half - 0.04), foot, -deep / 2], [0.08, 1.05, deep]);
    kit.box('solid', BRASS, [side * (half - 0.05), foot + 1.05, -deep / 2], [0.1, 0.05, deep]);
    kit.box('solid', CREAM, [side * (half - 0.12), top - 0.5, -deep / 2], [0.24, 0.16, deep]);
    for (const z of PAIRS) kit.box('solid', MARBLE, [side * (half - 0.06), foot + 1.1, z], [0.12, 4.3, 0.5]);
  }
  kit.box('solid', GREEN, [0, foot, -deep + 0.04], [half * 2, 1.05, 0.08]);
  kit.box('solid', BRASS, [0, foot + 1.05, -deep + 0.05], [half * 2, 0.05, 0.1]);
  kit.box('solid', CREAM, [0, top - 0.5, -deep + 0.12], [half * 2, 0.16, 0.24]);
}

function nave(kit: StreetKit) {
  const { half, foot, top, deep } = HALL;
  const shaft = new THREE.CylinderGeometry(0.86, 1, 1, 14, 1, true).translate(0, 0.5, 0);
  const ring = new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, 0.5, 0);
  for (const side of [-1, 1]) {
    for (const z of PAIRS) {
      const x = side * AISLE;
      kit.box('solid', GREEN, [x, foot, z], [0.76, 0.3, 0.76]);
      kit.shape(ring, 'solid', BRASS, [x, foot + 0.3, z], [0.34, 0.1, 0.34]);
      kit.shape(shaft, 'solid', MARBLE, [x, foot + 0.4, z], [0.28, 4.3, 0.28]);
      kit.shape(ring, 'solid', BRASS, [x, foot + 4.66, z], [0.29, 0.07, 0.29]);
      kit.box('solid', BRASS, [x, foot + 4.73, z], [0.66, 0.22, 0.66]);
    }
    kit.box('solid', CREAM, [side * AISLE, top - 0.93, -deep / 2], [0.56, 0.5, deep], 0xa8977a);
  }
  shaft.dispose();
  ring.dispose();
  for (const z of PAIRS) {
    kit.box('solid', CREAM, [0, top - 0.43, z], [half * 2 - 0.4, 0.43, 0.36], 0xa8977a);
  }
  for (let i = 0; i < 3; i++) {
    const z = (PAIRS[i] + PAIRS[i + 1]) / 2;
    kit.floor('glow', lit(0xffe4b8, 0.95), 1.7, z - 0.66, -1.7, z + 0.66, top - 0.06);
    for (const x of [-1.7, -0.57, 0.57, 1.7]) kit.box('solid', BRASS, [x, top - 0.1, z], [0.06, 0.08, 1.38]);
    for (const dz of [-0.68, 0, 0.68]) kit.box('solid', BRASS, [0, top - 0.1, z + dz], [3.46, 0.08, 0.06]);
  }
}

function tellers(kit: StreetKit) {
  const { foot } = HALL;
  const z = -6.75;
  kit.box('solid', WOOD, [0, foot, z], [4.7, 1.08, 0.62], PANEL);
  kit.box('solid', BRASS, [0, foot + 1.08, z], [4.84, 0.06, 0.76]);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.17;
    kit.box('solid', PANEL, [x, foot + 0.18, z + 0.32], [0.98, 0.74, 0.03]);
    kit.box('solid', WOOD, [x, foot + 0.26, z + 0.33], [0.82, 0.58, 0.03]);
  }
  for (let i = 0; i <= 4; i++) kit.box('solid', WOOD, [(i - 2) * 1.17, foot + 1.14, z], [0.1, 1.24, 0.34], PANEL);
  kit.box('solid', WOOD, [0, foot + 2.38, z], [4.84, 0.16, 0.42], PANEL);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.17;
    for (let bar = -5; bar <= 5; bar++)
      if (Math.abs(bar) > 1) kit.box('solid', BRASS, [x + bar * 0.095, foot + 1.14, z + 0.06], [0.016, 1.24, 0.016]);
    kit.box('solid', BRASS, [x, foot + 1.66, z + 0.06], [1.06, 0.03, 0.02]);
    kit.rod('solid', BRASS, [x - 0.2, foot + 1.14, z + 0.24], [x - 0.2, foot + 1.42, z + 0.24], 0.016);
    kit.box('solid', 0x1f6a4a, [x - 0.2, foot + 1.42, z + 0.24], [0.3, 0.09, 0.14], 0x2f8a60);
    kit.box('glow', lit(0xffe2a8, 2.2), [x - 0.2, foot + 1.4, z + 0.24], [0.26, 0.02, 0.1]);
  }
}

function vault(kit: StreetKit) {
  const { foot, deep } = HALL;
  const [y, z] = [foot + 3.7, -deep + 0.1];
  for (const [r, out, tone] of [
    [1.62, 0.02, 0x2d3336],
    [1.46, 0.06, STEEL],
    [1.16, 0.1, 0x3f474b],
    [1.04, 0.14, 0x949da2],
  ] as const)
    kit.shape(DISC, 'solid', tone, [0, y, z + out], [r, r, 1]);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * Math.PI) / 6;
    kit.slab('solid', 0xb9c0c4, [Math.sin(a) * 1.31, y + Math.cos(a) * 1.31, z + 0.12], [0.13, 0.24, 0.12], [0, 0, -a]);
  }
  const wheel = new THREE.TorusGeometry(0.52, 0.045, 5, 20);
  kit.shape(wheel, 'solid', BRASS, [0, y, z + 0.34], [1, 1, 1]);
  wheel.dispose();
  for (let i = 0; i < 3; i++)
    kit.slab('solid', BRASS, [0, y, z + 0.34], [0.05, 1.34, 0.05], [0, 0, (i * Math.PI) / 3 + 0.2]);
  kit.box('solid', 0x4b5358, [0, y - 0.13, z + 0.14], [0.26, 0.26, 0.2]);
  for (const dy of [-0.62, 0.62]) kit.box('solid', 0x2d3336, [-1.42, y + dy - 0.17, z + 0.06], [0.5, 0.34, 0.16]);
}

function desk(kit: StreetKit, side: number) {
  const { foot } = HALL;
  kit.at(side * 3.72, foot, -2.6, 0, () => {
    kit.box('solid', WOOD, [0, 0, 0], [0.62, 0.86, 1.5], PANEL);
    kit.box('solid', BRASS, [0, 0.86, 0], [0.72, 0.05, 1.62]);
    for (const z of [-0.42, 0.42]) {
      kit.box('solid', 0xe9e2d0, [-side * 0.08, 0.91, z], [0.24, 0.02, 0.34]);
      kit.rod('solid', BRASS, [side * 0.14, 0.91, z], [side * 0.14, 1.2, z], 0.016);
      kit.box('solid', 0x1f6a4a, [side * 0.08, 1.2, z], [0.16, 0.08, 0.34], 0x2f8a60);
      kit.box('glow', lit(0xffe2a8, 2.2), [side * 0.08, 1.18, z], [0.12, 0.02, 0.28]);
    }
  });
}

export function bankingHall(kit: StreetKit) {
  shell(kit);
  nave(kit);
  tellers(kit);
  vault(kit);
  for (const side of [-1, 1]) desk(kit, side);
  for (const z of [-2.6, -4.8]) chandelier(kit, [0, 4.7, z], { top: HALL.top, reach: 0.62, arms: 10 });
  kit.sheet('pane', 0xffffff, [-1.95, HALL.foot, 0.02], [3.9, 0, 0], [0, 5.1, 0]);
}
