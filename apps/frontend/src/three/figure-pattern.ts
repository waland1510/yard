import { CHEST, FOOT, FORE, PELVIS, RIGHT, SHIN, SHOULDER_X, THIGH, UPPER } from './figure-bones';
import { type Hold, hill, mix, type Pulls, type Station, smooth, station } from './figure-sculpt';

export interface Pattern {
  body: readonly Station[];
  pleats: readonly [depth: number, count: number];
  sleeve: number;
  cuff: number;
  leg: 'trousers' | 'tights' | 'none';
  /** `half` is an angle in radians, not metres. */
  neckline: readonly [half: number, foot: number] | null;
  collar: 'lapels' | 'stand' | 'round' | 'high';
  sits?: 'lap' | 'floor';
}

export const SHOULDERS: readonly Station[] = [
  [1.3, 0.182, 0.124, 0.124],
  [1.36, 0.178, 0.112, 0.122],
  [1.4, 0.164, 0.094, 0.108],
  [1.435, 0.122, 0.07, 0.088],
  [1.462, 0.08, 0.055, 0.07],
  [1.478, 0.058, 0.048, 0.06],
];

/** Round both thighs in the pose the clothes are modelled in, and down the shins. */
const LAP: readonly Station[] = [
  [0.015, 0.212, 0.15, 0.18],
  [0.28, 0.192, 0.122, 0.13],
  [0.45, 0.186, 0.108, 0.106],
  [0.6, 0.186, 0.103, 0.102],
  [0.76, 0.187, 0.106, 0.108],
  [0.87, 0.186, 0.118, 0.132],
];
const KNEES = [0.42, 0.5, 0.57] as const;
const HIPS = [0.82, 0.875, 0.93, 0.985] as const;

export function forSitting(pattern: Pattern): Pattern {
  const hem = Math.min(pattern.body[0][0], 0.82);
  const lap = [station(LAP, hem), ...LAP.filter(([y]) => y > hem + 0.03)];
  return {
    ...pattern,
    body: [...lap, ...pattern.body.filter(([y]) => y > 0.93)],
    pleats: [pattern.pleats[0] * 0.3, pattern.pleats[1]],
    sits: hem < 0.4 ? 'floor' : 'lap',
  };
}

export function lapRows(hem: number, near: boolean): number[] {
  const knees = hem < 0.3 ? KNEES : [];
  const between = near && hem < 0.6 ? [0.3, 0.68] : [];
  const rows = [...between, ...(near ? knees : knees.slice(1)), ...(near ? [...HIPS, 1.05] : [0.84, 0.92, 1.03])];
  return [hem, ...rows.filter((y) => y > hem + 0.04).sort((a, b) => a - b)];
}

const leftness = (x: number) => smooth(-0.1, 0.1, x);

function lapPulls(x: number, y: number, falls: boolean): Pulls {
  const chest = smooth(0.96, 1.16, y);
  const carried = smooth(0.97, 0.85, y);
  const low = falls ? smooth(0.55, 0.43, y) : 0;
  const left = smooth(-0.05, 0.05, x);
  const legs = (side: number, share: number) =>
    [
      [THIGH + side, carried * share * (1 - low)],
      [SHIN + side, carried * share * low],
    ] as const;
  const pulls: Pulls = [
    [CHEST, chest],
    [PELVIS, (1 - chest) * (1 - carried)],
    ...legs(0, left),
    ...legs(RIGHT, 1 - left),
  ];
  return pulls.filter(([, pull]) => pull > 0);
}

export function trunkPulls(x: number, y: number, sits?: Pattern['sits']): Pulls {
  if (sits) return lapPulls(x, y, sits === 'floor');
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

export function onSleeve(y: number, side: number): Hold {
  const fore = smooth(1.16, 1.07, y);
  return {
    core: [side ? -SHOULDER_X : SHOULDER_X, -0.005],
    pulls: [
      [UPPER + side, 1 - fore],
      [FORE + side, fore],
    ],
  };
}

export function onLeg(y: number, side: number): Hold {
  const held = smooth(0.8, 0.98, y) * 0.75;
  const low = smooth(0.55, 0.43, y);
  const foot = smooth(0.11, 0.04, y) * 0.5;
  return {
    core: [side ? -0.09 : 0.09, -0.004],
    pulls: [
      [PELVIS, held],
      [THIGH + side, (1 - held) * (1 - low)],
      [SHIN + side, low * (1 - foot)],
      [FOOT + side, foot],
    ],
  };
}

export const between = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => mix(from, to, i / (count - 1)));

export const creased = (y: number, middle: number, reach: number, strength: number) =>
  1 - strength * hill(y, middle, reach) * (0.5 + 0.5 * Math.cos((y - middle) * 150));
