import * as THREE from 'three';
import { CONE, DRUM, RING } from '../front-shapes';
import { BULB, lit, type Point, type Shade, StreetKit } from '../street-kit';

const COAT = 0x6a3a8c;
const LINING = 0xe8892a;
const VEST = 0x9ab83a;
const BRASS = 0xe0b04a;
const SKIN = 0xeeb896;
const HAIR = 0xe0641f;
const [BIG, MIDDLING, SMALL] = [18, 11, 7].map((n) => new THREE.SphereGeometry(1, n, Math.round(n * 0.66)));
const HAT = 5.12;
export const SHOULDER: Point = [-1.1, 2.6, 0];
export const NECK: Point = [0, 3.3, 0.05];

export function lump(kit: StreetKit, colour: Shade, at: Point, size: Point, tilt: Point = [0, 0, 0]) {
  const reach = Math.max(...size) * (kit.fine ? 1 : 0.24);
  kit.shape(reach > 0.45 ? BIG : reach > 0.18 ? MIDDLING : SMALL, 'solid', colour, at, size, tilt);
}

export function made(fine: boolean, draw: (kit: StreetKit) => void) {
  const kit = new StreetKit(fine);
  draw(kit);
  return kit.layer('solid').geometry();
}

export function limb(
  kit: StreetKit,
  colours: readonly Shade[],
  a: Point,
  b: Point,
  thick: number,
  beads = kit.fine ? 9 : 4
) {
  for (let i = 0; i <= beads; i++) {
    const t = i / beads;
    const at = [0, 1, 2].map((axis) => a[axis] + (b[axis] - a[axis]) * t) as unknown as Point;
    lump(kit, colours[i % colours.length], at, [thick, thick, thick]);
  }
}

/** Everything that keeps still while he shows off. Origin on the parapet he sits on. */
export function trickster(kit: StreetKit) {
  lump(kit, COAT, [0, 0.5, -0.1], [1.2, 0.8, 1]);
  lump(kit, COAT, [0, 1.9, -0.1], [1.22, 1.5, 0.92]);
  lump(kit, VEST, [0, 1.75, 0.3], [0.86, 1.25, 0.72]);
  for (let i = 0; i < 4; i++) lump(kit, BRASS, [0, 1.05 + i * 0.42, 1.02 - Math.abs(i - 1.4) * 0.04], [0.1, 0.1, 0.06]);
  for (const side of [-1, 1]) {
    const trousers = [LINING, 0x4a2666];
    limb(kit, trousers, [side * 0.55, 0.45, 0.2], [side * 0.86, 0.6, 1.5], 0.44, 4);
    limb(kit, trousers, [side * 0.86, 0.35, 1.56], [side * 0.95, -1.7, 1.66], 0.36, 7);
    lump(kit, 0x7a2b22, [side * 0.98, -2.2, 1.95], [0.42, 0.36, 0.86], [0.08, 0, 0]);
    lump(kit, 0x5c1f1a, [side * 0.96, -1.95, 1.66], [0.42, 0.34, 0.42]);
    for (let i = 0; i < 6; i++) {
      const a = i * 0.72 - 0.9;
      const r = 0.36 - i * 0.03;
      lump(
        kit,
        0x7a2b22,
        [side * 0.98, -1.86 + Math.sin(a) * r, 2.72 + Math.cos(a) * r],
        [0.17 - i * 0.012, 0.17, 0.17]
      );
    }
    lump(kit, BRASS, [side * 0.98, -1.86, 2.68], [0.13, 0.13, 0.13]);
    kit.slab('solid', LINING, [side * 0.5, 2.3, 0.74], [0.36, 1.1, 0.1], [-0.36, side * 0.5, side * -0.32]);
    lump(kit, COAT, [side * 1.08, 2.62, -0.05], [0.52, 0.52, 0.52]);
    kit.shape(CONE, 'solid', 0xd13a46, [side * 0.72, 3.02, 0.72], [0.4, 0.72, 0.18], [0, 0, (side * Math.PI) / 2]);
    for (const dx of [0.36, 0.56]) lump(kit, 0xfff1d8, [side * dx, 3.04, 0.86], [0.07, 0.07, 0.05]);
  }
  lump(kit, 0xa82834, [0, 3.02, 0.8], [0.2, 0.22, 0.16]);
  limb(kit, [COAT], [1.15, 2.6, 0], [2.05, 1.75, 0.5], 0.4);
  limb(kit, [COAT], [2.05, 1.75, 0.5], [2.35, 2.55, 1.05], 0.34);
  lump(kit, LINING, [2.37, 2.68, 1.1], [0.42, 0.18, 0.42]);
  lump(kit, 0xfff6e6, [2.4, 2.98, 1.14], [0.33, 0.33, 0.33]);
  kit.rod('solid', 0x2a1a14, [2.1, 2.7, 1.3], [3.15, 4.5, 1.35], 0.075);
  kit.rod('solid', 0xfff6e6, [3.05, 4.34, 1.35], [3.24, 4.66, 1.35], 0.085);
  kit.shape(BULB, 'glow', lit(0xffe08a, 4), [3.3, 4.8, 1.35], [0.17, 0.26, 0.17]);
}

/** Turns about the neck. */
export const face = (fine: boolean) =>
  made(fine, (kit) => {
    lump(kit, SKIN, [0, 1, 0], [1.06, 1.12, 1]);
    lump(kit, SKIN, [0, 0.42, 0.24], [0.74, 0.46, 0.72]);
    for (const side of [-1, 1]) {
      lump(kit, SKIN, [side * 1.06, 0.98, 0], [0.18, 0.3, 0.22]);
      for (let i = 0; i < 6; i++)
        lump(kit, HAIR, [side * (0.96 + (i % 2) * 0.2), 0.72 + i * 0.2, -0.2 - (i % 3) * 0.14], [0.3, 0.26, 0.3]);
      lump(kit, 0xffffff, [side * 0.38, 1.24, 0.84], [0.27, 0.32, 0.18]);
      lump(kit, 0x2d6e58, [side * 0.38, 1.2, 0.99], [0.14, 0.16, 0.08]);
      lump(kit, 0x0d0a10, [side * 0.38, 1.2, 1.05], [0.075, 0.09, 0.05]);
      lump(kit, 0xffffff, [side * 0.38 + 0.06, 1.27, 1.09], [0.03, 0.03, 0.02]);
      kit.slab('solid', HAIR, [side * 0.42, 1.74, 0.8], [0.5, 0.13, 0.16], [-0.4, 0, side * -0.3]);
      lump(kit, 0xe5745a, [side * 0.7, 0.82, 0.7], [0.22, 0.18, 0.14]);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.36;
        const grow = 0.17 - i * 0.012;
        const [x, y] =
          i < 4 ? [0.16 + i * 0.17, 0.6 - i * 0.03] : [0.84 + Math.sin(a - 1.3) * 0.2, 0.7 - Math.cos(a - 1.3) * 0.2];
        lump(kit, HAIR, [side * x, y, 1.02 - x * 0.24], [grow, grow, 0.11]);
      }
    }
    lump(kit, 0xd9664a, [0, 0.88, 1.08], [0.24, 0.22, 0.24]);
    for (let i = -4; i <= 4; i++) {
      const [x, y, z] = [i * 0.125, 0.26 + i * i * 0.014, 0.92 - i * i * 0.011];
      lump(kit, 0x4a0f18, [x, y, z], [0.13, 0.19 - i * i * 0.007, 0.08]);
      lump(kit, 0xfff6e2, [x, y + 0.1, z + 0.045], [0.066, 0.075, 0.04]);
    }
    kit.shape(RING, 'solid', BRASS, [0.38, 1.22, 1.1], [0.36, 0.36, 0.5]);
    kit.rod('solid', BRASS, [0.7, 1.1, 1.08], [0.84, 0.1, 0.8], 0.02);
  });

/** The arm and the hat it holds, turning about the shoulder. */
export const doffing = (fine: boolean) =>
  made(fine, (kit) => {
    const from = (x: number, y: number, z: number): Point => [x - SHOULDER[0], y - SHOULDER[1], z - SHOULDER[2]];
    limb(kit, [COAT], from(-1.15, 2.6, 0), from(-2.25, 3.2, 0.25), 0.4);
    limb(kit, [COAT], from(-2.25, 3.2, 0.25), from(-1.75, 4.55, 0.35), 0.34);
    lump(kit, LINING, from(-1.7, 4.68, 0.36), [0.42, 0.18, 0.42], [0, 0, -0.3]);
    lump(kit, 0xfff6e6, from(-1.55, 4.96, 0.38), [0.34, 0.32, 0.34]);
    const hat = from(0, HAT, 0);
    kit.shape(DRUM, 'solid', 0x2f1c44, hat, [1.5, 0.09, 1.4]);
    lump(kit, 0x2f1c44, [hat[0], hat[1] + 0.05, hat[2]], [1.5, 0.05, 1.4]);
    const crown = new THREE.CylinderGeometry(1.05, 0.86, 1.62, 24, 1, false).translate(0, 0.81, 0);
    kit.shape(crown, 'solid', 0x3b2456, hat, [1, 1, 1]);
    crown.dispose();
    kit.shape(DRUM, 'solid', LINING, [hat[0], hat[1] + 0.08, hat[2]], [0.93, 0.3, 0.93]);
    kit.shape(RING, 'solid', BRASS, [hat[0], hat[1] + 0.24, hat[2] + 0.93], [0.17, 0.17, 0.6]);
  });
