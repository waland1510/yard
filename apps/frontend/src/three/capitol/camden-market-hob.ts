import type * as THREE from 'three';
import { CONE, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';

const FLAT: Point = [Math.PI / 2, 0, 0];
const RUST = 0x5a3a2a;
const SACKING = 0x8f7a58;
const COAL = 0x17161a;
const TWINE = 0x2a2420;
const EMBER = 0xff6a1a;

/** Returns where its fire burns, for `flames`. */
export function fireDrum(kit: StreetKit, [x, y, z]: Point): THREE.Vector3 {
  kit.post('solid', RUST, [x, y, z], 0.3, 0.84);
  kit.shape(RING, 'solid', tinted(RUST, 0.7), [x, y + 0.84, z], [0.3, 0.3, 0.3], FLAT);
  for (let i = 0; i < 7; i++) {
    const turn = i * 0.9;
    kit.ball(
      'glow',
      lit(EMBER, 1.3),
      [x + Math.cos(turn) * 0.3, y + 0.24 + (i % 3) * 0.13, z + Math.sin(turn) * 0.3],
      [0.035, 0.035, 0.035]
    );
  }
  kit.ball('glow', lit(0xff7a22, 1.8), [x, y + 0.82, z], [0.26, 0.06, 0.26]);
  return kit.world(x, y + 0.84, z);
}

const SACKS = [
  [-0.42, 0],
  [0.3, 0.1],
  [-0.02, -0.5],
] as const;

export function coalSacks(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    SACKS.forEach(([sx, sz], i) => {
      kit.ball('solid', tinted(SACKING, 0.85 + i * 0.1), [sx, 0.36, sz], [0.3, 0.4, 0.27]);
      kit.ball('solid', COAL, [sx, 0.7, sz], [0.2, 0.1, 0.18]);
      for (let j = 0; j < 4; j++) {
        const turn = j * 1.7 + i;
        kit.bud('solid', COAL, [sx + Math.cos(turn) * 0.1, 0.79, sz + Math.sin(turn) * 0.09], 0.07, turn);
      }
    });
    for (let i = 0; i < 9; i++) {
      kit.bud('solid', COAL, [0.62 + (i % 4) * 0.13, 0.05, 0.3 + Math.floor(i / 4) * 0.15 - (i % 2) * 0.05], 0.06, i);
    }
    kit.box('solid', 0x6b4f34, [-0.1, 0, 0.62], [0.7, 0.4, 0.46], 0x7d5d3e);
    for (let i = 0; i < 6; i++) {
      const [bx, bz] = [-0.33 + (i % 3) * 0.22, 0.52 + Math.floor(i / 3) * 0.2];
      kit.post('solid', 0xdfe8e0, [bx, 0.4, bz], 0.045, 0.2);
      kit.shape(CONE, 'solid', 0xdfe8e0, [bx, 0.6, bz], [0.045, 0.1, 0.045]);
    }
  });
}

const LOAF = 0xc08a4a;

export function tradeBlanket(kit: StreetKit, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.slab('solid', 0x7a3b2e, [0, 0.02, 0], [1.9, 0.03, 1.2]);
    for (const side of [-0.8, 0.8]) kit.slab('solid', 0xc9b68a, [side, 0.024, 0], [0.08, 0.032, 1.2]);
    for (let i = 0; i < 3; i++)
      kit.ball('solid', tinted(LOAF, 0.9 + i * 0.1), [-0.55 + i * 0.2, 0.11, 0.3], [0.1, 0.08, 0.15]);
    for (let i = 0; i < 4; i++)
      kit.clump('solid', i % 2 ? 0x4f7a3a : 0x6b8a3e, [0.15 + i * 0.16, 0.1, 0.34], [0.07, 0.07, 0.16], i);
    kit.shape(RING, 'solid', 0x8c9aa6, [-0.5, 0.07, -0.25], [0.15, 0.15, 0.3], FLAT);
    kit.shape(RING, 'solid', 0x7a8690, [-0.46, 0.1, -0.23], [0.13, 0.13, 0.3], FLAT);
    for (const side of [0, 0.16]) {
      kit.box('solid', 0x2a2220, [0.5 + side, 0.03, -0.26], [0.1, 0.26, 0.12]);
      kit.box('solid', 0x2a2220, [0.5 + side, 0.03, -0.14], [0.1, 0.09, 0.16]);
    }
    for (let i = 0; i < 3; i++)
      kit.slab(
        'solid',
        [0x8a7a66, 0x5a4a3c, 0xb0a48e][i],
        [-0.05, 0.05 + i * 0.03, -0.25],
        [0.42, 0.03, 0.36],
        [0, i * 0.3, 0]
      );
    kit.post('solid', 0x3a3a40, [0.72, 0.03, 0.28], 0.06, 0.05);
    kit.ball('glow', lit(0xffb84a, 1.7), [0.72, 0.16, 0.28], [0.05, 0.08, 0.05]);
    kit.shape(CONE, 'solid', 0x3a3a40, [0.72, 0.24, 0.28], [0.07, 0.07, 0.07]);
  });
}

function hare(kit: StreetKit, x: number, y: number, z: number, fur: number) {
  kit.rod('solid', TWINE, [x, y, z], [x, y - 0.14, z], 0.008);
  for (const side of [-0.025, 0.025])
    kit.rod('solid', fur, [x + side, y - 0.12, z], [x + side * 1.6, y - 0.36, z], 0.018);
  kit.ball('solid', fur, [x, y - 0.52, z], [0.075, 0.2, 0.085]);
  kit.ball('solid', fur, [x, y - 0.76, z + 0.01], [0.05, 0.065, 0.055]);
  for (const side of [-0.02, 0.02])
    kit.rod('solid', tinted(fur, 0.85), [x + side, y - 0.8, z], [x + side * 2, y - 0.98, z], 0.014);
}

function fowl(kit: StreetKit, x: number, y: number, z: number, feather: number) {
  kit.rod('solid', TWINE, [x, y, z], [x, y - 0.2, z], 0.008);
  kit.ball('solid', feather, [x, y - 0.36, z], [0.1, 0.17, 0.1]);
  kit.rod('solid', tinted(feather, 0.8), [x, y - 0.5, z], [x + 0.03, y - 0.68, z], 0.025);
  for (const side of [-1, 1])
    kit.slab('solid', tinted(feather, 0.7), [x + side * 0.1, y - 0.4, z], [0.03, 0.24, 0.12], [0, 0, side * 0.2]);
}

function herbs(kit: StreetKit, x: number, y: number, z: number) {
  kit.rod('solid', TWINE, [x, y, z], [x, y - 0.1, z], 0.008);
  kit.shape(CONE, 'solid', 0x5c7a3c, [x, y - 0.08, z], [0.1, 0.34, 0.1], [Math.PI, 0, 0]);
}

function lantern(kit: StreetKit, x: number, y: number, z: number) {
  kit.rod('solid', TWINE, [x, y, z], [x, y - 0.16, z], 0.008);
  kit.shape(CONE, 'solid', 0x3a3a40, [x, y - 0.2, z], [0.09, 0.07, 0.09]);
  kit.ball('glow', lit(0xffb84a, 1.8), [x, y - 0.28, z], [0.06, 0.09, 0.06]);
  kit.post('solid', 0x3a3a40, [x, y - 0.4, z], 0.07, 0.03);
}

const FUR = [0x8a7a66, 0x6b5a4a, 0x9a8f7c];
const HUNG = [
  'lantern',
  'hare',
  'herbs',
  'fowl',
  'hare',
  'lantern',
  'herbs',
  'hare',
  'fowl',
  'herbs',
  'lantern',
] as const;

export function gameLine(kit: StreetKit, y: number, z: number, from: number, to: number) {
  const sag = (t: number) => y - 0.28 * Math.sin(t * Math.PI);
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i / steps, (i + 1) / steps];
    kit.rod('solid', TWINE, [from + (to - from) * a, sag(a), z], [from + (to - from) * b, sag(b), z], 0.012);
  }
  HUNG.forEach((kind, i) => {
    const t = (i + 0.5) / HUNG.length;
    const [x, top] = [from + (to - from) * t, sag(t)];
    if (kind === 'hare') hare(kit, x, top, z, FUR[i % FUR.length]);
    else if (kind === 'fowl') fowl(kit, x, top, z, i % 2 ? 0x4a4038 : 0x6a5a48);
    else if (kind === 'herbs') herbs(kit, x, top, z);
    else lantern(kit, x, top, z);
  });
}

export function hoarding(kit: StreetKit, notice: UvRect, stencil: UvRect, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', 0x77726a, [0, 0, 0], [3.4, 2.5, 0.24], 0xdcd7cb);
    kit.box('solid', 0x8c8a86, [0, 2.5, 0], [3.6, 0.1, 0.34]);
    for (const side of [-1.6, 1.6]) kit.box('solid', 0x8c8a86, [side, 0, 0.02], [0.3, 2.6, 0.32]);
    kit.pane(notice, -0.62, 1.62, 0.125, 1.5, 0.5);
    kit.sheet('cutout', 0xffffff, [-0.1, 0.42, 0.13], [1.62, 0, 0], [0, 1.62, 0], 0xffffff, stencil);
  });
}
