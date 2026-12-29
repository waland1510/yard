import * as THREE from 'three';
import { SWEETS } from '../confections';
import { DISC, DRUM, RING } from '../front-shapes';
import { pickFloat, pickFrom } from '../rng';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { WALL } from '../stagecraft/kings-cross-engine';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { bead, rose } from './blooms';
import { leafed } from './regents-park-topiary';
import { bow } from './ribbon-bow';
import { puck, tub } from './tableware';

type Rng = () => number;

const WHOLE: Point = [1, 1, 1];
const [HOT, PINK, CREAM, MINT, LILAC, GOLD] = [0xff3f94, 0xffa3cb, 0xfffaf2, 0xa8e6dc, 0xc6b2f2, 0xf0bd55];

/** Balloons along the two great arches. */
export function balloonsRoundTheArches(kit: StreetKit, rng: Rng) {
  const steps = 34;
  for (const side of [-1, 1])
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI;
      for (let k = 0; k < 3; k++) {
        const [colour, size, out, up] = [
          pickFrom(rng, SWEETS),
          pickFloat(rng, 0.24, 0.42),
          pickFloat(rng, -0.26, 0.26),
          pickFloat(rng, 0.1, 0.5),
        ];
        if (!kit.fine && k) continue;
        const reach = 6.75 + out;
        const at = [side * 8.2 + Math.cos(angle) * reach, 4.9 + Math.sin(angle) * reach, WALL + 0.25 + up] as const;
        if (kit.fine) kit.ball('trim', colour, at, [size, size * 1.12, size]);
        else bead(kit, 'trim', colour, at, size * 1.25, i);
      }
    }
}

/** A runner of pink carpet from the doors to the kerb. */
export function pinkCarpet(kit: StreetKit) {
  const [near, far] = [-12.6, -26.9];
  kit.floor('trim', GOLD, -1.32, far, 1.32, near, 0.072);
  kit.floor('trim', HOT, -1.2, far, 1.2, near + 0.1, 0.08);
  for (let i = 0; i < 6; i++)
    kit.shape(DISC, 'trim', tinted(PINK, 1.02), [0, 0.088, -14 - i * 2.1], [0.34, 0.34, 1], [-Math.PI / 2, 0, 0]);
}

const LEAVES = [0x6fae5c, 0x86c46e];
const DOME = new THREE.IcosahedronGeometry(1, 5);
DOME.setAttribute(
  'color',
  new THREE.BufferAttribute(new Float32Array(DOME.attributes.position.count * 3).fill(0.5), 3)
);
/** Rose trees either side of the doors. */
export function roseTrees(kit: StreetKit, rng: Rng) {
  const clipped = kit.fine ? leafed(DOME, 360, 0.36, LEAVES, 'box') : null;
  for (const side of [-1, 1]) {
    const [x, z] = [side * 2.6, -24.1];
    tub(kit, CREAM, 0x8a5a48, [x, 0.055, z], 0.46, 0.7);
    kit.shape(RING, 'trim', GOLD, [x, 0.7, z], [0.46, 0.46, 0.6], [Math.PI / 2, 0, 0]);
    kit.post('trim', 0x9a6a48, [x, 0.7, z], 0.045, 0.9);
    for (const [y, r, flat] of [
      [0.82, 0.3, 0.5],
      [1.95, 0.52, 1],
    ]) {
      kit.clump('trim', LEAVES[side > 0 ? 1 : 0], [x, y, z], [r, r * flat, r], side);
      if (clipped) kit.shape(clipped, 'leaf', 0xffffff, [x, y, z], [r, r * flat, r], [0, side, 0]);
    }
    for (let i = 0; i < 26; i++) {
      const [lean, spin] = [Math.acos(1 - (2 * (i + 0.5)) / 26), i * 2.4 + rng()];
      if (!kit.fine && i % 2) continue;
      const way: Point = [Math.sin(lean) * Math.cos(spin), Math.cos(lean), Math.sin(lean) * Math.sin(spin)];
      rose(
        kit,
        i % 3 ? HOT : i % 2 ? CREAM : PINK,
        [x + way[0] * 0.57, 1.95 + way[1] * 0.57, z + way[2] * 0.57],
        way,
        kit.fine ? 0.14 : 0.2,
        { spin }
      );
    }
  }
  clipped?.dispose();
}

function hatBox(kit: StreetKit, [x, y, z]: Point, r: number, colour: number) {
  puck(kit, colour, [x, y, z], r, r * 0.95);
  puck(kit, CREAM, [x, y + r * 0.8, z], r * 1.06, r * 0.34);
  bow(kit, [x, y + r * 1.2, z + r * 0.2], r * 0.85, HOT);
}

function suitcase(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, colour: number) {
  kit.box('trim', colour, [x, y, z], [w, h, d], tinted(colour, 1.05));
  for (const side of [-1, 1]) kit.box('trim', CREAM, [x + side * w * 0.32, y, z], [w * 0.08, h * 1.02, d * 1.04]);
  kit.box('trim', GOLD, [x, y + h * 0.42, z + d / 2], [w * 0.14, h * 0.2, 0.03]);
}

function dress(kit: StreetKit, [x, y, z]: Point, colour: number, sash: number) {
  const profile = [
    [0.32, 0],
    [0.26, 0.22],
    [0.16, 0.5],
    [0.075, 0.68],
    [0.11, 0.86],
    [0.09, 0.98],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  const skirt = new THREE.LatheGeometry(profile, kit.fine ? 14 : 7);
  kit.shape(skirt, 'trim', colour, [x, y, z], [1.1, 1.15, 0.72]);
  skirt.dispose();
  kit.shape(DRUM, 'trim', sash, [x, y + 0.75, z], [0.095, 0.07, 0.07]);
  for (const side of [-1, 1]) kit.rod('trim', GOLD, [x + side * 0.1, y + 1.12, z], [x, y + 1.22, z], 0.012);
  kit.rod('trim', GOLD, [x, y + 1.22, z], [x, y + 1.32, z], 0.012);
}

/** A hotel's brass cart, with everything one needs for a weekend. */
export function bellhopCart(kit: StreetKit) {
  kit.at(-2.95, 0.055, -15.3, 0.12, () => {
    const [half, deep, tall] = [0.95, 0.42, 1.72];
    kit.box('trim', HOT, [0, 0.24, 0], [half * 2.2, 0.1, deep * 2.3], tinted(HOT, 1.05));
    kit.box('trim', GOLD, [0, 0.2, 0], [half * 2.26, 0.06, deep * 2.4]);
    for (const side of [-1, 1]) {
      for (const z of [-deep, deep]) {
        kit.post('trim', GOLD, [side * half, 0.3, z], 0.034, tall - 0.3);
        kit.clump('trim', 0x7a5a64, [side * half * 0.86, 0.11, z], [0.045, 0.11, 0.11]);
      }
      const hoop = Array.from({ length: 9 }, (_, i): Joint => {
        const turn = (i / 8) * Math.PI;
        return [side * half, tall - 0.02 + Math.sin(turn) * 0.48, Math.cos(turn) * deep, 0.034];
      });
      kit.shape(
        limb(hoop, kit.fine ? { sides: 8, steps: 18 } : { sides: 5, steps: 6 }),
        'trim',
        GOLD,
        [0, 0, 0],
        WHOLE
      );
    }
    kit.rod('trim', GOLD, [-half, tall + 0.46, 0], [half, tall + 0.46, 0], 0.034);
    for (const [i, colour] of [HOT, MINT, 0xffd36e, LILAC].entries())
      dress(kit, [-0.62 + i * 0.41, 0.86, 0], colour, i % 2 ? HOT : GOLD);
    suitcase(kit, [-0.4, 0.34, 0.1], [0.95, 0.3, 0.6], PINK);
    suitcase(kit, [0.52, 0.34, 0.08], [0.7, 0.42, 0.56], MINT);
    suitcase(kit, [-0.4, 0.64, 0.08], [0.72, 0.2, 0.5], LILAC);
    hatBox(kit, [1.36, 0, 0.3], 0.33, PINK);
    hatBox(kit, [1.34, 0.41, 0.28], 0.26, MINT);
  });
}
