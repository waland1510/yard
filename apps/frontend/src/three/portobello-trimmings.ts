import { darker, peg } from './court-kit';
import { COUNTER } from './market-stall';
import { curtain } from './pleats';
import { bevelled, turned } from './street-furniture';
import type { Point, Shade, StreetKit } from './street-kit';

type Size = readonly [high: number, deep: number];

const LID = 0.018;
const SACK = [
  [0.14, 0],
  [0.2, 0.04],
  [0.21, 0.2],
  [0.17, 0.36],
  [0.09, 0.43],
  [0.07, 0.46],
  [0.11, 0.54],
  [0.07, 0.53],
  [0.001, 0.47],
] as const;

export function tablecloth(kit: StreetKit, wide: number, front: number, colour: Shade) {
  const [half, back, top] = [wide / 2, -0.72, COUNTER + 0.01];
  kit.sheet('solid', colour, [-half, top, front], [wide, 0, 0], [0, 0, back - front]);
  const corners = [
    [-half, front],
    [half, front],
    [half, back],
    [-half, back],
  ] as const;
  for (const [i, corner] of corners.entries())
    curtain(kit, colour, corner, corners[(i + 1) % 4], [COUNTER - 0.11, top], 0.13, 0.022);
}

export function riser(kit: StreetKit, wide: number, [y, z]: Size, [high, deep]: Size, wood: Shade) {
  kit.box('solid', wood, [0, y, z], [wide, high - LID, deep]);
  kit.box('solid', darker(wood, 1.2), [0, y + high - LID, z], [wide + 0.03, LID, deep + 0.03]);
  const bays = Math.max(1, Math.round(wide / 0.6));
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * (wide - 0.05);
    kit.box('solid', darker(wood, 0.76), [x, y, z - deep / 2 - 0.008], [0.05, high - LID, 0.016]);
  }
}

export function suitcase(kit: StreetKit, [x, y, z]: Point, [w, h, d]: Point, hide: Shade) {
  const strap = 0x3b2618;
  kit.shape(bevelled(1, 1, 1, 0.03), 'solid', hide, [x, y + h / 2, z], [w, h, d]);
  kit.box('solid', darker(hide, 0.55), [x, y + h * 0.62, z], [w + 0.004, 0.012, d + 0.004]);
  for (const side of [-1, 1]) {
    const at: Point = [x + side * w * 0.3, y + h / 2, z];
    kit.shape(bevelled(1, 1, 1, 0.02), 'solid', strap, at, [0.045, h * 1.03, d * 1.03]);
    kit.box('iron', 0xb8893a, [at[0], y + h * 0.5, z + d * 0.515], [0.055, 0.045, 0.012]);
    peg(
      kit,
      'iron',
      strap,
      [x + side * 0.08, y + h * 0.55, z + d / 2],
      [x + side * 0.08, y + h * 0.55, z + d / 2 + 0.036],
      0.01
    );
  }
  const grip = [y + h * 0.55, z + d / 2 + 0.034] as const;
  peg(kit, 'iron', strap, [x - 0.095, ...grip], [x + 0.095, ...grip], 0.014);
}

function slattedBox(kit: StreetKit, at: Point, [w, h, d]: Point, turn: number, wood: Shade) {
  kit.at(...at, turn, () => {
    kit.box('solid', 0x3b2c1e, [0, 0.01, 0], [w - 0.05, h * 0.72, d - 0.05]);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        kit.box('solid', darker(wood, 0.8), [x * (w / 2 - 0.025), 0, z * (d / 2 - 0.025)], [0.03, h, 0.03]);
    for (let i = 0; i < 3; i++) {
      const y = 0.015 + (i * (h - 0.03)) / 3;
      for (const side of [-1, 1]) {
        kit.box('solid', wood, [0, y, side * (d / 2 - 0.004)], [w, h / 3 - 0.03, 0.012]);
        kit.box('solid', wood, [side * (w / 2 - 0.004), y, 0], [0.012, h / 3 - 0.03, d - 0.02]);
      }
    }
  });
}

function carton(kit: StreetKit, at: Point, [w, h, d]: Point, turn: number) {
  kit.at(...at, turn, () => {
    kit.box('solid', 0xa88358, [0, 0, 0], [w, h, d]);
    kit.box('solid', 0xc9ad7e, [0, 0.002, 0], [0.055, h, d + 0.004]);
    for (const side of [-1, 1]) {
      kit.box('solid', 0x5a4128, [side * (w / 2), h * 0.62, 0], [0.004, 0.035, 0.11]);
      kit.slab('solid', 0x98754d, [side * (w / 2 + 0.05), h - 0.03, 0], [0.12, 0.006, d - 0.01], [0, 0, side * -0.9]);
    }
  });
}

export function stores(kit: StreetKit, wide: number, kept: 'fruit' | 'clothes') {
  const x = (share: number) => share * wide;
  if (kept === 'fruit') {
    for (const [i, share] of [-0.38, -0.2, 0.24].entries()) {
      const wood = [0xb08a5a, 0x9a7448, 0xbc9868][i];
      slattedBox(kit, [x(share), 0, -0.24], [0.56, 0.27, 0.38], (i - 1) * 0.07, wood);
      if (i !== 1) slattedBox(kit, [x(share) + 0.02, 0.275, -0.25], [0.56, 0.27, 0.38], 0.05 - i * 0.06, wood);
    }
    for (const [share, z] of [
      [0.02, -0.28],
      [0.1, -0.1],
      [0.42, -0.3],
    ])
      kit.shape(turned('potato sack', SACK, 12), 'solid', 0xa58a5f, [x(share), 0, z], [1, 1, 0.9], [0, share * 9, 0]);
    return;
  }
  carton(kit, [x(-0.37), 0, -0.22], [0.56, 0.36, 0.42], 0.05);
  carton(kit, [x(-0.17), 0, -0.26], [0.48, 0.3, 0.4], -0.09);
  carton(kit, [x(-0.36), 0.362, -0.23], [0.46, 0.24, 0.36], -0.04);
  carton(kit, [x(0.36), 0, -0.24], [0.6, 0.4, 0.44], 0.03);
  suitcase(kit, [x(0.12), 0, -0.26], [0.62, 0.2, 0.42], 0x5b4a3a);
}
