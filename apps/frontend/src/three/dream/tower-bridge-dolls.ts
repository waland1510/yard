import type { Cut } from '../figure-bodies';
import { CONE } from '../front-shapes';
import { stillFigure } from '../still-figure';
import type { Point, StreetKit } from '../street-kit';
import type { Hairstyle } from '../street-mannequin';

interface Doll {
  dress: number;
  hair: number;
  skin: number;
  /** Radians each arm is lifted from hanging down. */
  arms?: readonly [number, number];
  seated?: boolean;
  turn?: number;
}

const SKINS = [0xf6cfae, 0x8a5636, 0xd9a074, 0x5f3a26, 0xfbdcc2];
const HAIR = [0xf7d774, 0x3a2218, 0xe0653a, 0x1d1519, 0xff8fc4];
const DRESSES = [0xff5fa8, 0xffffff, 0x7fdccf, 0xffd257, 0xb79bef];

export const anyDoll = (i: number): Doll => ({
  dress: DRESSES[i % 5],
  hair: HAIR[(i * 3 + 1) % 5],
  skin: SKINS[(i * 2) % 5],
});

const CUTS: readonly Cut[] = ['dress', 'gown', 'jacket', 'dress', 'gown'];
const HAIRSTYLES: readonly Hairstyle[] = ['long', 'tail', 'bob', 'bun', 'curls'];
const SEAT = 0.42;

export function doll(kit: StreetKit, at: Point, look: Doll) {
  if (kit.fine) guest(kit, at, look);
  else plainDoll(kit, at, look);
}

function guest(kit: StreetKit, [x, y, z]: Point, look: Doll) {
  const { dress, hair, skin, arms = [0.5, 0.5], seated = false, turn = 0 } = look;
  const which = DRESSES.indexOf(dress);
  const hips = seated ? SEAT + 0.13 : 0.93;
  const hand = (side: 1 | -1, lift: number): Point => [
    side * (0.19 + Math.sin(lift + 0.2) * 0.47),
    hips + 0.47 - Math.cos(lift + 0.2) * 0.47,
    seated ? 0.24 : 0.12,
  ];
  const foot = (side: 1 | -1): Point => (seated ? [side * 0.1, SEAT + 0.1, 0.72] : [side * 0.1, 0.09, side * 0.05]);
  const { body, head } = stillFigure(
    {
      skin,
      hair,
      hairstyle: HAIRSTYLES[HAIR.indexOf(hair) % 5],
      cut: CUTS[which],
      coat: dress,
      legs: CUTS[which] === 'jacket' ? 0xf7f1e6 : skin,
      shoes: 0xf0388c,
      shirt: 0xffffff,
    },
    { hips, lean: seated ? -0.1 : 0, feet: [foot(1), foot(-1)], hands: [hand(1, arms[1]), hand(-1, arms[0])] },
    'far'
  );
  kit.at(x, seated ? y - SEAT : y, z, turn, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
      part.dispose();
    }
  });
}

function plainDoll(kit: StreetKit, [x, y, z]: Point, look: Doll) {
  const { dress, hair, skin, arms = [0.5, 0.5], seated = false, turn = 0 } = look;
  kit.at(x, y, z, turn, () => {
    const hip = seated ? 0.12 : 0.86;
    if (seated)
      for (const side of [-1, 1]) {
        kit.rod('solid', skin, [side * 0.09, hip, 0.05], [side * 0.1, hip, 0.55], 0.065);
        kit.box('solid', 0xf0388c, [side * 0.1, hip - 0.09, 0.56], [0.13, 0.22, 0.11]);
      }
    else
      for (const side of [-1, 1]) {
        kit.rod('solid', skin, [side * 0.08, 0.04, 0], [side * 0.09, hip, 0], 0.055);
        kit.box('solid', 0xf0388c, [side * 0.08, 0, 0.04], [0.12, 0.1, 0.24]);
      }
    if (!seated) kit.shape(CONE, 'solid', dress, [0, 0.62, 0], [0.34, 0.62, 0.34]);
    kit.shape(CONE, 'solid', dress, [0, hip + 0.52, 0], [0.19, -0.6, 0.14]);
    kit.ball('solid', skin, [0, hip + 0.72, 0], [0.12, 0.14, 0.125]);
    kit.ball('solid', hair, [0, hip + 0.77, -0.045], [0.155, 0.15, 0.15]);
    kit.bud('solid', hair, [0, hip + 0.6, -0.08], 0.15, 0.4);
    [-1, 1].forEach((side, i) => {
      const [shoulder, lift] = [hip + 0.48, arms[i]];
      const elbow: Point = [side * (0.18 + Math.sin(lift) * 0.27), shoulder - Math.cos(lift) * 0.27, 0.04];
      const hand: Point = [
        side * (0.18 + Math.sin(lift + 0.4) * 0.5),
        shoulder - Math.cos(lift + 0.4) * 0.5,
        seated ? 0.25 : 0.08,
      ];
      kit.rod('solid', skin, [side * 0.16, shoulder, 0], elbow, 0.045);
      kit.rod('solid', skin, elbow, hand, 0.04);
      kit.box('solid', skin, [hand[0], hand[1] - 0.05, hand[2]], [0.08, 0.1, 0.08]);
    });
  });
}
