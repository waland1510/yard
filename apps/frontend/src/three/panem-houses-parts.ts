import type * as THREE from 'three';
import { bushInStreet } from './foliage';
import { ARCHIVOLT, beam, DRUM, type Hole, ledge, pierced, reveal, spandrels, wallSkin, within } from './front-shapes';
import type { UvRect } from './mesh-batch';
import type { Trade } from './panem-art-wares';
import { COLUMN, domeFor, eagleShape, FLUTED, HALF_COLUMN, roughEagle } from './panem-houses-shapes';
import { makeRng, pickFloat } from './rng';
import type { Guest } from './room-guests';
import { BULB, type Layer, type Point, type Shade, type StreetKit, shade } from './street-kit';
import { crown } from './street-props';

/** Smoother than `trim`, so that gold and bronze catch the sun. */
export const METAL: Layer = 'iron';
export const [GOLD, BRONZE, GRANITE, CREAM] = [0xe0a93e, 0x5c3f22, 0x25262b, 0xf1ebdf];
const WHITE_ROSES = [0xfffdf6, 0xf4ecdc, 0xffffff, 0xf7f1e4, 0x5d7a45];
const ROSE_LEAVES = [0x3d6a34, 0x4e7c40, 0x33572d];

export interface PanemShop {
  trade: Trade;
  window: UvRect;
  sign: UvRect;
  paint: number;
  metal: number;
  stripe: readonly [number, number];
}

export interface PanemArt {
  laurels: UvRect;
  meander: UvRect;
  sunburst: UvRect;
  obsidian: UvRect;
  rail: UvRect;
  leaf: UvRect;
  fire: UvRect;
  seal: UvRect;
  bird: UvRect;
  banners: readonly UvRect[];
  doors: readonly UvRect[];
  lit: readonly UvRect[];
  sky: readonly UvRect[];
  posters: readonly UvRect[];
  screens: readonly UvRect[];
  adverts: readonly UvRect[];
  crates: readonly UvRect[];
  plates: { stew: UvRect; photo: UvRect };
  shops: readonly PanemShop[];
}

export interface Site {
  kit: StreetKit;
  art: PanemArt;
  rng: () => number;
  near: boolean;
  fine: boolean;
  wall: Shade;
  marble: number;
  shop: PanemShop;
}

export const down = (colour: Shade, by: number): THREE.Color => shade(colour).clone().multiplyScalar(by);

export function masonry({ kit, wall }: Site, w: number, h: number, holes: readonly Hole[]) {
  const [low, high] = [down(wall, 0.96), shade(wall)];
  pierced(w, h, holes, wallSkin(kit, low, high, h));
  for (const hole of holes)
    if (hole.arched) spandrels(kit, hole, low.clone().lerp(high, Math.min(1, (hole.y + hole.h) / h)));
}

const BEHIND_GLASS = 0.03;

/** The house behind its front, whose openings reach `back` metres into it. */
export function carcass({ kit, wall, fine }: Site, w: number, h: number, depth: number, back: number) {
  const tone = down(wall, 0.92);
  const cut = fine ? back + BEHIND_GLASS : 0.01;
  kit.box('wall', tone, [0, 0, -(depth + cut) / 2], [w, h, depth - cut]);
  if (!fine) return;
  for (const side of [-1, 1])
    kit.sheet('wall', tone, side < 0 ? [-w / 2, 0, -cut] : [w / 2, 0, 0], [0, 0, side < 0 ? cut : -cut], [0, h, 0]);
  kit.sheet('wall', tone, [-w / 2, h - 0.01, 0], [w, 0, 0], [0, 0, -cut - 0.02]);
}

const RESIDENTS: readonly Guest[] = ['reader', 'cat', 'plant', 'drinkers', 'pianist', 'lookout'];

export function glazing(site: Site, { x, y, w, h }: Hole, z: number, panes: readonly [number, number] = [2, 4]) {
  const { kit, art, rng, fine } = site;
  const [luck, lit] = [rng(), rng() < 0.42];
  if (!fine) {
    const cells = lit ? art.lit : art.sky;
    kit.pane(cells[Math.floor(luck * cells.length)], x, y, z, w, h);
    return;
  }
  const guest = lit && rng() < 0.5 ? RESIDENTS[Math.floor(rng() * RESIDENTS.length)] : undefined;
  kit.room(
    {
      kind: 'home',
      room: [Math.max(2.8, w + 1), Math.max(3.1, h + 0.7), 4, 0.6],
      panes,
      light: lit ? 1.15 : 0,
      warmth: 0.8,
      drapes: 0.85,
      guest,
      bars: { colour: shade(BRONZE), width: 0.032 },
    },
    [x, y, z],
    [w, h],
    luck
  );
}

type Surround = 'arch' | 'stepped' | 'none';

/** A window in the wall. Pierce the wall for the same hole. */
export function casement(site: Site, hole: Hole, depth: number, surround: Surround, panes?: readonly [number, number]) {
  const { kit, near, fine, wall } = site;
  glazing(site, hole, fine ? -depth : 0.03, panes);
  const [l, r, top] = [hole.x - hole.w / 2, hole.x + hole.w / 2, hole.y + hole.h];
  if (!fine) {
    if (near && surround !== 'none') beam(kit, 'trim', CREAM, [l - 0.14, hole.y - 0.12, r + 0.14, hole.y], 0, 0.16);
    return;
  }
  reveal(kit, hole, depth, down(wall, 0.9), CREAM);
  if (surround === 'none') return;
  ledge(kit, CREAM, [hole.x, hole.y - 0.13, 0], [hole.w + 0.32, 0.13, 0.17]);
  if (surround === 'arch') {
    const foot = top - hole.w / 2;
    kit.shape(ARCHIVOLT, 'trim', CREAM, [hole.x, foot, 0], [hole.w, hole.w, 0.09]);
    kit.relief(METAL, GOLD, [hole.x, top - 0.03, 0.07], [0.2, 0.34, 0.14]);
    for (const x of [l - 0.05, r + 0.05]) beam(kit, 'trim', CREAM, [x - 0.05, hole.y, x + 0.05, foot], 0, 0.09);
    return;
  }
  for (const [grow, out] of [
    [0.2, 0.05],
    [0.1, 0.1],
  ])
    for (const x of [l - grow / 2, r + grow / 2])
      beam(kit, 'trim', CREAM, [x - grow / 2, hole.y, x + grow / 2, top + 0.1], 0, out);
  ledge(kit, CREAM, [hole.x, top + 0.06, 0], [hole.w + 0.44, 0.13, 0.16]);
  kit.relief('trim', CREAM, [hole.x, top + 0.18, 0.06], [hole.w * 0.6, 0.12, 0.12]);
}

export function capital({ kit, fine }: Site, [x, y, z]: Point, w: number, d: number, engaged = true) {
  const plate = (layer: Layer, colour: number, up: number, [wide, tall, deep]: Point) => {
    const [at, size]: [Point, Point] = [
      [x, y + up, z + d / 2],
      [w * wide, tall, d * deep],
    ];
    if (engaged) kit.relief(layer, colour, at, size);
    else kit.box(layer, colour, at, size);
  };
  if (fine) plate(METAL, GOLD, 0, [1.06, 0.07, 1.08]);
  plate('trim', CREAM, 0.07, [1.12, 0.16, 1.12]);
  plate(METAL, GOLD, 0.23, [1.26, 0.07, 1.28]);
}

export function pilaster(site: Site, x: number, y: number, w: number, h: number, out: number) {
  const { kit, fine, near } = site;
  if (!near) {
    kit.relief('trim', CREAM, [x, y, out / 2], [w, h, out]);
    return;
  }
  kit.relief('trim', CREAM, [x, y, out / 2 + 0.02], [w * 1.16, 0.3, out + 0.08]);
  if (fine) kit.shape(FLUTED, 'trim', CREAM, [x, y + 0.3, 0], [w, h - 0.6, out]);
  else kit.relief('trim', CREAM, [x, y + 0.3, out / 2], [w, h - 0.6, out]);
  capital(site, [x, y + h - 0.3, 0], w, out);
}

/** `engaged` columns stand against the wall and have no back. */
export function pillar(site: Site, [x, y, z]: Point, r: number, h: number, engaged = false) {
  const { kit, near, fine } = site;
  if (!near) {
    kit.box('trim', CREAM, [x, y, z], [r * 1.7, h, r * 1.7]);
    return;
  }
  kit.box('trim', CREAM, [x, y, z], [r * 2.5, 0.14, r * 2.5]);
  if (fine) kit.box(METAL, GOLD, [x, y + 0.14, z], [r * 2.2, 0.05, r * 2.2]);
  const shaft = engaged ? HALF_COLUMN : fine ? COLUMN : DRUM;
  kit.shape(shaft, 'trim', CREAM, [x, y + 0.16, z], [r, h - 0.44, r]);
  capital(site, [x, y + h - 0.3, z - r * 0.95], r * 1.9, r * 1.9, engaged);
}

/** How many times as wide as high each running ornament is painted. */
export const RATIO = { laurels: 5.3, meander: 7.5, rail: 4.8 } as const;
type Running = keyof typeof RATIO;

/** Runs an ornament along a frontage, keeping its proportions. */
export function frieze(
  { kit, art }: Pick<Site, 'kit' | 'art'>,
  running: Running,
  [x0, x1]: readonly [number, number],
  [y, h, z]: readonly [number, number, number]
) {
  const count = Math.max(1, Math.round((x1 - x0) / (h * RATIO[running])));
  const each = (x1 - x0) / count;
  for (let i = 0; i < count; i++)
    kit.sheet('cutout', 0xffffff, [x0 + i * each, y, z], [each, 0, 0], [0, h, 0], 0xffffff, art[running]);
}

/** Black stone with gold laurels between two mouldings, 0.95 m high from `y`. */
export function entablature(site: Site, w: number, y: number, out: number, running: Running = 'laurels') {
  const { kit, near, fine, marble } = site;
  ledge(kit, CREAM, [0, y, 0], [w, 0.16, out]);
  if (!near) {
    ledge(kit, CREAM, [0, y + 0.62, 0], [w + 0.1, 0.33, out + 0.16]);
    return;
  }
  kit.relief('trim', marble, [0, y + 0.16, (out - 0.06) / 2], [w - 0.02, 0.46, out - 0.06]);
  frieze(site, running, [-w / 2 + 0.06, w / 2 - 0.06], [y + 0.19, 0.4, out - 0.045]);
  ledge(kit, CREAM, [0, y + 0.62, 0], [w + 0.06, 0.12, out + 0.1]);
  if (fine) {
    const teeth = Math.round(w / 0.36);
    for (let i = 0; i < teeth; i++)
      kit.tooth('trim', CREAM, [((i + 0.5) / teeth - 0.5) * w, y + 0.5, out + 0.05], [0.15, 0.13, 0.2]);
  }
  beam(kit, METAL, GOLD, [-w / 2, y + 0.74, w / 2, y + 0.8], 0, out + 0.13);
  ledge(kit, CREAM, [0, y + 0.8, 0], [w + 0.1, 0.15, out + 0.24]);
}

export function granitePlinth({ kit, near, fine }: Site, w: number, holes: readonly Hole[], h = 0.5) {
  if (!near) return;
  let x = -w / 2;
  const gaps = holes.filter(({ y }) => y < h).sort((a, b) => a.x - b.x);
  const run = (to: number) => {
    if (to - x < 0.05) return;
    beam(kit, 'trim', GRANITE, [x, 0, to, h], 0, 0.07);
    if (fine) beam(kit, METAL, GOLD, [x, h, to, h + 0.035], 0, 0.075);
  };
  for (const hole of gaps) {
    run(hole.x - hole.w / 2 - 0.02);
    x = hole.x + hole.w / 2 + 0.02;
  }
  run(w / 2);
}

export function whiteRoses(
  { kit, art, rng }: Pick<Site, 'kit' | 'art' | 'rng'>,
  at: Point,
  half: Point,
  count: number,
  size = 0.34
) {
  if (!kit.fine) return crown(kit, rng, art.leaf, at, half, count, size, WHITE_ROSES);
  const own = makeRng(rng() * 2 ** 32);
  const [w, h, d] = half;
  const bushes = Math.max(1, Math.round(w / (Math.max(h, d) * 1.6)));
  for (let i = 0; i < bushes; i++) {
    const spot: Point = [at[0] + ((i + 0.5) / bushes - 0.5) * 2 * w, at[1], at[2]];
    const bush: Point = [(w / bushes) * 1.2, h * pickFloat(own, 0.85, 1.2), d];
    bushInStreet(kit, own, { size: bush, colours: ROSE_LEAVES, spray: 'broad', cards: 40 }, spot);
    bushInStreet(
      kit,
      own,
      { size: bush, colours: WHITE_ROSES.slice(0, 4), spray: 'blossom', cards: 30, leaf: size * 0.5 },
      [spot[0], spot[1] + h * 0.16, spot[2]]
    );
  }
}

/** The floor of the balcony is at `y`. */
export function balcony(site: Site, x: number, y: number, w: number, out: number, roses = true) {
  const { kit, art, near, fine } = site;
  ledge(kit, CREAM, [x, y - 0.16, 0], [w, 0.16, out]);
  if (!near) {
    kit.sheet('cutout', 0xffffff, [x - w / 2, y, out - 0.03], [w, 0, 0], [0, 0.8, 0], 0xffffff, art.rail);
    return;
  }
  const height = 0.86;
  frieze(site, 'rail', [x - w / 2 + 0.04, x + w / 2 - 0.04], [y, height, out - 0.05]);
  for (const side of [-1, 1])
    kit.sheet(
      'cutout',
      0xffffff,
      [x + side * (w / 2 - 0.05), y, side > 0 ? out - 0.05 : 0],
      [0, 0, side > 0 ? 0.05 - out : out - 0.05],
      [0, height, 0],
      0xffffff,
      art.rail
    );
  if (!fine) return;
  for (const side of [-1, 1]) {
    kit.relief(METAL, GOLD, [x + side * (w / 2 - 0.05), y, out - 0.05], [0.07, height + 0.08, 0.07]);
    kit.relief('trim', CREAM, [x + side * (w / 2 - 0.3), y - 0.46, out * 0.32], [0.16, 0.3, out * 0.64]);
    kit.relief('trim', CREAM, [x + side * (w / 2 - 0.3), y - 0.7, out * 0.18], [0.16, 0.26, out * 0.36]);
  }
  if (roses) whiteRoses(site, [x, y + height - 0.02, out - 0.02], [w * 0.36, 0.13, 0.17], 9);
}

/** Every feather counts for as far as anybody can count them. */
const FEATHERS_SHOW = 36;

export function eagle(kit: StreetKit, [x, y, z]: Point, size: number, colour: Shade = GOLD, yaw = 0) {
  const bird = kit.fine && within(kit, FEATHERS_SHOW) ? eagleShape() : roughEagle();
  kit.shape(bird, METAL, colour, [x, y, z], [size, size, size], [0, yaw, 0]);
}

export function finial({ kit }: Pick<Site, 'kit'>, [x, y, z]: Point, size: number) {
  kit.box(METAL, GOLD, [x, y, z], [size * 0.5, size * 0.18, size * 0.5]);
  if (kit.fine) kit.ball(METAL, GOLD, [x, y + size * 0.42, z], [size * 0.27, size * 0.27, size * 0.27]);
  else kit.shape(BULB, METAL, GOLD, [x, y + size * 0.42, z], [size * 0.3, size * 0.3, size * 0.3]);
  kit.rod(METAL, GOLD, [x, y + size * 0.6, z], [x, y + size * 1.5, z], size * 0.05);
}

export function halfDome(kit: StreetKit, colour: Shade, [x, y, z]: Point, r: number, h: number, out = r) {
  kit.shape(domeFor(kit), METAL, colour, [x, y, z], [r, h, out]);
}
