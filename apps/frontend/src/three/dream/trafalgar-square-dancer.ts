import * as THREE from 'three';
import { HEART } from '../confections';
import { Sculpt } from '../figure-sculpt';
import { FINE_RING } from '../front-shapes';
import type { Steps } from '../in-turns';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { clay, type Limb, type Lump, sculpt, sculptAhead } from '../sculpture';
import { swept } from '../stagecraft/natural-history-museum-bones';
import type { Point, StreetKit } from '../street-kit';
import { bead } from './blooms';

const GOLD = 0xffb83c;
const PEARL = 0xfff6ee;
const ROSE = 0xff5fa6;
const HOT = 0xf0308a;
const BLUSH = 0xffd3e4;
const SKIN = new THREE.Color(0xc98a68);
const TIGHTS = new THREE.Color(0xffdfe8);
const SILK = new THREE.Color(0xf23f92);
const SHADE = new THREE.Color(0x8a4a5c);

type Part = Lump | Limb;

const LEGS: Part[] = [
  { from: [0.06, 1.03, 0], to: [0.015, 0.6, 0.02], thick: [0.085, 0.052] },
  { from: [0.015, 0.6, 0.02], to: [0, 0.17, 0], thick: [0.054, 0.028] },
  { from: [-0.07, 1.02, 0], to: [-0.4, 0.86, 0.14], thick: [0.085, 0.052] },
  { from: [-0.4, 0.86, 0.14], to: [-0.07, 0.65, 0.09], thick: [0.052, 0.028] },
];
const SHOES: Part[] = [
  { from: [0, 0.17, 0], to: [0, 0.02, 0.005], thick: [0.036, 0.022] },
  { from: [-0.08, 0.655, 0.092], to: [0.06, 0.56, 0.075], thick: [0.034, 0.02] },
];
const BODICE: Part[] = [
  { at: [0, 1.07, 0], size: [0.125, 0.09, 0.09] },
  { from: [0, 1.1, 0], to: [0, 1.24, 0], thick: [0.09, 0.08] },
  { at: [0, 1.36, 0.01], size: [0.125, 0.12, 0.085] },
  { at: [0.055, 1.38, 0.055], size: [0.055, 0.055, 0.05] },
  { at: [-0.055, 1.38, 0.055], size: [0.055, 0.055, 0.05] },
];
const SHOULDERS: Part[] = [
  { at: [0, 1.46, -0.005], size: [0.15, 0.075, 0.065] },
  { from: [0, 1.48, 0], to: [0, 1.62, 0.01], thick: [0.045, 0.038] },
  { at: [0, 1.735, 0.015], size: [0.076, 0.105, 0.088] },
  { at: [0, 1.69, 0.045], size: [0.055, 0.055, 0.06] },
  ...[-1, 1].flatMap((side): Part[] => [
    { from: [side * 0.14, 1.48, 0], to: [side * 0.34, 1.73, 0.05], thick: [0.04, 0.03] },
    { from: [side * 0.34, 1.73, 0.05], to: [side * 0.2, 1.98, 0.1], thick: [0.03, 0.022] },
    { from: [side * 0.2, 1.98, 0.1], to: [side * 0.09, 2.06, 0.12], thick: [0.024, 0.011] },
  ]),
];
const CASTS = [
  { field: clay(LEGS, 0.05), low: [-0.56, 0.1, -0.16], high: [0.22, 1.16, 0.28], colour: TIGHTS },
  { field: clay(SHOES, 0.02), low: [-0.18, -0.02, -0.1], high: [0.16, 0.76, 0.2], colour: SILK },
  { field: clay(BODICE, 0.06), low: [-0.2, 0.92, -0.16], high: [0.2, 1.52, 0.18], colour: SILK },
  { field: clay(SHOULDERS, 0.04), low: [-0.46, 1.34, -0.16], high: [0.46, 2.14, 0.22], colour: SKIN },
] as const;

function tutu(kit: StreetKit, fine: boolean) {
  const [columns, layers] = [fine ? 72 : 36, fine ? 4 : 2];
  for (let layer = 0; layer < layers; layer++) {
    const reach = 0.46 - layer * 0.045;
    const frill = new Sculpt().sheet(5, columns, (r, c) => {
      const [out, turn] = [r / 4, (c / columns) * Math.PI * 2];
      const wide = 0.1 + (reach - 0.1) * out;
      const ripple = Math.sin(turn * 18 + layer * 1.6);
      return {
        x: Math.sin(turn) * wide,
        y: 1.1 - layer * 0.045 - 0.075 * out ** 2 + 0.026 * ripple * out,
        z: Math.cos(turn) * wide,
        tone: 0.87 + 0.13 * ripple,
      };
    });
    kit.shape(frill.finish(), 'solid', [ROSE, 0xff9cc8, BLUSH, 0xffb6d6][layer], [0, 0, 0], [1, 1, 1]);
  }
}

const cellOf = (fine: boolean) => (fine ? 0.021 : 0.042);

export function* dancerAhead(fine: boolean): Steps<void> {
  for (const { field, low, high, colour } of CASTS)
    yield* sculptAhead(field, { low, high, colour, cell: cellOf(fine), patina: SHADE });
}

/** A dancer of 2.1 m from toe to fingertip, on the point of one foot at the origin. */
export const dancer = (fine: boolean) =>
  modelled((kit) => {
    for (const { field, low, high, colour } of CASTS) {
      const cast = sculpt(field, { low, high, colour, cell: cellOf(fine), patina: SHADE });
      kit.shape(cast, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    }
    if (!fine) {
      kit.rod('solid', TIGHTS, [0.015, 0.6, 0.02], [0, 0.1, 0], 0.036);
      for (const side of [-1, 1]) {
        kit.rod('solid', SKIN, [side * 0.14, 1.48, 0], [side * 0.34, 1.73, 0.05], 0.036);
        kit.rod('solid', SKIN, [side * 0.34, 1.73, 0.05], [side * 0.14, 2.03, 0.11], 0.028);
      }
    }
    tutu(kit, fine);
    const hair = 0x5a2f24;
    kit.ball('solid', hair, [0, 1.762, -0.014], [0.086, 0.1, 0.09]);
    kit.ball('solid', hair, [0, 1.885, -0.02], [0.052, 0.045, 0.052]);
    kit.shape(FINE_RING, 'solid', GOLD, [0, 1.812, 0.0], [0.08, 0.085, 0.09], [Math.PI / 2 - 0.35, 0, 0]);
    for (const [x, tall] of [
      [-0.045, 0.05],
      [0, 0.08],
      [0.045, 0.05],
    ])
      kit.shape(HEART, 'solid', GOLD, [x, 1.835 - Math.abs(x) * 0.2, 0.074 - Math.abs(x) * 0.5], [tall, tall, 0.05]);
    for (const side of [-1, 1]) {
      kit.rod('solid', 0x3a1c22, [side * 0.045, 1.742, 0.094], [side * 0.018, 1.737, 0.102], 0.005);
      kit.ball('solid', 0xf08a8a, [side * 0.045, 1.705, 0.082], [0.016, 0.012, 0.012]);
    }
    kit.ball('solid', 0xd42a5c, [0, 1.677, 0.103], [0.018, 0.008, 0.008]);
    bowOn(kit, [0, 1.12, -0.1]);
  });

function bowOn(kit: StreetKit, [x, y, z]: [number, number, number]) {
  kit.at(x, y, z, Math.PI, () => {
    for (const side of [-1, 1]) {
      kit.shape(HEART, 'solid', HOT, [0, 0, 0], [0.2, 0.26, 0.2], [0, 0, side * 1.75]);
      kit.shape(HEART, 'solid', HOT, [side * 0.05, -0.3, 0], [0.12, 0.32, 0.1], [0, 0, side * 0.2]);
    }
    kit.ball('solid', GOLD, [0, 0, 0.02], [0.03, 0.03, 0.03]);
  });
}

/** The box she turns on, with a heart of gold for a lid. */
export const musicBox = (fine: boolean) =>
  modelled((kit) => {
    const sides = fine ? 48 : 20;
    const box = [
      [0, 0],
      [1.5, 0],
      [1.62, 0.08],
      [1.5, 0.2],
      [1.42, 0.24],
      [1.42, 0.8],
      [1.5, 0.84],
      [1.62, 0.94],
      [1.5, 1.04],
      [0, 1.06],
    ] as const;
    kit.shape(lathed(box, sides), 'solid', ROSE, [0, 0, 0], [1, 1, 1]);
    kit.shape(new THREE.CylinderGeometry(0.72, 0.8, 0.12, sides), 'solid', PEARL, [0, 1.1, 0], [1, 1, 1]);
    for (const [y, r] of [
      [0.08, 1.6],
      [0.94, 1.6],
      [1.14, 0.76],
    ])
      kit.shape(FINE_RING, 'solid', GOLD, [0, y, 0], [r, r, 0.6], [Math.PI / 2, 0, 0]);
    const beads = fine ? 26 : 12;
    for (let i = 0; i < beads; i++) {
      const turn = (i / beads) * Math.PI * 2;
      bead(kit, 'solid', PEARL, [Math.sin(turn) * 1.64, 0.94, Math.cos(turn) * 1.64], 0.09, i);
      if (i % 2 === 0 && Math.cos(turn) > -0.2)
        kit.shape(
          HEART,
          'solid',
          GOLD,
          [Math.sin(turn) * 1.42, 0.3, Math.cos(turn) * 1.42],
          [0.4, 0.42, 0.3],
          [0, turn, 0]
        );
    }
    let from: [number, number, number] | null = null;
    const steps = fine ? 44 : 24;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = 3.5 * Math.sin(a) ** 3;
      const y = 4.05 + 0.216 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      const to: [number, number, number] = [x, y, -0.95];
      if (from) kit.rod('solid', GOLD, from, to, 0.13);
      if (i % 2) kit.ball('solid', PEARL, [x, y, -0.8], [0.15, 0.15, 0.12]);
      from = to;
    }
  });

/** Points along x, and is turned by the shaft. */
export const windingKey = () =>
  modelled((kit) => {
    kit.rod('solid', GOLD, [0, 0, 0], [1.5, 0, 0], 0.14);
    kit.ball('solid', GOLD, [0.15, 0, 0], [0.16, 0.34, 0.34]);
    kit.ball('solid', GOLD, [1.5, 0, 0], [0.2, 0.26, 0.26]);
    const bow = Array.from({ length: 27 }, (_, i): Point => {
      const a = (i / 26) * Math.PI * 2;
      const up = 0.074 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      return [2.75 + up, 1.24 * Math.sin(a) ** 3, 0];
    });
    kit.shape(
      swept(bow, () => 0.15, 8, 48),
      'solid',
      GOLD,
      [0, 0, 0],
      [1, 1, 1]
    );
    kit.ball('solid', GOLD, bow[0], [0.16, 0.16, 0.16]);
  });
