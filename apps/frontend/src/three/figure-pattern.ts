import { CHEST, FOOT, FORE, PELVIS, RIGHT, SHIN, THIGH, UPPER } from './figure-bones';
import { hill, mix, type Pulls, type Station, smooth } from './figure-sculpt';

export interface Pattern {
  body: readonly Station[];
  pleats: readonly [depth: number, count: number];
  sleeve: number;
  cuff: number;
  leg: 'trousers' | 'tights' | 'none';
  /** `half` is an angle in radians, not metres. */
  neckline: readonly [half: number, foot: number] | null;
  collar: 'lapels' | 'stand' | 'round' | 'high';
}

export const SHOULDERS: readonly Station[] = [
  [1.3, 0.182, 0.124, 0.124],
  [1.36, 0.178, 0.112, 0.122],
  [1.4, 0.164, 0.094, 0.108],
  [1.435, 0.122, 0.07, 0.088],
  [1.462, 0.08, 0.055, 0.07],
  [1.478, 0.058, 0.048, 0.06],
];

const leftness = (x: number) => smooth(-0.1, 0.1, x);

export function trunkPulls(x: number, y: number): Pulls {
  const chest = smooth(0.96, 1.16, y);
  const carried = smooth(0.94, 0.66, y) * 0.8;
  const low = smooth(0.44, 0.14, y);
  const left = leftness(x);
  const legs = (side: number, share: number) =>
    [
      [THIGH + side, carried * share * (1 - low * 0.8)],
      [SHIN + side, carried * share * low * 0.8],
    ] as const;
  return [[CHEST, chest], [PELVIS, (1 - chest) * (1 - carried)], ...legs(0, left), ...legs(RIGHT, 1 - left)];
}

export function sleevePulls(y: number, side: number): Pulls {
  const held = smooth(1.31, 1.45, y) * 0.75;
  const fore = smooth(1.16, 1.07, y);
  return [
    [CHEST, held],
    [UPPER + side, (1 - held) * (1 - fore)],
    [FORE + side, fore],
  ];
}

export function legPulls(y: number, side: number): Pulls {
  const held = smooth(0.8, 0.98, y) * 0.75;
  const low = smooth(0.55, 0.43, y);
  const foot = smooth(0.11, 0.04, y) * 0.5;
  return [
    [PELVIS, held],
    [THIGH + side, (1 - held) * (1 - low)],
    [SHIN + side, low * (1 - foot)],
    [FOOT + side, foot],
  ];
}

export const between = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => mix(from, to, i / (count - 1)));

export const creased = (y: number, middle: number, reach: number, strength: number) =>
  1 - strength * hill(y, middle, reach) * (0.5 + 0.5 * Math.cos((y - middle) * 150));
