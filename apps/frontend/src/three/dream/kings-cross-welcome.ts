import * as THREE from 'three';
import { bow, SWEETS } from '../confections';
import { CONE, DISC, DRUM, RING } from '../front-shapes';
import { pickFloat, pickFrom } from '../rng';
import { WALL } from '../stagecraft/kings-cross-engine';
import { type Point, type StreetKit, tinted } from '../street-kit';

type Rng = () => number;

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
        if (kit.fine && k < 2) kit.ball('trim', colour, at, [size, size * 1.12, size]);
        else kit.bud('trim', colour, at, size * (kit.fine ? 0.8 : 1.25), i);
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

/** Rose trees either side of the doors. */
export function roseTrees(kit: StreetKit, rng: Rng) {
  for (const side of [-1, 1]) {
    const [x, z] = [side * 2.6, -24.1];
    kit.shape(CONE, 'trim', CREAM, [x, 0.72, z], [0.46, -1.5, 0.46]);
    kit.shape(DRUM, 'trim', GOLD, [x, 0.66, z], [0.48, 0.08, 0.48]);
    kit.post('trim', 0x9a6a48, [x, 0.7, z], 0.045, 0.9);
    for (const [y, r] of [
      [0.82, 0.3],
      [1.95, 0.52],
    ])
      kit.clump('trim', LEAVES[side > 0 ? 1 : 0], [x, y, z], [r, r * (y > 1 ? 1 : 0.5), r], side);
    for (let i = 0; i < 26; i++) {
      const [lean, spin] = [Math.acos(1 - (2 * (i + 0.5)) / 26), i * 2.4 + rng()];
      if (!kit.fine && i % 2) continue;
      const r = 0.5;
      kit.bud(
        'trim',
        i % 3 ? HOT : i % 2 ? CREAM : PINK,
        [x + Math.sin(lean) * Math.cos(spin) * r, 1.95 + Math.cos(lean) * r, z + Math.sin(lean) * Math.sin(spin) * r],
        kit.fine ? 0.12 : 0.17,
        spin
      );
    }
  }
}

function hatBox(kit: StreetKit, [x, y, z]: Point, r: number, colour: number) {
  kit.shape(DRUM, 'trim', colour, [x, y, z], [r, r * 0.95, r]);
  kit.shape(DRUM, 'trim', CREAM, [x, y + r * 0.8, z], [r * 1.06, r * 0.34, r * 1.06]);
  kit.shape(DISC, 'trim', CREAM, [x, y + r * 1.14, z], [r * 1.06, r * 1.06, 1], [-Math.PI / 2, 0, 0]);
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
        kit.shape(RING, 'trim', 0x7a5a64, [side * half * 0.86, 0.12, z], [0.11, 0.11, 0.9]);
      }
      const hoops = kit.fine ? 8 : 5;
      for (let i = 0; i < hoops; i++) {
        const [a, b] = [(i / hoops) * Math.PI, ((i + 1) / hoops) * Math.PI].map(
          (turn) => [side * half, tall + Math.sin(turn) * 0.46, Math.cos(turn) * deep] as const
        );
        kit.rod('trim', GOLD, a, b, 0.034);
      }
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
