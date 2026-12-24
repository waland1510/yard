import { CONE } from '../front-shapes';
import type { Point, StreetKit } from '../street-kit';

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

/** Seen from afar: about 1.7 m tall, on its feet at the point given or sitting on it. */
export function doll(kit: StreetKit, [x, y, z]: Point, look: Doll) {
  const { dress, hair, skin, arms = [0.5, 0.5], seated = false, turn = 0 } = look;
  kit.at(x, y, z, turn, () => {
    const hip = seated ? 0.12 : 0.86;
    if (seated)
      for (const side of [-1, 1]) kit.rod('solid', skin, [side * 0.09, hip, 0.05], [side * 0.1, hip, 0.55], 0.065);
    else for (const side of [-1, 1]) kit.rod('solid', skin, [side * 0.08, 0, 0], [side * 0.09, hip, 0], 0.055);
    if (!seated) kit.shape(CONE, 'solid', dress, [0, 0.62, 0], [0.34, 0.62, 0.34]);
    kit.shape(CONE, 'solid', dress, [0, hip + 0.52, 0], [0.19, -0.6, 0.14]);
    kit.ball('solid', skin, [0, hip + 0.72, 0], [0.12, 0.14, 0.125]);
    kit.ball('solid', hair, [0, hip + 0.77, -0.045], [0.155, 0.15, 0.15]);
    kit.ball('solid', hair, [0, hip + 0.57, -0.12], [0.14, 0.23, 0.08]);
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
    });
  });
}
