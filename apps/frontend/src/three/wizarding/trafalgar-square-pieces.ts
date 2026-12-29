import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { DRUM, RING } from '../front-shapes';
import { BALL, PEA } from '../goods-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { type Cast, clay, type Limb, type Lump, sculpt, sculptAhead, span } from '../sculpture';
import { bevelled } from '../street-furniture';
import type { StreetKit } from '../street-kit';

const BRASS = 0xc9973f;

export interface Army {
  stone: number;
  shadow: number;
}

type Line = readonly number[];
type Draw = (kit: StreetKit, army: Army, fine: boolean) => void;

const pairs = (line: Line) =>
  Array.from({ length: line.length / 2 }, (_, i) => [line[i * 2], line[i * 2 + 1]] as const);

const FOOT = [0.54, 0, 0.58, 0.07, 0.56, 0.2, 0.46, 0.25, 0.48, 0.33, 0.42, 0.42, 0.33, 0.52];
/** A collar: two lips with a groove in between. */
const collar = (y: number, r: number): Line => [
  r * 0.7,
  y - 0.06,
  r,
  y,
  r,
  y + 0.07,
  r * 0.8,
  y + 0.1,
  r * 0.86,
  y + 0.17,
];

function turned(kit: StreetKit, { stone }: Army, line: Line, fine: boolean) {
  kit.shape(lathed(pairs(line), fine ? 28 : 12), 'solid', stone, [0, 0, 0], [1, 1, 1]);
}

const horseCast = ({ stone, shadow }: Army, fine: boolean): Cast => ({
  low: [-0.56, 0.3, -0.66],
  high: [0.56, 2.62, 0.92],
  cell: fine ? 0.062 : 0.13,
  colour: new THREE.Color(stone),
  patina: new THREE.Color(shadow),
});

const band = (kit: StreetKit, y: number, r: number) =>
  kit.shape(RING, 'solid', BRASS, [0, y, 0], [r, r, 0.6], [Math.PI / 2, 0, 0]);

const around = (count: number, r: number, y: number, draw: (x: number, y: number, z: number, turn: number) => void) => {
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * Math.PI * 2;
    draw(Math.sin(turn) * r, y, Math.cos(turn) * r, turn);
  }
};

const HORSE: (Lump | Limb)[] = [
  { at: [0, 0.62, 0], size: [0.42, 0.34, 0.44] },
  { from: [0, 0.75, -0.06], to: [0, 1.75, -0.14], thick: [0.42, 0.26] },
  { at: [0, 1.0, 0.16], size: [0.3, 0.42, 0.3] },
  { at: [0, 2.02, 0.0], size: [0.24, 0.27, 0.3] },
  { at: [0, 1.9, 0.12], size: [0.21, 0.25, 0.24] },
  { from: [0, 2.03, 0.12], to: [0, 1.7, 0.62], thick: [0.2, 0.14] },
  { at: [0, 1.64, 0.68], size: [0.15, 0.14, 0.12] },
  { at: [0, 1.52, 0.56], size: [0.11, 0.08, 0.13] },
  { at: [0.13, 2.13, 0.2], size: [0.09, 0.05, 0.12] },
  { from: [0.12, 2.18, -0.12], to: [0.15, 2.5, -0.1], thick: [0.09, 0.03] },
];
const MANE = clay(
  [
    { from: [0, 2.36, 0.0], to: [0, 2.0, -0.32], thick: [0.12, 0.15] },
    { from: [0, 2.0, -0.32], to: [0, 1.2, -0.42], thick: [0.15, 0.16] },
    { from: [0, 1.2, -0.42], to: [0, 0.75, -0.42], thick: [0.16, 0.08] },
  ],
  0.12
);
const BODY = clay(HORSE, 0.13);

function horse(x: number, y: number, z: number) {
  const side = Math.abs(x);
  const locks = 0.035 * Math.abs(Math.sin(y * 10 + side * 9 + z * 5));
  const nostril = 0.045 - span(side - 0.09, y - 1.66, z - 0.78);
  const mouth = 0.014 - span(Math.max(0, 0.5 - z), (y - 1.585 - (0.7 - z) * 0.35) * 0.9, 0);
  return Math.max(Math.min(BODY(side, y, z), MANE(side, y, z) + locks), nostril, mouth);
}

export const PIECES = {
  pawn: (kit, army, fine) => {
    turned(kit, army, [...FOOT, 0.21, 0.78, 0.18, 1.08, ...collar(1.16, 0.34), 0.2, 1.35], fine);
    kit.shape(
      new THREE.SphereGeometry(0.36, fine ? 22 : 10, fine ? 16 : 7),
      'solid',
      army.stone,
      [0, 1.62, 0],
      [1, 1, 1]
    );
    band(kit, 1.195, 0.34);
  },
  rook: (kit, army, fine) => {
    turned(
      kit,
      army,
      [...FOOT, 0.37, 0.7, 0.33, 1.45, ...collar(1.55, 0.47), 0.44, 1.75, 0.5, 2.06, 0.34, 2.06, 0.34, 1.86],
      fine
    );
    kit.shape(DRUM, 'solid', army.shadow, [0, 1.84, 0], [0.35, 0.03, 0.35]);
    around(6, 0.43, 2.04, (x, y, z, turn) => {
      kit.at(x, y, z, turn, () => kit.box('solid', army.stone, [0, 0, 0], [0.27, 0.27, 0.15]));
    });
    if (fine)
      for (let i = 0; i < 4; i++)
        around(9, 0.345, 0.78 + i * 0.19, (x, y, z, turn) => {
          kit.at(x, y, z, turn + i * 0.35, () => kit.box('solid', army.shadow, [0, 0, 0.005], [0.17, 0.02, 0.02]));
        });
    band(kit, 1.585, 0.47);
  },
  knight: (kit, army, fine) => {
    turned(kit, army, [...FOOT, 0.4, 0.56, 0, 0.6], fine);
    const cast = sculpt(horse, horseCast(army, fine));
    kit.shape(cast, 'solid', 0xffffff, [0, 0.12, 0], [1, 1, 1]);
    band(kit, 0.5, 0.43);
    for (const side of [-1, 1]) {
      kit.ball('solid', 0xffb74a, [side * 0.2, 2.13, 0.25], [0.045, 0.05, 0.06]);
      kit.rod('solid', BRASS, [side * 0.2, 2.05, 0.3], [side * 0.17, 1.78, 0.62], 0.02);
    }
  },
  bishop: (kit, army, fine) => {
    turned(kit, army, [...FOOT, 0.24, 0.95, 0.19, 1.65, ...collar(1.75, 0.38), 0.2, 1.98], fine);
    turned(
      kit,
      army,
      [0.18, 1.96, 0.33, 2.14, 0.36, 2.32, 0.28, 2.56, 0.12, 2.76, 0.06, 2.8, 0.1, 2.86, 0, 2.95],
      fine
    );
    kit.slab('solid', army.shadow, [0.2, 2.5, 0], [0.05, 0.42, 0.62], [0, 0, -0.62]);
    band(kit, 1.785, 0.38);
  },
  queen: (kit, army, fine) => {
    turned(
      kit,
      army,
      [
        ...FOOT,
        0.27,
        1.05,
        0.2,
        2.2,
        ...collar(2.32, 0.42),
        0.22,
        2.56,
        0.3,
        2.85,
        0.46,
        3.08,
        0.36,
        3.08,
        0.2,
        3.2,
        0,
        3.26,
      ],
      fine
    );
    const pearl = fine ? BALL : PEA;
    around(8, 0.43, 3.14, (x, y, z) => kit.shape(pearl, 'solid', BRASS, [x, y, z], [0.085, 0.085, 0.085]));
    kit.shape(pearl, 'solid', BRASS, [0, 3.34, 0], [0.12, 0.13, 0.12]);
    band(kit, 2.355, 0.42);
    band(kit, 2.95, 0.36);
  },
  king: (kit, army, fine) => {
    turned(
      kit,
      army,
      [
        ...FOOT,
        0.3,
        1.1,
        0.23,
        2.4,
        ...collar(2.54, 0.45),
        0.25,
        2.78,
        0.4,
        3.22,
        0.44,
        3.3,
        0.34,
        3.36,
        0.2,
        3.47,
        0,
        3.5,
      ],
      fine
    );
    kit.shape(bevelled(0.13, 0.54, 0.13, 0.025), 'solid', BRASS, [0, 3.74, 0], WHOLE);
    for (const side of [-1, 1])
      kit.shape(bevelled(0.17, 0.13, 0.125, 0.025), 'solid', BRASS, [side * 0.125, 3.79, 0], WHOLE);
    band(kit, 2.575, 0.45);
    band(kit, 3.28, 0.44);
  },
} satisfies Record<string, Draw>;

export type Kind = keyof typeof PIECES;
export const TALL: Record<Kind, number> = { pawn: 1.98, rook: 2.31, knight: 2.6, bishop: 2.95, queen: 3.47, king: 4 };

export const knightAhead = (army: Army, fine: boolean) => sculptAhead(horse, horseCast(army, fine));

export const chessPiece = (kind: Kind, army: Army, fine: boolean) => modelled((kit) => PIECES[kind](kit, army, fine));
