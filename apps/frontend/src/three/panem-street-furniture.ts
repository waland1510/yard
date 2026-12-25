import { CONE, DISC, DRUM, RING, TRIANGLE, within } from './front-shapes';
import type { UvRect } from './mesh-batch';
import {
  BRONZE,
  CREAM,
  down,
  eagle,
  finial,
  GOLD,
  GRANITE,
  METAL,
  type PanemArt,
  whiteRoses,
} from './panem-houses-parts';
import { peacekeeper } from './panem-regalia';
import { lit, type StreetKit, tinted } from './street-kit';
import { bench } from './street-props';

type Rng = () => number;
interface Place {
  kit: StreetKit;
  art: PanemArt;
  rng: Rng;
}

/** Everything here stands at the kerb, and z points at the road. */
const EMBER = 0xb3261f;
/** Further off than this, a sentry in his box is a white figure and no more. */
const SENTRY_SEEN = 30;

export function screenStand({ kit }: Place, picture: UvRect) {
  const [w, h, foot] = [2.3, 1.3, 1.65];
  kit.box('trim', GRANITE, [0, 0, 0], [1.5, 0.22, 0.6]);
  kit.box('trim', CREAM, [0, 0.22, 0], [1.2, 0.12, 0.46]);
  for (const side of [-1, 1]) {
    kit.box(METAL, BRONZE, [side * 0.42, 0.34, 0], [0.12, foot - 0.2, 0.12]);
    if (kit.fine) kit.box(METAL, GOLD, [side * 0.42, 0.8, 0.065], [0.04, 0.6, 0.02]);
  }
  kit.box(METAL, 0x15171b, [0, foot, 0], [w + 0.16, h + 0.16, 0.18]);
  for (const face of [0, Math.PI])
    kit.at(0, 0, 0, face, () => {
      kit.pane(picture, 0, foot + 0.08, 0.095, w, h);
      if (kit.fine)
        for (const y of [foot - 0.02, foot + h + 0.14]) kit.box(METAL, GOLD, [0, y, 0.08], [w + 0.24, 0.06, 0.06]);
    });
  kit.box(METAL, GOLD, [0, foot + h + 0.16, 0], [1, 0.12, 0.2]);
  eagle(kit, [0, foot + h + 0.3, 0], kit.fine ? 0.62 : 0.5);
}

/** Odds on everybody, and a brass bell for whoever loses. */
export function bettingKiosk({ kit, art }: Place) {
  const sides = 8;
  const r = 0.92;
  const wide = 2 * r * Math.tan(Math.PI / sides);
  for (let i = 0; i < sides; i++)
    kit.at(0, 0, 0, (i / sides) * Math.PI * 2, () => {
      kit.sheet('trim', i % 2 ? EMBER : GRANITE, [-wide / 2, 0, r], [wide, 0, 0], [0, 1.02, 0]);
      const open = i % 2 === 0;
      kit.pane(open ? art.screens[1] : art.obsidian, 0, 1.12, r - 0.02, wide * 0.92, 1);
      if (kit.fine) kit.box(METAL, GOLD, [wide / 2, 0, r], [0.07, 2.2, 0.07]);
      kit.sheet('trim', CREAM, [-wide / 2 - 0.08, 1.02, r + 0.14], [wide + 0.16, 0, 0], [0, 0, -0.2]);
      kit.sheet('trim', CREAM, [-wide / 2 - 0.08, 0.95, r + 0.14], [wide + 0.16, 0, 0], [0, 0.07, 0]);
    });
  kit.shape(DRUM, 'trim', GRANITE, [0, 2.12, 0], [1.16, 0.34, 1.16]);
  for (const y of [2.1, 2.42]) kit.shape(DRUM, METAL, GOLD, [0, y, 0], [1.2, 0.06, 1.2]);
  kit.shape(DISC, 'trim', GRANITE, [0, 2.12, 0], [1.16, 1.16, 1], [Math.PI / 2, 0, 0]);
  kit.shape(CONE, METAL, GOLD, [0, 2.46, 0], [1.2, 0.75, 1.2]);
  finial({ kit }, [0, 3.12, 0], 0.5);
  const count = kit.fine ? 12 : 0;
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * Math.PI * 2;
    kit.shape(
      DISC,
      i % 2 ? 'beat' : 'offbeat',
      lit(0xffd98a, 2.2),
      [Math.sin(turn) * 1.18, 2.28, Math.cos(turn) * 1.18],
      [0.06, 0.06, 1],
      [0, turn, 0]
    );
  }
}

export function roseUrn(place: Place, size = 1) {
  const { kit, art, rng } = place;
  kit.box('trim', GRANITE, [0, 0, 0], [0.72 * size, 0.16, 0.72 * size]);
  kit.box('trim', CREAM, [0, 0.16, 0], [0.56 * size, 0.3 * size, 0.56 * size]);
  kit.shape(CONE, 'trim', CREAM, [0, 1.12 * size, 0], [0.5 * size, -0.72 * size, 0.5 * size]);
  kit.shape(DRUM, 'trim', CREAM, [0, 1.06 * size, 0], [0.54 * size, 0.1 * size, 0.54 * size]);
  kit.shape(DRUM, METAL, GOLD, [0, 0.98 * size, 0], [0.5 * size, 0.05 * size, 0.5 * size]);
  whiteRoses({ kit, art, rng }, [0, 1.34 * size, 0], [0.6 * size, 0.38 * size, 0.6 * size], 11, 0.5 * size);
}

const SEAT = 0xd9cdb6;

/** London's bench in pale wood. A phone gets a plank on two blocks, in a layer it draws anyway. */
export function paleBench(kit: StreetKit) {
  if (kit.fine) return bench(kit, 0, 0, SEAT);
  kit.box('trim', SEAT, [0, 0.4, 0.04], [1.7, 0.07, 0.46]);
  kit.box('trim', SEAT, [0, 0.62, -0.23], [1.7, 0.34, 0.05]);
  for (const side of [-1, 1]) kit.box('trim', GRANITE, [side * 0.76, 0, 0], [0.08, 0.4, 0.44]);
}

/** Two urns and a seat between them, for admiring one's shoes. */
export function roseSeat(place: Place) {
  const { kit } = place;
  for (const side of [-1, 1]) kit.at(side * 1.35, 0, 0, 0, () => roseUrn(place, 0.8));
  paleBench(kit);
}

/** Striped, narrow, and facing whichever way the show is on. */
export function sentryBox({ kit, art, rng }: Place, guarded = true) {
  const [w, d, h] = [1.15, 0.95, 2.35];
  const looksAway = rng() < 0.5;
  kit.at(0, 0, -0.1, looksAway ? Math.PI : 0, () => {
    kit.box('trim', GRANITE, [0, 0, 0], [w + 0.2, 0.12, d + 0.2]);
    const stripes = 6;
    for (const [yaw, wide, out] of [
      [Math.PI / 2, d, w / 2],
      [-Math.PI / 2, d, w / 2],
      [Math.PI, w, d / 2],
    ])
      kit.at(0, 0, 0, yaw, () => {
        for (let i = 0; i < stripes; i++)
          kit.sheet(
            'trim',
            i % 2 ? CREAM : EMBER,
            [-wide / 2, 0.12 + (i * (h - 0.12)) / stripes, out],
            [wide, 0, 0],
            [0, (h - 0.12) / stripes, 0]
          );
      });
    for (const side of [-1, 1]) {
      kit.box(METAL, GOLD, [side * (w / 2 - 0.04), 0.12, d / 2], [0.1, h - 0.12, 0.06]);
      kit.sheet(
        'trim',
        tinted(CREAM, 0.42),
        side < 0 ? [-w / 2 + 0.05, 0.12, d / 2] : [w / 2 - 0.05, 0.12, -d / 2],
        [0, 0, side < 0 ? -d : d],
        [0, h - 0.12, 0]
      );
    }
    kit.sheet('trim', tinted(CREAM, 0.34), [-w / 2, 0.12, 0.04 - d / 2], [w, 0, 0], [0, h - 0.12, 0]);
    kit.box('trim', GRANITE, [0, h, 0], [w + 0.24, 0.14, d + 0.24]);
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
      kit.at(0, 0, 0, yaw, () => {
        const [half, reach] = yaw % Math.PI === 0 ? [w / 2 + 0.1, d / 2 + 0.1] : [d / 2 + 0.1, w / 2 + 0.1];
        kit.shape(
          TRIANGLE,
          METAL,
          GOLD,
          [0, h + 0.14, reach],
          [half * 2, Math.hypot(0.6, reach), 1],
          [-Math.atan2(reach, 0.6), 0, 0]
        );
      });
    finial({ kit }, [0, h + 0.66, 0], 0.44);
    if (guarded && kit.fine) peacekeeper(kit, [0, 0.12, 0.05], 0, {}, within(kit, SENTRY_SEEN) ? 'near' : 'far');
    kit.at(0, 0, 0, Math.PI, () => {
      const size = 0.66;
      kit.sheet('trim', 0x2a2c33, [-0.42, 0.86, d / 2 + 0.012], [0.84, 0, 0], [0, 0.84, 0]);
      kit.sheet('cutout', 0xffffff, [-size / 2, 0.95, d / 2 + 0.02], [size, 0, 0], [0, size, 0], 0xffffff, art.bird);
    });
  });
}

/** Four horns on a post. The anthem plays at eight, and at nine to be sure. */
export function loudspeaker({ kit, art }: Place) {
  kit.box('trim', GRANITE, [0, 0, 0], [0.44, 0.3, 0.44]);
  kit.rod(METAL, BRONZE, [0, 0.3, 0], [0, 3.1, 0], 0.07);
  for (const [i, y] of [2.86, 2.5].entries())
    for (const side of [-1, 1])
      kit.at(0, y, 0, side * 0.75 + (i ? Math.PI : 0), () => {
        const horn = [0.3, -0.62, 0.3] as const;
        kit.shape(CONE, METAL, GOLD, [0, 0, 0.72], horn, [Math.PI / 2, 0, 0]);
        kit.shape(CONE, METAL, down(GOLD, 0.42), [0, 0, 0.1], [0.29, 0.62, 0.29], [-Math.PI / 2, Math.PI, 0]);
        if (kit.fine) kit.shape(RING, METAL, GOLD, [0, 0, 0.72], [0.3, 0.3, 0.3]);
      });
  finial({ kit }, [0, 3.08, 0], 0.4);
  kit.box(METAL, GOLD, [0, 1.12, 0.05], [0.66, 0.92, 0.05]);
  kit.pane(art.posters[1], 0, 1.16, 0.08, 0.58, 0.84);
}

/** From a district, for the banquet. Somebody has chalked something on the side. */
export function delivery({ kit, art, rng }: Place) {
  const wood = 0xffffff;
  const crate = (cell: UvRect, x: number, y: number, z: number, size: number, turn: number, chalked = false) =>
    kit.at(x, y, z, turn, () => {
      const half = size / 2;
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
        kit.at(0, 0, 0, yaw, () => kit.pane(cell, 0, 0, half, size, size * 0.78, wood));
      kit.sheet('trim', 0x9a7446, [-half, size * 0.78, half], [size, 0, 0], [0, 0, -size]);
      if (chalked)
        kit.sheet(
          'cutout',
          0xffffff,
          [-half * 0.62, size * 0.08, half + 0.012],
          [size * 0.62, 0, 0],
          [0, size * 0.62, 0],
          0xffffff,
          art.bird
        );
    });
  const first = Math.floor(rng() * art.crates.length);
  const pick = (i: number) => art.crates[(first + i) % art.crates.length];
  crate(pick(0), -0.5, 0, 0, 0.92, 0.12);
  crate(pick(1), 0.52, 0, -0.04, 0.8, -0.2, true);
  crate(pick(2), -0.3, 0.72, 0, 0.66, -0.3);
  if (!kit.fine) return;
  for (let i = 0; i < 7; i++)
    kit.bud('trim', 0xb8322a, [0.36 + (i % 3) * 0.15, 0.68, -0.16 + Math.floor(i / 3) * 0.14], 0.075, i);
}
