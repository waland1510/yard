import { atTheWheel, grip, palm, type StillLook, type StillPose, seated, type Wheel } from '../still-figure';
import type { Spot } from '../tube-light';
import { scrolls } from './covent-garden-wigs';
import { poufWig, whirlWig } from './room-wigs';

const GILT = 0xe7c15a;
const IVORY = 0xf6efdf;

export const GUESTS = {
  countess: {
    skin: 0xf0cdb4,
    hair: 0xb06be0,
    hairstyle: 'none',
    wig: poufWig,
    cut: 'gown',
    coat: 0xd42f72,
    legs: 0xd42f72,
    shoes: GILT,
    shirt: 0xf7c6da,
    trim: GILT,
  },
  dandy: {
    skin: 0xb67f5c,
    hair: 0x25b6ab,
    hairstyle: 'none',
    wig: whirlWig,
    cut: 'tails',
    coat: 0xe8842a,
    legs: 0x3b1f5a,
    shoes: 0x15110f,
    shirt: IVORY,
    trim: 0x3b1f5a,
  },
  critic: {
    skin: 0x7f4f36,
    hair: 0xf3ead8,
    hairstyle: 'none',
    wig: scrolls,
    cut: 'gown',
    coat: 0x1f8a6e,
    legs: 0x1f8a6e,
    shoes: GILT,
    shirt: 0xf0b83c,
    trim: 0xf0b83c,
  },
  heiress: {
    skin: 0xe8bd98,
    hair: 0xf08fb0,
    hairstyle: 'curls',
    hat: { kind: 'brim', colour: 0x2a2350 },
    cut: 'dress',
    coat: 0xf0c23c,
    legs: IVORY,
    shoes: 0xd42f72,
    shirt: 0xf0c23c,
    trim: 0x2a2350,
  },
  bachelor: {
    skin: 0xf0d2b4,
    hair: 0x3d7de0,
    hairstyle: 'crop',
    beard: true,
    cut: 'waistcoat',
    coat: 0x7a4fc4,
    legs: 0xe9edef,
    shoes: GILT,
    shirt: 0xe9edef,
    trim: GILT,
  },
  steward: {
    skin: 0x8c5839,
    hair: 0x17120f,
    hairstyle: 'crop',
    cut: 'jacket',
    coat: IVORY,
    legs: 0x1b1716,
    shoes: 0x120f0d,
    shirt: 0xc7432f,
    trim: GILT,
  },
  footman: {
    skin: 0xe0ac86,
    hair: 0xe9e4da,
    hairstyle: 'tail',
    cut: 'tails',
    coat: 0x1d5a48,
    legs: IVORY,
    shoes: 0x120f0d,
    shirt: IVORY,
    trim: GILT,
  },
  maestro: {
    skin: 0x6f4630,
    hair: 0xe8455f,
    hairstyle: 'curls',
    cut: 'tails',
    coat: 0x3b2a86,
    legs: 0x17120f,
    shoes: 0x120f0d,
    shirt: IVORY,
    trim: GILT,
  },
  captain: {
    skin: 0xc98f6c,
    hair: 0x6b4a86,
    hairstyle: 'crop',
    hat: { kind: 'cap', colour: IVORY },
    cut: 'jacket',
    coat: 0x1d5a48,
    legs: IVORY,
    shoes: 0x120f0d,
    shirt: IVORY,
    trim: GILT,
  },
  charioteer: {
    skin: 0x9a6242,
    hair: 0x2ab3a6,
    hairstyle: 'tail',
    cut: 'tails',
    coat: 0xb3273a,
    legs: IVORY,
    shoes: 0x15110f,
    shirt: IVORY,
    trim: GILT,
  },
  skipper: {
    skin: 0xb9805c,
    hair: 0xe6e0d2,
    hairstyle: 'crop',
    hat: { kind: 'beanie', colour: 0x24405c },
    beard: true,
    cut: 'coat',
    coat: 0xe9b32c,
    legs: 0x2f3a44,
    shoes: 0x2c5a4a,
    shirt: 0x24405c,
    trim: 0xd9a01f,
  },
  mender: {
    skin: 0x8a5a3c,
    hair: 0x2a1a12,
    hairstyle: 'tail',
    cut: 'jacket',
    coat: 0x2f6f7a,
    legs: 0x5b4a38,
    shoes: 0x2c5a4a,
    shirt: 0xf0e6cf,
    trim: 0x2f6f7a,
  },
  landlubber: {
    skin: 0xc3cfa0,
    hair: 0xf08fb0,
    hairstyle: 'none',
    wig: whirlWig,
    cut: 'tails',
    coat: 0x5fc0cf,
    legs: 0xf6efdf,
    shoes: GILT,
    shirt: IVORY,
    trim: GILT,
  },
} as const satisfies Record<string, StillLook>;

const FEET: StillPose['feet'] = [
  [0.1, 0.08, 0.02],
  [-0.1, 0.08, -0.02],
];

export const SERVING: StillPose = {
  hips: 0.93,
  feet: FEET,
  hands: [
    [0.21, 1.15, 0.29],
    [-0.12, 1.0, -0.12],
  ],
  holds: [{ twist: 1.5, curl: -0.35 }],
  nod: 0.06,
};

const AT_THE_HELM: StillPose = {
  hips: 0.93,
  feet: FEET,
  hands: [
    [0.25, 1.15, 0.34],
    [-0.25, 1.15, 0.34],
  ],
};

/** Between the handles, which stand at every eighth of the rim. */
const GRIPPED = Math.PI / 8;

export const steering = (wheel: Wheel): StillPose => atTheWheel(AT_THE_HELM, wheel, GRIPPED);

export const toasting = (seat: number, changes: Partial<StillPose> = {}): StillPose =>
  seated(seat, {
    hands: [
      [0.19, seat + 0.46, 0.3],
      [-0.12, seat + 0.2, 0.26],
    ],
    holds: [{ round: 0.005, elbow: [0.9, -0.35, -0.25] }, { curl: 0.5 }],
    ...changes,
  });

export function inHand(pose: StillPose, at: Spot, turn = 0): Spot {
  const isClosed = pose.holds?.[0]?.round !== undefined;
  const [x, y, z] = isClosed ? grip(pose, 0) : palm(pose, 0, 0.07);
  return [
    at[0] + x * Math.cos(turn) + z * Math.sin(turn),
    at[1] + y - (isClosed ? 0.047 : 0.012),
    at[2] - x * Math.sin(turn) + z * Math.cos(turn),
  ];
}
