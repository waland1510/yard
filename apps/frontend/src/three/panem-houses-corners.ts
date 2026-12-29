import { CONE, DISC, DRUM, ledge, reveal } from './front-shapes';
import type { Mansion } from './panem-houses';
import { drumRing } from './panem-houses-classic';
import { bronzeLeaves } from './panem-houses-doors';
import {
  BRONZE,
  CREAM,
  down,
  eagle,
  finial,
  GOLD,
  GRANITE,
  glazing,
  METAL,
  type PanemArt,
  type PanemShop,
  pillar,
  RATIO,
  type Site,
  whiteRoses,
} from './panem-houses-parts';
import { domeFor, LAUREL, MELON } from './panem-houses-shapes';
import { fireBowl } from './panem-street-pieces';
import { makeRng, pickInt } from './rng';
import { lit, type Shade, type StreetKit, wallUv } from './street-kit';

type Hat = (site: Site, y: number) => void;

const WIDE: Mansion['width'] = [7, 7];
export const CORNERS: readonly Mansion[] = [
  { front: 'colossus', crown: 'balustrade', ground: 'salon', floors: 2, width: WIDE },
  { front: 'loggia', crown: 'balustrade', ground: 'arcade', floors: 2, width: WIDE },
  { front: 'streamline', crown: 'garden', ground: 'salon', floors: 2, width: WIDE },
  { front: 'glassbox', crown: 'balustrade', ground: 'arcade', floors: 2, width: WIDE },
];

const [R, BACK, FOOT] = [2.05, -0.72, 4.42];

function around({ kit, art, fine }: Site, running: keyof typeof RATIO, y: number, r: number, h: number) {
  const facets = fine ? 10 : 6;
  const reach = Math.PI * 1.3;
  const count = Math.max(1, Math.round((r * reach) / (h * RATIO[running])));
  const [u0, v0, u1, v1] = art[running];
  for (let i = 0; i < facets; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / facets - 0.5) * reach);
    const from = ((i * count) / facets) % 1;
    const to = Math.min(1, from + count / facets);
    const cell = [u0 + (u1 - u0) * from, v0, u0 + (u1 - u0) * to, v1] as const;
    const at = [Math.sin(a) * r, y, Math.cos(a) * r] as const;
    const across = [(Math.sin(b) - Math.sin(a)) * r, 0, (Math.cos(b) - Math.cos(a)) * r] as const;
    kit.sheet('cutout', 0xffffff, at, across, [0, h, 0], 0xffffff, cell);
  }
}

/** Gold ribs, a lantern on top, and the eagle on top of that. */
const gilded: Hat = (site, y) => {
  const { kit, near } = site;
  kit.shape(near && kit.fine ? MELON : domeFor(kit), METAL, GOLD, [0, y, 0], [R + 0.02, 2.35, R + 0.02]);
  drumRing(site, y + 2.2, 0.72, 0.16, CREAM);
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2 + 0.5;
    kit.rod(
      'trim',
      CREAM,
      [Math.sin(turn) * 0.5, y + 2.3, Math.cos(turn) * 0.5],
      [Math.sin(turn) * 0.5, y + 3.1, Math.cos(turn) * 0.5],
      0.07
    );
  }
  drumRing(site, y + 3.1, 0.66, 0.14, CREAM);
  kit.shape(domeFor(kit), METAL, GOLD, [0, y + 3.24, 0], [0.56, 0.42, 0.56]);
  eagle(kit, [0, y + 3.66, 0], 1.35);
};

/** A victor's crown big enough for the whole street, with a fire in it. */
const laurelled: Hat = (site, y) => {
  const { kit, art, near } = site;
  drumRing(site, y, R - 0.25, 0.5, CREAM);
  drumRing(site, y + 0.5, R - 0.1, 0.16, GOLD);
  for (const [tier, count, r, tall, tilt] of [
    [0, 15, R - 0.12, 1.35, 0.3],
    [1, 15, R - 0.3, 1.85, 0.12],
  ])
    for (let i = 0; i < count; i++) {
      const turn = ((i + tier / 2) / count) * Math.PI * 2;
      kit.at(Math.sin(turn) * r, y + 0.6, Math.cos(turn) * r, turn, () =>
        kit.shape(LAUREL, METAL, tier ? down(GOLD, 0.8) : GOLD, [0, 0, 0], [tall * 1.05, tall, tall], [tilt, 0, 0])
      );
    }
  fireBowl(kit, art, [0, y + 0.95, 0], 0.95, near);
};

/** Steps of stone up to an eagle nobody could call modest. */
const stepped: Hat = (site, y) => {
  const { kit, near } = site;
  for (const [i, [r, tall]] of (
    [
      [1.85, 0.8],
      [1.4, 0.85],
      [0.95, 0.9],
    ] as const
  ).entries()) {
    const foot = y + i * 0.82;
    kit.shape(DRUM, 'wall', site.wall, [0, foot, 0], [r, tall, r], [0, 0, 0], wallUv(0, 0, 9, tall));
    drumRing(site, foot + tall - 0.16, r + 0.08, 0.14, i === 1 ? site.marble : CREAM);
    if (!near) continue;
    kit.shape(DRUM, METAL, GOLD, [0, foot + tall - 0.24, 0], [r + 0.04, 0.05, r + 0.04]);
    for (let k = 0; k < 7; k++) {
      const turn = ((k - 3) / 7) * Math.PI * 1.2;
      kit.at(0, foot, 0, turn, () => kit.relief(METAL, GOLD, [0, 0.1, r], [0.1, tall - 0.4, 0.08]));
    }
  }
  eagle(kit, [0, y + 2.56, 0], 2.15);
};

/** A black lookout with one lit band: somebody in there is watching the ratings. */
const lookout: Hat = (site, y) => {
  const { kit, near } = site;
  kit.shape(DRUM, 'trim', GRANITE, [0, y, 0], [R - 0.12, 0.42, R - 0.12]);
  kit.shape(DRUM, kit.fine ? 'pulse' : 'glow', lit(0x6ff0e6, 1.5), [0, y + 0.42, 0], [R - 0.16, 0.1, R - 0.16]);
  drumRing(site, y + 0.52, R - 0.04, 0.12, GOLD);
  kit.shape(domeFor(kit), METAL, 0x101318, [0, y + 0.62, 0], [R - 0.12, 1.9, R - 0.12]);
  const ribs = near ? 10 : 6;
  for (let i = 0; i < ribs; i++) {
    const turn = (i / ribs) * Math.PI * 2;
    const point = (t: number) => {
      const reach = Math.cos(t) * (R - 0.09);
      return [Math.sin(turn) * reach, y + 0.62 + Math.sin(t) * 1.93, Math.cos(turn) * reach] as const;
    };
    for (let k = 0; k < 4; k++) kit.rod(METAL, GOLD, point((k / 4) * 1.5), point(((k + 1) / 4) * 1.5), 0.045);
  }
  finial(site, [0, y + 2.45, 0], 1.1);
  for (const [i, r] of [0.62, 0.42].entries())
    kit.shape(DRUM, kit.fine ? 'pulse' : 'glow', lit(0x6ff0e6, 1.7), [0, y + 3.2 + i * 0.32, 0], [r, 0.045, r]);
};

const HATS = [gilded, laurelled, stepped, lookout];

function rotunda(site: Site, height: number, hat: Hat) {
  const { kit, art, wall, marble, near, fine } = site;
  const top = height + 0.95;
  for (const [y, r] of [
    [FOOT - 0.42, R - 0.62],
    [FOOT - 0.22, R - 0.3],
  ])
    drumRing(site, y, r, 0.22, CREAM);
  kit.shape(DRUM, 'wall', wall, [0, FOOT, 0], [R, top - FOOT, R], [0, 0, 0], wallUv(0, 0, 12, top - FOOT));
  const storey = (height - FOOT - 0.35) / 2;
  for (let i = 0; i < 2; i++) {
    const foot = FOOT + 0.62 + i * storey;
    const tall = storey - 0.86;
    for (const turn of [-1.05, 0, 1.05])
      kit.at(0, 0, 0, turn, () => {
        const hole = { x: 0, y: foot, w: 1.12, h: tall };
        glazing(site, hole, R + 0.015, [2, 5]);
        if (!near) return;
        for (const side of [-1, 1])
          kit.relief('trim', CREAM, [side * 0.62, foot - 0.1, R - 0.02], [0.16, tall + 0.24, 0.22]);
        ledge(kit, CREAM, [0, foot + tall, R - 0.1], [1.5, 0.16, 0.28]);
        ledge(kit, CREAM, [0, foot - 0.16, R - 0.1], [1.5, 0.16, 0.34]);
        kit.relief(METAL, GOLD, [0, foot + tall - 0.02, R + 0.12], [0.2, 0.26, 0.14]);
        if (i) kit.pane(art.obsidian, 0, foot - 0.7, R + 0.04, 1.08, 0.5);
      });
  }
  for (const turn of [-1.6, -0.525, 0.525, 1.6])
    kit.at(0, 0, 0, turn, () => pillar(site, [0, FOOT + 0.14, R + 0.05], 0.17, height - FOOT - 0.42));
  drumRing(site, FOOT, R + 0.26, 0.16, CREAM);
  if (near) kit.shape(DRUM, METAL, GOLD, [0, FOOT + 0.04, 0], [R + 0.285, 0.05, R + 0.285]);
  drumRing(site, height - 0.32, R + 0.24, 0.2, CREAM);
  kit.shape(DRUM, 'trim', marble, [0, height - 0.12, 0], [R + 0.12, 0.62, R + 0.12]);
  if (near) around(site, 'laurels', height - 0.05, R + 0.14, 0.46);
  drumRing(site, height + 0.5, R + 0.3, 0.12, CREAM);
  drumRing(site, height + 0.62, R + 0.36, 0.06, GOLD);
  drumRing(site, height + 0.68, R + 0.44, 0.16, CREAM);
  if (near && fine) whiteRoses(site, [0, FOOT + 0.3, R + 0.26], [1.05, 0.15, 0.14], 9, 0.3);
  hat(site, height + 0.84);
}

function jamb(kit: StreetKit, colour: number, side: number, [inner, outer]: readonly [number, number], out: number) {
  const layer = colour === GOLD ? METAL : 'trim';
  const [foot, tall] = [0.18, 3.13];
  kit.sheet(layer, colour, [side > 0 ? inner : -outer, foot, out], [outer - inner, 0, 0], [0, tall, 0]);
  kit.sheet(
    layer,
    down(colour, 0.75),
    [side * outer, foot, side > 0 ? out : 0],
    [0, 0, side > 0 ? -out : out],
    [0, tall, 0]
  );
}

function entrance(site: Site, width: number) {
  const { kit, art, shop, near, fine, rng } = site;
  const [out, half, head] = [0.62, 0.8, 3.18];
  const pick = Math.floor(rng() * art.doors.length);
  if (fine) bronzeLeaves(kit, { x: 0, y: 0.18, w: half * 2, h: 3 }, 0.02, art.doors, pick);
  else kit.pane(art.doors[pick], 0, 0.18, 0.03, half * 2, 3);
  kit.at(0, 0, out, 0, () => {
    reveal(kit, { x: 0, y: 0.19, w: half * 2, h: head - 0.19 }, out, GRANITE);
    kit.sheet(METAL, GOLD, [-half, head, 0], [half * 2, 0, 0], [0, 0.13, 0]);
  });
  for (const side of [-1, 1]) {
    jamb(kit, GOLD, side, [half, 0.94], out);
    jamb(kit, CREAM, side, [0.94, 1.1], out - 0.12);
  }
  for (const [y, w, d] of [
    [0, 3.1, 1.5],
    [0.09, 2.8, 1.2],
  ])
    kit.box('trim', y ? CREAM : 0xd9cdb6, [0, y, d / 2], [w, 0.09, d]);
  for (const side of [-1, 1]) pillar(site, [side * 1.32, 0.16, 0.5], 0.19, 3.16);
  ledge(kit, CREAM, [0, 3.3, 0], [3.5, 0.14, 0.86]);
  kit.box('trim', shop.paint, [0, 3.44, 0.36], [3.36, 0.62, 0.72]);
  kit.pane(shop.sign, 0, 3.49, 0.735, 3.3, 0.5);
  ledge(kit, CREAM, [0, 4.04, 0], [3.6, 0.12, 0.92]);
  if (near) kit.box(METAL, GOLD, [0, 4.01, 0.4], [3.5, 0.035, 0.92]);
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.12);
    kit.shape(CONE, 'trim', CREAM, [x, 0.9, 0.42], [0.3, -0.72, 0.3]);
    kit.box('trim', GRANITE, [x, 0.05, 0.42], [0.4, 0.2, 0.4]);
    kit.shape(DISC, 'trim', 0x43603a, [x, 0.89, 0.42], [0.28, 0.28, 1], [-Math.PI / 2, 0, 0]);
    whiteRoses(site, [x, 1.06, 0.42], [0.34, 0.25, 0.32], fine ? 9 : 5, 0.34);
  }
  kit.box(METAL, BRONZE, [0, 0.18, out + 0.03], [1.6, 0.02, 0.1]);
}

/** The cut corner of a block: its door, and over it a round tower that wears something different at every turn. */
export function cornerFace(
  kit: StreetKit,
  { art, shop, wall, turn }: { art: PanemArt; shop: PanemShop; wall: Shade; turn: number },
  rng: () => number,
  [width, height]: readonly [number, number]
) {
  const own = makeRng(pickInt(rng, 1, 1_000_000));
  const marble = [0x24252b, 0x5a1c24, 0x1d5350, 0x24252b][turn % 4];
  const site: Site = { kit, art, shop, wall, rng: own, near: true, fine: kit.fine, marble };
  entrance(site, width);
  kit.at(0, 0, BACK, 0, () => rotunda(site, height, HATS[turn % HATS.length]));
}
