import { CONE } from '../front-shapes';
import { neighbour } from '../neighbour';
import { type StillLook, type StillPose, seated } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';

const LOOKS: readonly StillLook[] = [
  {
    skin: 0xf3c9a5,
    hair: 0xf6d987,
    hairstyle: 'long',
    cut: 'dress',
    coat: 0xff5fa8,
    legs: 0xf3c9a5,
    shoes: 0xffffff,
    shirt: 0xffffff,
  },
  {
    skin: 0x8a5a3a,
    hair: 0x2a1a14,
    hairstyle: 'curls',
    cut: 'jacket',
    coat: 0xfff4e6,
    legs: 0x8fd6ff,
    shoes: 0xff8fc0,
    shirt: 0xff9fcb,
  },
  {
    skin: 0xd9a074,
    hair: 0x5a3320,
    hairstyle: 'tail',
    cut: 'dress',
    coat: 0x9fe0d6,
    legs: 0xd9a074,
    shoes: 0xff5fa8,
    shirt: 0xffffff,
  },
  {
    skin: 0xf6d3b6,
    hair: 0xe0653a,
    hairstyle: 'bob',
    cut: 'dress',
    coat: 0xffd36e,
    legs: 0xf6d3b6,
    shoes: 0xffffff,
    shirt: 0xffffff,
    hat: { kind: 'brim', colour: 0xfff4e6 },
  },
  {
    skin: 0x6b432c,
    hair: 0x1d1519,
    hairstyle: 'bob',
    cut: 'dress',
    coat: 0xc9a8ff,
    legs: 0x6b432c,
    shoes: 0xffd36e,
    shirt: 0xffffff,
  },
];

const ON_THE_GROUND = 0.1;

/** Sits on a seat of the height given above the point. */
export function sitter(
  kit: StreetKit,
  which: number,
  at: Point,
  turn: number,
  seat: number,
  pose?: Partial<StillPose>
) {
  const look = LOOKS[which % LOOKS.length];
  kit.at(...at, turn, () => {
    if (!kit.fine) {
      kit.shape(CONE, 'solid', look.coat, [0, seat, 0], [0.24, 0.72, 0.2]);
      kit.ball('solid', look.hair, [0, seat + 0.78, -0.04], [0.16, 0.18, 0.15]);
      kit.ball('solid', look.skin, [0, seat + 0.74, 0.04], [0.12, 0.14, 0.11]);
      return;
    }
    for (const part of neighbour(look, seated(seat, pose), seat < ON_THE_GROUND ? 'near' : 'far')) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      part.dispose();
    }
  });
}
