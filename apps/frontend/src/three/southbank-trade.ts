import { DISC, within } from './front-shapes';
import { pickFrom } from './rng';
import { aBoard, bevelled } from './street-furniture';
import { type Point, type StreetKit, shade } from './street-kit';
import { table } from './street-props';
import type { Goods } from './street-shops';

const WHOLE: Point = [1, 1, 1];
const TIMBER = 0x8a6843;
const SPINES = [0x7d2b22, 0x24465a, 0x355b42, 0xb48a3e, 0x3b2f4c, 0xd8cbb0, 0x8f4d2e, 0x9b3a4a, 0x4f7f86, 0xd9713c];
const CHAIRS = [0xc3533f, 0x2f7780, 0xd2a13f, 0x5d7f63];
const REACH = 32;

export function bookTable(kit: StreetKit): void {
  const rng = kit.extra;
  const [wide, deep, high] = [2.1, 0.86, 0.74];
  kit.shape(bevelled(wide, 0.04, deep, 0.008), 'solid', 0x9a7a52, [0, high, 0], WHOLE);
  for (const x of [-0.78, 0.78])
    for (const z of [-0.3, 0.3]) kit.rod('solid', 0x6e5538, [x - 0.12, 0, z], [x + 0.12, high, z], 0.022);
  for (const z of [-0.26, 0.02, 0.29]) {
    let x = -wide / 2 + 0.05;
    while (x < wide / 2 - 0.09) {
      const [thick, tall] = [0.022 + rng() * 0.034, 0.15 + rng() * 0.06];
      if (rng() < 0.06) {
        for (let k = 0; k < 4; k++)
          kit.slab(
            'solid',
            pickFrom(rng, SPINES),
            [x + 0.1, high + 0.04 + k * 0.034, z],
            [0.2, 0.03, 0.15],
            [0, rng() - 0.5, 0]
          );
        x += 0.24;
        continue;
      }
      kit.box('solid', shade(pickFrom(rng, SPINES)), [x + thick / 2, high + 0.02, z], [thick - 0.004, tall, 0.2]);
      kit.sheet('trim', 0xe8dfc8, [x + 0.004, high + 0.021 + tall, z + 0.092], [thick - 0.012, 0, 0], [0, 0, -0.184]);
      x += thick;
    }
  }
  for (const x of [-0.55, 0.5]) kit.box('solid', TIMBER, [x, 0, 0.05], [0.62, 0.3, 0.5]);
  kit.sheet('trim', 0xe9c04a, [wide / 2 - 0.5, high - 0.24, deep / 2 + 0.012], [0.42, 0, 0], [0, 0.22, 0]);
}

function recordCrates(kit: StreetKit) {
  const rng = kit.extra;
  kit.box('solid', 0x4d4038, [0, 0, 0], [1.3, 0.42, 0.44]);
  for (const x of [-0.33, 0.33]) {
    kit.box('solid', TIMBER, [x, 0.42, 0.19], [0.56, 0.22, 0.03]);
    for (const side of [-1, 1]) kit.box('solid', TIMBER, [x + side * 0.28, 0.42, 0], [0.025, 0.24, 0.4]);
    for (let k = 0; k < 9; k++)
      kit.slab(
        'solid',
        pickFrom(rng, SPINES),
        [x, 0.62 + rng() * 0.02, 0.14 - k * 0.037],
        [0.5, 0.36, 0.012],
        [-0.12 - rng() * 0.1, 0, 0]
      );
  }
  kit.shape(DISC, 'solid', 0xd2a13f, [-0.33, 0.66, 0.165], [0.13, 0.13, 1], [-0.16, 0, 0]);
}

/** `x` must be the middle of a bay between piers, clear of the shop's door. */
export function trade(kit: StreetKit, goods: Goods, x: number): void {
  kit.at(x, 0, 0.92, 0, () => {
    const set = (own: StreetKit) => {
      if (goods === 'books') bookTable(own);
      else if (goods === 'records') recordCrates(own);
      else for (const dx of [-0.95, 0.95]) table(own, dx, 0, 0xf1ece0, pickFrom(own.extra, CHAIRS));
      aBoard(own, x > 0 ? -1.75 : 1.75, 1.03);
    };
    if (within(kit, REACH)) set(kit);
    else if (kit.fine) kit.stall(set, { plain: true });
  });
}
