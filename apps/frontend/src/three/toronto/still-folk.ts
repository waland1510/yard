import { posed } from '../stagecraft/bank-limb';
import { type StillLook, type StillPose, seated } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';

const LOOKS = {
  veteran: {
    skin: 0xe0b08f,
    hair: 0xdedad0,
    hairstyle: 'crop',
    beard: true,
    hat: { kind: 'beanie', colour: 0x2f5d8a },
    cut: 'parka',
    coat: 0x7a4e2c,
    legs: 0x2c3444,
    shoes: 0x2a1d16,
    shirt: 0xe6dcc6,
    scarf: 0xb3262a,
  },
  commuter: {
    skin: 0x9a6647,
    hair: 0x1d1512,
    hairstyle: 'bob',
    cut: 'coat',
    coat: 0x2f6f63,
    legs: 0x24262c,
    shoes: 0x17130f,
    shirt: 0xf0ead8,
    scarf: 0xe2a63a,
  },
  student: {
    skin: 0xc58c66,
    hair: 0x2a1c14,
    hairstyle: 'crop',
    hat: { kind: 'beanie', colour: 0xc8402e },
    cut: 'jacket',
    coat: 0x3c5a8c,
    legs: 0x39404c,
    shoes: 0xe6e1d6,
    shirt: 0xe9e2cd,
  },
} as const satisfies Record<string, StillLook>;

const FEET: StillPose['feet'] = [
  [0.11, 0.08, 0.04],
  [-0.12, 0.08, -0.05],
];

const POSES = {
  waiting: {
    hips: 0.93,
    glance: 0.25,
    feet: FEET,
    hands: [
      [0.23, 0.92, 0.13],
      [-0.23, 0.92, 0.13],
    ],
  },
  reading: {
    hips: 0.93,
    nod: 0.3,
    feet: FEET,
    hands: [
      [0.09, 1.16, 0.3],
      [-0.09, 1.14, 0.3],
    ],
  },
} as const satisfies Record<string, StillPose>;

interface Place {
  at: Point;
  yaw?: number;
  seat?: number;
}

export function stillPerson(
  kit: StreetKit,
  who: keyof typeof LOOKS,
  doing: keyof typeof POSES | 'sitting',
  { at, yaw, seat = 0.46 }: Place
) {
  posed(kit, LOOKS[who], doing === 'sitting' ? seated(seat) : POSES[doing], {
    at,
    yaw,
    grain: kit.fine ? 'near' : 'far',
  });
}
