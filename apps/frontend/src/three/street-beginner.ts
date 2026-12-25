import { bearing, type Vec } from './figure-maths';
import { mix, Sculpt, smooth } from './figure-sculpt';
import { Mannequin } from './street-mannequin';
import { spell, wrapped } from './street-pose';
import type { Piece, Prop, Puppets } from './street-puppets';
import { SKATE, SOLE, skates, strap } from './street-skates';
import { castAs, type Stance, strike } from './street-stance';

const TURN = Math.PI * 2;
const LESSON = 15;
export const HUG = 0.37;

const CUSHION: Prop = {
  name: 'cushion',
  model: (grain) => {
    const near = grain === 'near';
    const [rows, columns] = near ? [9, 16] : [5, 8];
    const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
      const lat = (r / (rows - 1) - 0.5) * Math.PI;
      const lon = (c / columns) * TURN;
      const square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
      const flat = Math.cos(lat) ** 0.6;
      const [x, y] = [square(Math.sin(lon)) * flat, square(Math.cos(lon)) * flat];
      const corner = 1 + 0.12 * Math.abs(x * y);
      return { x: x * 0.23 * corner, y: -0.13 + y * 0.19 * corner, z: -0.2 + Math.sin(lat) * 0.085, tone: 1 };
    });
    sculpt.ball(0, -0.13, -0.285, 0.022, 0.022, 0.012, 7, 4, 0.5);
    return sculpt
      .tube(
        [
          { at: [0, -0.025, 0], rx: 0.158, ry: 0.122, tone: 0.55 },
          { at: [0, -0.025, 0], rx: 0.166, ry: 0.13, tone: 0.55 },
          { at: [0, 0.025, 0], rx: 0.166, ry: 0.13, tone: 0.55 },
          { at: [0, 0.025, 0], rx: 0.158, ry: 0.122, tone: 0.55 },
        ],
        near ? 16 : 8
      )
      .finish();
  },
};

export class Beginner {
  private readonly figure: Mannequin;
  private readonly boots: readonly Piece[];
  private readonly cushion: Piece;

  constructor(
    puppets: Puppets,
    private readonly x: number,
    private readonly z: number,
    private readonly yaw: number,
    private readonly ground: number
  ) {
    this.figure = new Mannequin(
      puppets,
      castAs('man', {
        cut: 'tee',
        coat: 0x7fd8ff,
        trim: 0xff5fa8,
        shirt: 0xffffff,
        legs: 0xb48cff,
        shoes: 0xffffff,
        gloves: 0x5a3fb0,
        skin: 0xf0c4a4,
        hair: 0x7a4a24,
        hairstyle: 'crop',
        beard: true,
        hat: { kind: 'helmet', colour: 0xffd23f },
        physique: { girth: 1.12, shoulders: 1, hips: 1, legs: 0.98, head: 1.05 },
      })
    );
    this.boots = skates(puppets, 0xffffff);
    this.cushion = puppets.piece(CUSHION, 0xff6fb0);
  }

  tick(t: number) {
    const { figure, x, z, yaw, ground } = this;
    figure.stand(x, ground, z, yaw);
    const u = wrapped(t, LESSON);
    const stance = lesson(u, t, HUG / figure.outfit.scale);
    strike(figure, stance);
    strap(figure, this.boots, stance.feet);
    figure.darken(0, 0.1, 0.4, 0.5);
    const { rig } = figure;
    const [pitch, turn, roll] = stance.seat;
    figure.puppets.fix(this.cushion, rig.onChest(0, 1.06, 0), bearing(pitch, turn, roll));
  }
}

function lesson(u: number, t: number, pole: number) {
  const slide = smooth(3, 4.6, u) * (1 - smooth(8.4, 10.2, u));
  const wave = spell(u, 11, 11.5, 13.2, 13.7);
  const slip = spell(u, 13.1, 13.35, 13.7, 14.6);
  const scramble = spell(u, 5.4, 6, 9.4, 10.1) + 0.8 * slip;
  const nerves = (1 - slide) * (1 - 0.6 * wave);
  const shiver = nerves * (0.5 + 0.5 * Math.sin(u * 2.1)) * Math.sin(t * 17);
  const run = Math.sin(t * 13);
  const split = 0.09 * Math.sin(t * 1.7) * (1 - slide);

  const foot = (side: number) => ({
    at: [
      side * mix(0.13, 0.2, slide),
      SOLE + scramble * 0.05 * Math.max(0, side * Math.cos(t * 13)),
      mix(-0.1, 0.52, slide) + side * (split + 0.22 * scramble * run) + 0.3 * slip,
    ] as Vec,
    toe: -0.32 * slide,
    out: mix(-0.25, 0.3, slide) + side * 0.02 * shiver,
    pole: [side * mix(-0.25 + 0.1 * shiver, 0.5, slide), 0.2, 1] as Vec,
  });

  const low = 0.5 * slide + 0.14 * slip;
  const grip = 1.3 - 0.36 * slide;
  const greet = [0.5, 1.74, 0.02 + 0.14 * Math.sin(t * 9)] as const;
  const held = [-0.05, grip, pole + 0.05] as const;
  return {
    hips: [0.02 * shiver, SKATE - 0.07 - low, -0.14 * (1 - wave) - 0.16 * slide] as Vec,
    pelvis: [mix(0.3, -0.12, slide), 0, 0.04 * shiver] as const,
    chest: [mix(0.42, 0.28, slide) - 0.36 * wave, 0.24 * wave, 0.03 * shiver] as const,
    seat: [mix(0.36, 0, slide) - 0.2 * wave, 0, 0.04 * shiver] as const,
    head: [
      mix(0.02, -0.34, slide) - 0.1 * wave,
      0.34 * Math.sin(u * 1.3) * (1 - wave) + 0.95 * wave,
      0.05 * shiver,
    ] as const,
    feet: [foot(1), foot(-1)],
    hands: [
      {
        at: [mix(held[0], greet[0], wave), mix(held[1], greet[1], wave), mix(held[2], greet[2], wave)] as Vec,
        still: true,
        curl: mix(1.3, 0.1, wave),
        pole: [1, mix(-0.25, -0.5, wave), 0.2] as Vec,
      },
      { at: [0.05, grip + 0.09, pole + 0.05] as Vec, still: true, curl: 1.3, pole: [-1, 0.1, 0.2] as Vec },
    ],
  } satisfies Stance & { seat: readonly [number, number, number] };
}
