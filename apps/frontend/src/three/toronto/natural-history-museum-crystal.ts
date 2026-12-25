import { made, type Quad } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { barrel, cone } from './pieces';

const [A, B, C, D]: readonly Point[] = [
  [-0.5, 0, 0.5],
  [0.5, 0, 0.5],
  [0.5, 0, -0.5],
  [-0.5, 0, -0.5],
];
const [E, F, G, H]: readonly Point[] = [
  [-0.12, 0.84, 0.14],
  [0.2, 1, 0.1],
  [0.16, 0.9, -0.16],
  [-0.14, 0.76, -0.12],
];
const SIDES: readonly Quad[] = [
  [A, B, F, E],
  [B, C, G, F],
  [C, D, H, G],
  [D, A, E, H],
  [E, F, G, H],
];
const SPOTS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;
/** Stands on its base, a metre each way, and comes to a crooked end. */
const SHARD = made(SIDES, (_, i) => SPOTS[i]);

interface Spike {
  at: Point;
  size: Point;
  tilt: Point;
  tone: number;
}

const SPIKES: readonly Spike[] = [
  { at: [-14, 7.5, -23.5], size: [7.6, 18.5, 6.5], tilt: [0.1, 0.35, -0.82], tone: 0xffffff },
  { at: [-13, 3.6, -31], size: [7, 14, 6], tilt: [0.25, -0.4, -1.36], tone: 0xc4d2da },
  { at: [-10.5, 8, -33], size: [7.5, 18, 7], tilt: [0.1, 0.7, -0.38], tone: 0xdbe5ea },
  { at: [13.5, 6, -34], size: [8, 18.5, 7], tilt: [0.2, -0.5, 0.78], tone: 0xe6edf0 },
  { at: [13.5, 10, -29], size: [6, 12, 5.5], tilt: [0.25, 0.2, 1.22], tone: 0xc4d2da },
];

export function crystal(kit: StreetKit, skin: UvRect) {
  for (const { at, size, tilt, tone } of SPIKES) kit.shape(SHARD, 'pane', tone, at, size, tilt, skin);
}

/** Bits of London's wall, on the floor where they landed. */
export function rubble(kit: StreetKit, rng: () => number) {
  for (let i = 0; i < 26; i++) {
    const side = i % 3 ? -1 : 1;
    const [x, z, size] = [side * (6.6 + rng() * 3.4), -21.5 - rng() * 7, 0.25 + rng() * 0.6];
    const turn: Point = [rng() * 3, rng() * 3, rng() * 3];
    if (!kit.fine && i % 2) continue;
    kit.slab(
      'solid',
      tinted(0xc79a6a, 0.7 + (i % 4) * 0.12),
      [x, 0.08 + size * 0.3, z],
      [size * 1.3, size * 0.8, size],
      turn
    );
  }
}

const HIDE = 0x6f8f58;

/** A stegosaurus the road crew could have made. Looks along -x. */
export function coneosaurus(kit: StreetKit, [x, y, z]: Point, size: number, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    const s = size;
    kit.ball('solid', HIDE, [0, 1.55 * s, 0], [1.35 * s, 0.78 * s, 0.62 * s]);
    kit.rod('solid', HIDE, [-1.1 * s, 1.5 * s, 0], [-1.95 * s, 1.15 * s, 0], 0.26 * s);
    kit.ball('solid', HIDE, [-2.15 * s, 1.08 * s, 0], [0.42 * s, 0.25 * s, 0.24 * s]);
    kit.rod('solid', HIDE, [1.05 * s, 1.5 * s, 0], [2 * s, 1.15 * s, 0], 0.3 * s);
    kit.rod('solid', HIDE, [1.95 * s, 1.17 * s, 0], [2.9 * s, 1.25 * s, 0], 0.16 * s);
    for (const side of [-1, 1]) {
      kit.ball('solid', 0xffffff, [-2.24 * s, 1.18 * s, side * 0.2 * s], [0.08 * s, 0.09 * s, 0.05 * s]);
      kit.ball('solid', 0x14181c, [-2.28 * s, 1.18 * s, side * 0.24 * s], [0.04 * s, 0.05 * s, 0.03 * s]);
      for (const at of [-0.7, 0.7]) barrel(kit, [at * s, 0, side * 0.42 * s]);
    }
    for (const [i, at] of [-1.55, -1, -0.42, 0.2, 0.82, 1.42, 1.98, 2.5].entries()) {
      const back = [1.45, 2.02, 2.24, 2.28, 2.1, 1.66, 1.3, 1.34][i];
      cone(kit, [at * s, back * s, 0], (i === 7 ? 0.75 : 1.5 - Math.abs(i - 3) * 0.17) * s);
    }
  });
}
