import type { HallLight } from './hall-light';
import { type StillLook, type StillPose, seated } from './still-figure';
import type { Point } from './street-kit';
import { indoors as dressed } from './window-looks';

const seatedAt = (changes: Partial<StillPose>) => seated(0.46, { lean: 0.1, ...changes });

/** In front of each stands a table 0.645 m above the chair's floor, and its edge is 0.26 m away. */
export const MANNERS = {
  eats: seatedAt({
    hands: [
      [0.13, 0.85, 0.36],
      [-0.09, 1.02, 0.31],
    ],
    lean: 0.2,
    nod: 0.22,
  }),
  drinks: seatedAt({
    hands: [
      [0.17, 0.79, 0.34],
      [-0.05, 1.04, 0.27],
    ],
    lean: 0.04,
  }),
  talks: seatedAt({
    hands: [
      [0.22, 0.98, 0.36],
      [-0.17, 0.79, 0.34],
    ],
    glance: 0.55,
    turn: 0.12,
  }),
  listens: seatedAt({
    hands: [
      [0.1, 0.79, 0.37],
      [-0.13, 0.79, 0.35],
    ],
    glance: -0.5,
    nod: 0.06,
  }),
} as const satisfies Record<string, StillPose>;
export type Manner = keyof typeof MANNERS;

export const SERVES: StillPose = {
  hips: 0.93,
  lean: 0.06,
  nod: 0.12,
  feet: [
    [0.1, 0.08, 0.02],
    [-0.1, 0.08, -0.02],
  ],
  hands: [
    [0.21, 1.05, 0.33],
    [-0.21, 1.05, 0.33],
  ],
};

export const WAITER: StillLook = {
  skin: 0xd59c78,
  hair: 0x1a1210,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0xe4ddcf,
  legs: 0x1c1a1f,
  shoes: 0x120f10,
  shirt: 0x8d1b1c,
  trim: 0x8d1b1c,
};

export const guestOf = (first: number, seat: number): StillLook => dressed((first + seat * 5) % 12);

export const overTable = (lamp: Point): HallLight => ({
  lamps: [lamp],
  even: [0.2, 0.172, 0.14],
  lamp: [1.57, 1.31, 0.95],
  reach: 1,
});
