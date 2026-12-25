import { DISC, FINE_RING } from '../front-shapes';
import { HALL, TRACK, WALL } from '../stagecraft/kings-cross-engine';
import { lit, type StreetKit, tinted } from '../street-kit';
import { CRIMSON, GILT, MARBLE, SOOT, STEEL } from './pieces';

export const LIVERY = { paint: 0xc6ccd3, trim: CRIMSON, dark: 0x25282e, lamp: 0xfff0d0 };

const DECK = { from: WALL - 0.9, to: WALL + 7.6 };
const PAVED = 0.055;

/** Crimson valances, a gilt wreath on the smokebox and two pennants on the buffer beam. */
export function capitolDress(kit: StreetKit) {
  kit.shape(FINE_RING, 'trim', GILT, [0, 2.35, -0.28], [0.5, 0.5, 0.6]);
  kit.box('trim', GILT, [0, 2.05, -0.27], [0.07, 0.5, 0.04]);
  kit.ball('glow', lit(0xff9a3a, 2.2), [0, 2.62, -0.25], [0.08, 0.11, 0.05]);
  for (const side of [-1, 1]) {
    kit.box('trim', CRIMSON, [side * 1.16, 1.14, -3.6], [0.03, 0.3, 6.6]);
    kit.box('trim', GILT, [side * 1.17, 1.38, -3.6], [0.03, 0.04, 6.6]);
    kit.post('trim', GILT, [side * 1.18, 1.47, 0.02], 0.02, 0.95);
    kit.slab('trim', CRIMSON, [side * 1.18, 2.2, -0.24], [0.02, 0.36, 0.5]);
  }
}

/** The dark way through the left hall, and the short viaduct the engine stops on. */
export function trainWay(kit: StreetKit) {
  const { x, spring } = HALL;
  const z = kit.fine ? WALL - 0.66 : WALL + 0.14;
  const [half, straight] = [2.1, 3.9];
  for (const [grow, colour, out] of [
    [0.34, MARBLE, 0],
    [0.14, GILT, 0.015],
    [0, 0x08090c, 0.03],
  ] as const) {
    kit.sheet(
      'solid',
      colour,
      [x - half - grow, spring, z + out],
      [(half + grow) * 2, 0, 0],
      [0, straight, 0],
      tinted(colour, 0.8)
    );
    kit.shape(DISC, 'solid', tinted(colour, 0.8), [x, spring + straight, z + out], [half + grow, half + grow, 1]);
  }

  const [middle, long] = [(DECK.from + DECK.to) / 2, DECK.to - DECK.from];
  kit.slab('solid', STEEL, [x, TRACK - 0.22, middle], [3.5, 0.16, long]);
  for (const side of [-1, 1]) {
    kit.slab('solid', CRIMSON, [x + side * 1.76, TRACK - 0.2, middle], [0.05, 0.3, long]);
    kit.slab('solid', MARBLE, [x + side * 1.13, TRACK - 0.07, middle], [0.12, 0.12, long]);
    kit.post('solid', MARBLE, [x + side * 1.3, PAVED, WALL + 5.7], 0.2, TRACK - 0.3 - PAVED);
    kit.box('solid', MARBLE, [x + side * 1.3, PAVED, WALL + 5.7], [0.62, 0.3, 0.62]);
    kit.slab('solid', GILT, [x + side * 1.3, TRACK - 0.36, WALL + 5.7], [0.6, 0.12, 0.6]);
  }
  for (let at = DECK.to - 0.5; at > WALL; at -= 0.8) kit.slab('solid', SOOT, [x, TRACK - 0.12, at], [2.9, 0.08, 0.3]);
  kit.box('solid', CRIMSON, [x, TRACK - 0.14, DECK.to - 0.14], [2.7, 0.95, 0.16]);
  kit.box('solid', GILT, [x, TRACK + 0.81, DECK.to - 0.14], [2.8, 0.06, 0.2]);
}
