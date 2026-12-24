import { DISC, DRUM, FINE_RING } from '../front-shapes';
import type { Point, StreetKit } from '../street-kit';

const BRASS = 0xe0ae56;
const LEATHER = 0x5a1f28;

/** A brass telescope on its own small pillar, aimed along z and up. */
export function telescope(kit: StreetKit) {
  const at = (share: number): Point => [0, 1.02 + share * 0.72, -0.95 + share * 2.05];
  kit.shape(DRUM, 'trim', BRASS, [0, 0, 0], [0.26, 0.07, 0.26]);
  kit.rod('trim', 0x3a2a24, [0, 0.05, 0], [0, 1.1, 0], 0.075);
  for (const y of [0.3, 0.92]) kit.shape(DRUM, 'trim', BRASS, [0, y, 0], [0.105, 0.05, 0.105]);
  for (const side of [-1, 1])
    kit.shape(FINE_RING, 'trim', BRASS, [side * 0.17, 1.36, 0.02], [0.2, 0.2, 0.24], [0, Math.PI / 2, 0]);
  kit.rod('trim', BRASS, [-0.2, 1.36, 0.02], [0.2, 1.36, 0.02], 0.04);
  for (const [from, to, radius, colour] of [
    [-0.04, 0.08, 0.075, BRASS],
    [0.06, 0.28, 0.06, BRASS],
    [0.26, 0.55, 0.105, LEATHER],
    [0.52, 0.58, 0.125, BRASS],
    [0.56, 0.94, 0.15, LEATHER],
    [0.92, 1, 0.18, BRASS],
  ])
    kit.rod('trim', colour, at(from), at(to), radius);
  kit.shape(DISC, 'trim', 0x9fc4d8, at(0.995), [0.16, 0.16, 1], [-0.34, 0, 0]);
}
