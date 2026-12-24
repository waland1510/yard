import { CONE, DRUM } from '../front-shapes';
import { makeRng } from '../rng';
import { type StillLook, type StillPose, stillFigure } from '../still-figure';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';
import { bookPile } from '../wizard-props';

const BRASS = 0xd9a24e;
const WOOD = 0x6e4426;

export function statuette(kit: StreetKit, look: StillLook, pose: StillPose, [x, y, z]: Point, yaw: number) {
  const { body, head } = stillFigure(look, pose, 'far');
  kit.at(x, y, z, yaw, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      part.dispose();
    }
  });
}

const scholar = (coat: number, hat: number, more: Partial<StillLook> = {}): StillLook => ({
  skin: 0xd9a681,
  hair: 0xd8d2c8,
  hairstyle: 'long',
  hat: { kind: 'wizard', colour: hat },
  cut: 'robe',
  coat,
  legs: 0x17141d,
  shoes: 0x1a1518,
  shirt: 0xe8dcc0,
  ...more,
});

const STANDING = {
  hips: 0.95,
  feet: [
    [0.1, 0.08, 0.04],
    [-0.1, 0.08, -0.02],
  ],
} as const;

/** Its eyepiece is 1.45 m up, over the place given, and it looks along z. */
function spyglass(kit: StreetKit) {
  const [eye, end]: [Point, Point] = [
    [0, 1.45, 0],
    [0, 2.35, 1.15],
  ];
  const at = (t: number): Point => [0, eye[1] + (end[1] - eye[1]) * t, end[2] * t];
  kit.rod('solid', BRASS, at(-0.12), at(0.1), 0.05);
  kit.rod('solid', 0x5a1f28, at(0.06), at(0.62), 0.085);
  kit.rod('solid', BRASS, at(0.6), at(1), 0.12);
  for (const [dx, dz] of [
    [-0.42, 0.3],
    [0.42, 0.3],
    [0, 1],
  ])
    kit.rod('solid', WOOD, [dx, 0, dz], [0, 1.7, 0.5], 0.03);
}

export function astronomers(kit: StreetKit) {
  kit.at(-4.6, 0.06, -20.6, 2.5, () => {
    spyglass(kit);
    const peering: StillPose = {
      ...STANDING,
      lean: 0.18,
      nod: -0.3,
      hands: [
        [0.12, 1.42, 0.2],
        [-0.16, 1.3, 0.3],
      ],
    };
    statuette(kit, scholar(0x3a2a6e, 0x3a2a6e, { beard: true }), peering, [0.02, 0, -0.28], 0);
  });
  if (!kit.fine) return;
  const pointing: StillPose = {
    ...STANDING,
    nod: -0.5,
    hands: [
      [0.52, 1.95, 0.32],
      [-0.24, 1.02, 0.24],
    ],
  };
  const noting: StillPose = {
    ...STANDING,
    nod: 0.3,
    hands: [
      [0.13, 1.18, 0.33],
      [-0.12, 1.2, 0.34],
    ],
  };
  statuette(kit, scholar(0x7a2430, 0x2a1a24, { hair: 0x6a3420 }), pointing, [4.1, 0.06, -21.4], 2.6);
  statuette(kit, scholar(0x23563f, 0x1c3a2c, { hair: 0x2a2020, skin: 0x8a5a3c }), noting, [5.1, 0.06, -20.7], -2);
  kit.at(5.1, 0.06, -20.7, -2, () => kit.slab('trim', 0xf3e6c4, [0, 1.24, 0.42], [0.42, 0.3, 0.02], [-0.7, 0, 0]));
  kit.shape(DRUM, 'solid', WOOD, [3.1, 0.06, -21.2], [0.42, 0.72, 0.42]);
  bookPile(kit, makeRng(140), [3.02, 0.78, -21.2], 5);
  kit.rod('trim', 0xf4ead0, [3.36, 0.78, -21.1], [3.36, 1.02, -21.1], 0.035);
  kit.shape(BULB, 'glow', lit(0xffb84e, 3), [3.36, 1.1, -21.1], [0.04, 0.09, 0.04]);
  kit.shape(CONE, 'trim', BRASS, [3.36, 0.78, -21.1], [0.1, 0.05, 0.1]);
}
