import { CONE, DISC, DRUM, RING, within } from './front-shapes';
import { BALL, LEAF, PEA } from './goods-shapes';
import type { Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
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
import { COLUMN } from './panem-houses-shapes';
import { peacekeeper } from './panem-regalia';
import { blooms, lathedUrn, plainUrn, ROSE } from './panem-roses';
import { SENTRY_BOX, sentryHouse } from './panem-sentry-box';
import { bevelled, turned } from './street-furniture';
import { lit, type Point, type StreetKit } from './street-kit';
import { bench } from './street-props';

type Rng = () => number;
interface Place {
  kit: StreetKit;
  art: PanemArt;
  rng: Rng;
}

/** Everything here stands at the kerb, and z points at the road. */
const EMBER = 0xb3261f;
const WHOLE: Point = [1, 1, 1];
/** Further off than this, a sentry in his box is a white figure and no more. */
const SENTRY_SEEN = 30;

function plainLegs(kit: StreetKit, top: number) {
  kit.slab('trim', GRANITE, [0, 0.11, 0], [1.5, 0.22, 0.6]);
  kit.slab('trim', CREAM, [0, 0.28, 0], [1.2, 0.12, 0.46]);
  for (const side of [-1, 1]) kit.slab(METAL, BRONZE, [side * 0.42, (0.34 + top) / 2, 0], [0.12, top - 0.34, 0.12]);
}

function screenLegs(kit: StreetKit, top: number) {
  const block = (w: number, h: number, d: number, from: number, stone: number) =>
    kit.shape(bevelled(w, h, d, 0.016), 'trim', stone, [0, from + h / 2, 0], WHOLE);
  block(1.54, 0.09, 0.64, 0, GRANITE);
  block(1.44, 0.15, 0.54, 0.09, GRANITE);
  block(1.28, 0.05, 0.46, 0.24, CREAM);
  block(1.18, 0.06, 0.38, 0.29, CREAM);
  for (const yaw of [0, Math.PI])
    kit.at(0, 0, 0, yaw, () => {
      kit.shape(bevelled(1.2, 0.09, 0.012, 0.005), 'trim', down(GRANITE, 1.5), [0, 0.165, 0.271], WHOLE);
      for (const x of [-0.45, 0, 0.45])
        kit.shape(bevelled(0.06, 0.06, 0.012, 0.004), METAL, GOLD, [x, 0.165, 0.277], WHOLE, [0, 0, Math.PI / 4]);
    });
  for (const side of [-1, 1])
    kit.at(side * 0.42, 0, 0, 0, () => {
      kit.shape(bevelled(0.12, top - 0.35, 0.12, 0.014), METAL, BRONZE, [0, (0.35 + top) / 2, 0], WHOLE);
      for (const [y, w] of [
        [0.38, 0.19],
        [0.43, 0.155],
        [top - 0.09, 0.155],
        [top - 0.04, 0.19],
      ])
        kit.shape(bevelled(w, 0.05, w, 0.014), METAL, GOLD, [0, y, 0], WHOLE);
      for (let turn = 0; turn < 4; turn++)
        kit.at(0, 0, 0, (turn * Math.PI) / 2, () =>
          kit.shape(bevelled(0.045, top - 0.72, 0.012, 0.005), METAL, GOLD, [0, (0.4 + top) / 2, 0.061], WHOLE)
        );
    });
}

export function screenStand({ kit }: Place, picture: UvRect) {
  const [w, h, foot] = [2.3, 1.3, 1.65];
  onApproach(kit, (own, close) => (close ? screenLegs(own, foot) : plainLegs(own, foot)));
  kit.slab(METAL, 0x15171b, [0, foot + h / 2 + 0.08, 0], [w + 0.16, h + 0.16, 0.18]);
  for (const face of [0, Math.PI])
    kit.at(0, 0, 0, face, () => {
      kit.pane(picture, 0, foot + 0.08, 0.095, w, h);
      if (kit.fine)
        for (const y of [foot - 0.02, foot + h + 0.14]) kit.box(METAL, GOLD, [0, y, 0.08], [w + 0.24, 0.06, 0.06]);
    });
  kit.slab(METAL, GOLD, [0, foot + h + 0.22, 0], [1, 0.12, 0.2]);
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
  const flowers: Point = [0, 1.3 * size, 0];
  if (kit.fine) {
    kit.stall((near) => {
      if (near.seenFrom() > 0) return plainUrn(near, size);
      lathedUrn(near, size);
      blooms(near, flowers, 1.3 * size, ROSE, 'trim');
    });
  } else plainUrn(kit, size);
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
  const looksAway = rng() < 0.5;
  kit.at(0, 0, -0.1, looksAway ? Math.PI : 0, () => {
    sentryHouse(kit, 'trim', METAL);
    if (guarded && kit.fine) {
      const post: Point = [0, SENTRY_BOX.floor, 0.05];
      if (within(kit, SENTRY_SEEN)) peacekeeper(kit, post, 0);
      else onApproach(kit, (own, close) => peacekeeper(own, post, 0, {}, close ? 'near' : 'far'));
    }
    kit.at(0, 0, 0, Math.PI, () => {
      const [size, back] = [0.66, SENTRY_BOX.deep / 2];
      kit.sheet('trim', 0x2a2c33, [-0.42, 0.86, back + 0.012], [0.84, 0, 0], [0, 0.84, 0]);
      kit.sheet('cutout', 0xffffff, [-size / 2, 0.95, back + 0.02], [size, 0, 0], [0, size, 0], 0xffffff, art.bird);
    });
  });
}

function speakerFoot(kit: StreetKit) {
  const block = (wide: number, high: number, from: number, stone: number) =>
    kit.shape(bevelled(wide, high, wide, 0.014), 'trim', stone, [0, from + high / 2, 0], WHOLE);
  block(0.5, 0.09, 0, GRANITE);
  block(0.4, 0.19, 0.09, GRANITE);
  block(0.44, 0.045, 0.28, CREAM);
  kit.shape(COLUMN, METAL, BRONZE, [0, 0.32, 0], [0.08, 2.78, 0.08]);
  for (const [y, r, h] of [
    [0.325, 0.12, 0.05],
    [0.375, 0.1, 0.035],
    [1.06, 0.098, 0.04],
    [2.08, 0.098, 0.04],
  ])
    kit.shape(turned('speaker collar', SPEAKER_COLLAR, 24), METAL, GOLD, [0, y, 0], [r, h, r]);
}

const SPEAKER_COLLAR: Profile = [
  [0.7, 0],
  [0.96, 0.08],
  [1, 0.3],
  [1, 0.7],
  [0.96, 0.92],
  [0.7, 1],
];

/** Four horns on a post. The anthem plays at eight, and at nine to be sure. */
export function loudspeaker({ kit, art }: Place) {
  onApproach(kit, (own, close) => {
    if (close) return speakerFoot(own);
    own.slab('trim', GRANITE, [0, 0.15, 0], [0.44, 0.3, 0.44]);
    own.rod(METAL, BRONZE, [0, 0.3, 0], [0, 3.1, 0], 0.07);
  });
  for (const [i, y] of [2.86, 2.5].entries())
    for (const side of [-1, 1])
      kit.at(0, y, 0, side * 0.75 + (i ? Math.PI : 0), () => {
        const horn = [0.3, -0.62, 0.3] as const;
        kit.shape(CONE, METAL, GOLD, [0, 0, 0.72], horn, [Math.PI / 2, 0, 0]);
        kit.shape(CONE, METAL, down(GOLD, 0.42), [0, 0, 0.1], [0.29, 0.62, 0.29], [-Math.PI / 2, Math.PI, 0]);
        if (kit.fine) kit.shape(RING, METAL, GOLD, [0, 0, 0.72], [0.3, 0.3, 0.3]);
      });
  finial({ kit }, [0, 3.08, 0], 0.4);
  for (const [i, yaw] of [0, Math.PI].entries())
    kit.at(0, 0, 0, yaw, () => {
      kit.slab(METAL, GOLD, [0, 1.58, 0.1], [0.66, 0.92, 0.05]);
      kit.pane(art.posters[1 - i], 0, 1.16, 0.127, 0.58, 0.84);
    });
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
  onApproach(kit, (own, close) => {
    if (close) {
      for (const [x, y, z, size, turn] of [
        [-0.5, 0, 0, 0.92, 0.12],
        [0.52, 0, -0.04, 0.8, -0.2],
        [-0.3, 0.72, 0, 0.66, -0.3],
      ])
        own.at(x, y, z, turn, () => battens(own, size));
      own.at(0.52, 0.8 * 0.78, -0.04, -0.2, () => apples(own));
    } else if (own.fine)
      for (let i = 0; i < 7; i++)
        own.bud('trim', 0xb8322a, [0.36 + (i % 3) * 0.15, 0.68, -0.16 + Math.floor(i / 3) * 0.14], 0.075, i);
  });
}

function battens(kit: StreetKit, size: number) {
  const [wood, high] = [0x80603a, size * 0.78];
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      kit.shape(
        bevelled(0.07, 1, 0.07, 0.008),
        'solid',
        down(wood, 0.9 + kit.extra() * 0.2),
        [x * (size / 2 - 0.028), high / 2, z * (size / 2 - 0.028)],
        [1, high, 1]
      );
  const planks = 6;
  const each = (size - 0.02) / planks;
  for (let i = 0; i < planks; i++)
    kit.shape(
      bevelled(1, 0.022, 0.94, 0.006),
      'solid',
      down(0xa98050, 0.82 + kit.extra() * 0.3),
      [0, high + 0.012, (i - (planks - 1) / 2) * each],
      [size + 0.012, 1, each]
    );
  for (const x of [-0.36, 0.36])
    for (let i = 0; i < planks; i++)
      kit.shape(PEA, METAL, 0x4a4640, [x * size, high + 0.023, (i - (planks - 1) / 2) * each], [0.009, 0.004, 0.009]);
}

function apples(kit: StreetKit) {
  for (const [i, [x, y, z]] of [
    [-0.14, 0, -0.1],
    [0.01, 0, -0.13],
    [0.15, 0, -0.08],
    [-0.09, 0, 0.05],
    [0.07, 0, 0.03],
    [0.18, 0, 0.1],
    [-0.02, 0.105, -0.05],
  ].entries()) {
    const at: Point = [x, 0.092 + y, z];
    kit.shape(BALL, METAL, down([0xb3261f, 0xc4402a, 0x9c1f22][i % 3], 1), at, [0.071, 0.066, 0.071]);
    kit.shape(PEA, 'solid', 0x3a2415, [x, 0.092 + y + 0.063, z], [0.017, 0.004, 0.017]);
    kit.rod('solid', 0x4a3018, [x, 0.15 + y, z], [x + 0.012, 0.19 + y, z + 0.006], 0.004);
    if (i % 2) kit.shape(LEAF, 'solid', 0x5c7a35, [x + 0.01, 0.18 + y, z], [0.07, 0.07, 0.06], [0.3, i, 0]);
  }
  for (let i = 0; i < 26; i++) {
    const [turn, r] = [kit.extra() * Math.PI * 2, 0.12 + kit.extra() * 0.18];
    const at: Point = [Math.cos(turn) * r, 0.03, Math.sin(turn) * r * 0.8];
    const lie = kit.extra() * Math.PI;
    kit.rod(
      'solid',
      0xd6b366,
      at,
      [at[0] + Math.cos(lie) * 0.12, 0.028 + kit.extra() * 0.02, at[2] + Math.sin(lie) * 0.12],
      0.0028
    );
  }
}
