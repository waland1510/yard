import { awning } from './awnings';
import { distantFront, isDistant } from './distant-front';
import type { Treat } from './dream-art';
import { HALF_LID } from './dream-lids';
import { BOUGAINVILLEA, bistro, CREAM, fringe, parasol, planter, surfboards, vase } from './dream-props';
import {
  ARCHIVOLT,
  BENT_PANE,
  beam,
  CONE,
  DISC,
  DRUM,
  HALF_DRUM,
  type Hole,
  part,
  pierced,
  RING,
  reveal,
  SCROLL,
  SCROLL_RIM,
  SPANDREL,
  spandrels,
  tiled,
  wallSkin,
  within,
} from './front-shapes';
import { adored } from './goods-to-adore';
import type { House } from './house-plan';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { type Inside, openShop } from './open-shop';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import { BULB, lit, type Shade, type StreetKit, shade, wallUv } from './street-kit';
import { crown } from './street-props';
import { endWalls } from './theme-houses';

type Rng = () => number;

export interface DreamShop {
  treat: Treat;
  room: number;
  window: UvRect;
  sign: UvRect;
  paint: number;
  stripe: readonly [number, number];
}

export interface DreamArt {
  scallops: UvRect;
  glaze: UvRect;
  rail: UvRect;
  balusters: UvRect;
  valance: UvRect;
  louvres: UvRect;
  leaf: UvRect;
  blossom: UvRect;
  glass: readonly UvRect[];
  arched: readonly UvRect[];
  doors: readonly UvRect[];
  shops: readonly DreamShop[];
}

type Upper = 'arched' | 'shutters' | 'drum' | 'loggia' | 'glazed' | 'deco';
type Crown = 'balustrade' | 'scroll' | 'pantiles' | 'terrace' | 'fins';
type Ground = 'cafe' | 'arcade' | 'porch' | 'parlour' | 'boutique';

export interface Villa {
  storeys: readonly Upper[];
  top: Crown;
  ground: Ground;
  width: readonly [number, number];
}

export const VILLAS: readonly Villa[] = [
  { storeys: ['arched', 'arched'], top: 'balustrade', ground: 'cafe', width: [6, 6.8] },
  { storeys: ['drum', 'drum'], top: 'pantiles', ground: 'porch', width: [6.2, 6.8] },
  { storeys: ['deco', 'deco'], top: 'fins', ground: 'parlour', width: [5.6, 6.2] },
  { storeys: ['loggia', 'arched'], top: 'terrace', ground: 'arcade', width: [6.4, 7] },
  { storeys: ['shutters', 'shutters', 'arched'], top: 'scroll', ground: 'boutique', width: [5.2, 5.8] },
  { storeys: ['glazed', 'glazed'], top: 'balustrade', ground: 'cafe', width: [5.6, 6.4] },
  { storeys: ['shutters', 'arched'], top: 'pantiles', ground: 'porch', width: [6, 6.6] },
  { storeys: ['loggia', 'shutters'], top: 'scroll', ground: 'cafe', width: [6.2, 6.8] },
  { storeys: ['deco', 'glazed', 'deco'], top: 'fins', ground: 'boutique', width: [5.4, 6] },
  { storeys: ['drum', 'arched'], top: 'terrace', ground: 'parlour', width: [6, 6.6] },
];

const STUCCO = [0xf0b3ba, 0xf6d5c4, 0xb9dcd6, 0xf4e2b2, 0xc4d3ea, 0xeda39f, 0xd7c6e0, 0xf8eddd, 0xc9dfbe];
const TILE = [0xe59aa4, 0x8fc6bd, 0xe8b08c, 0xa8bfe0, 0xd48aa0];
const GLAZE = [0xf7c3cb, 0xb4e0d8, 0xc6d6f2, 0xe2cdf0];
const ACCENT = [0xe47f98, 0x74b8ae, 0xe9b45e, 0x8fa9d8, 0xc58fc8];

interface Site {
  kit: StreetKit;
  art: DreamArt;
  rng: Rng;
  near: boolean;
  fine: boolean;
  wall: number;
  tile: number;
  glaze: number;
  accent: number;
  shop: DreamShop;
}

const down = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

function plaster({ kit, wall }: Site, w: number, h: number, holes: readonly Hole[]) {
  const [low, high] = [shade(wall), down(wall, 0.9)];
  pierced(w, h, holes, wallSkin(kit, low, high, h));
  for (const hole of holes) {
    const foot = hole.y + hole.h - hole.w / 2;
    if (hole.arched) spandrels(kit, hole, low.clone().lerp(high, Math.min(1, foot / h)));
  }
}

function framed(site: Site, hole: Hole, depth: number, cells: readonly UvRect[], tall = false) {
  const { kit, art, rng, near, fine } = site;
  const pick = rng();
  if (!fine) {
    const flat = hole.arched ? art.arched : cells;
    kit.pane(flat[Math.floor(pick * flat.length)], hole.x, hole.y, 0.05, hole.w, hole.h);
    if (near)
      beam(
        kit,
        'trim',
        CREAM,
        [hole.x - hole.w / 2 - 0.12, hole.y - 0.12, hole.x + hole.w / 2 + 0.12, hole.y],
        0,
        0.14
      );
    return;
  }
  kit.pane(cells[Math.floor(pick * cells.length)], hole.x, hole.y, -depth, hole.w, hole.h);
  reveal(kit, hole, depth, down(site.wall, 0.95), CREAM);
  const [l, r, top] = [hole.x - hole.w / 2, hole.x + hole.w / 2, hole.y + hole.h];
  if (hole.arched) {
    const foot = top - hole.w / 2;
    kit.shape(ARCHIVOLT, 'trim', CREAM, [hole.x, foot, 0], [hole.w, hole.w, 0.07]);
    kit.relief('trim', CREAM, [hole.x, top - 0.02, 0.06], [0.17, 0.26, 0.12]);
    for (const side of [l - 0.05, r + 0.05])
      beam(kit, 'trim', CREAM, [side - 0.05, hole.y, side + 0.05, foot], 0, 0.06);
    kit.rod('trim', CREAM, [l, foot, -depth + 0.02], [r, foot, -depth + 0.02], 0.03);
  } else {
    beam(kit, 'trim', CREAM, [l - 0.1, top, r + 0.1, top + 0.12], 0, 0.09);
    for (const side of [l - 0.05, r + 0.05]) beam(kit, 'trim', CREAM, [side - 0.05, hole.y, side + 0.05, top], 0, 0.06);
  }
  if (!tall) beam(kit, 'trim', CREAM, [l - 0.16, hole.y - 0.12, r + 0.16, hole.y], 0, 0.17);
}

/** Carries a balcony from either side of the shop name below it. */
function corbel({ kit }: Site, x: number, top: number, deep: number) {
  kit.relief('trim', CREAM, [x, top - 0.09, deep / 2], [0.2, 0.09, deep]);
  kit.relief('trim', down(CREAM, 0.94), [x, top - 0.27, deep * 0.3], [0.15, 0.18, deep * 0.6]);
  kit.relief('trim', CREAM, [x, top - 0.4, deep * 0.15], [0.17, 0.13, deep * 0.3]);
}

function balcony(site: Site, y: number, half: number, out: number, corbels?: number) {
  const { kit, art, fine } = site;
  kit.shape(HALF_DRUM, 'solid', CREAM, [0, y - 0.13, 0], [half, 0.13, out]);
  kit.shape(HALF_LID.over, 'trim', down(CREAM, 0.95), [0, y, 0], [half, out, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(HALF_LID.under, 'trim', down(CREAM, 0.6), [0, y - 0.13, 0], [half, out, 1], [Math.PI / 2, 0, 0]);
  fringe(kit, art.rail, [0, y, 0], half - 0.03, out - 0.03, 0.88, 1.5);
  if (fine) fringe(kit, art.valance, [0, y - 0.34, 0], half + 0.01, out + 0.01, 0.22, 3, CREAM);
  if (fine) {
    if (corbels)
      for (const side of [-1, 1])
        corbel(
          site,
          side * corbels,
          y - 0.13,
          Math.min(0.5, out * Math.sqrt(1 - ((corbels + 0.1) / half) ** 2) - 0.03)
        );
    for (const [side, drop] of [
      [-0.55, 0.5],
      [0.35, 0.62],
    ])
      crown(
        kit,
        kit.extra,
        art.leaf,
        [side * half, y + drop, out * Math.sqrt(1 - side * side)],
        [0.5, 0.34, 0.3],
        9,
        0.4,
        BOUGAINVILLEA
      );
  }
}

const ROW = (count: number, w: number) => Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * w);

function storey(site: Site, kind: Upper, w: number, h: number, depth: number, index: number, named: boolean) {
  const { kit, art, rng, near, fine, wall, glaze, accent } = site;
  const back = fine ? 0.3 : 0.01;
  kit.box('wall', down(wall, 0.92), [0, 0, -(depth + back) / 2], [w, h, depth - back]);
  if (fine)
    for (const side of [-1, 1])
      kit.sheet(
        'wall',
        down(wall, 0.92),
        side < 0 ? [-w / 2, 0, -back] : [w / 2, 0, 0],
        [0, 0, side < 0 ? back : -back],
        [0, h, 0]
      );
  if (fine) kit.sheet('wall', down(wall, 0.92), [-w / 2, h - 0.02, -back], [w, 0, 0], [0, 0, back - 0.04]);
  const cells = art.glass;
  if (kind === 'arched' || kind === 'shutters') {
    const count = kind === 'arched' ? 3 : 2;
    const arched = kind === 'arched';
    const holes = ROW(count, w - 0.3).map((x) => ({
      x,
      y: arched && index === 0 ? 0.12 : h * 0.24,
      w: arched ? 1.05 : 1.2,
      h: arched && index === 0 ? 2.35 : h * 0.6,
      arched,
    }));
    if (fine) plaster(site, w, h, holes);
    else wallSkin(kit, wall, down(wall, 0.9), h)(-w / 2, 0, w / 2, h);
    for (const hole of holes) {
      framed(site, hole, 0.22, cells, index === 0 && arched);
      if (kind === 'shutters') {
        for (const side of [-1, 1]) {
          const hinge = hole.x + side * (hole.w / 2 + 0.1);
          const open = near ? side * 0.3 : 0;
          const [ox, oz] = [Math.cos(open) * 0.52, Math.abs(Math.sin(open)) * 0.52];
          const from = side > 0 ? ([hinge, hole.y, 0.05] as const) : ([hinge - ox, hole.y, 0.05 + oz] as const);
          kit.sheet('cutout', accent, from, [ox, 0, side * oz], [0, hole.h, 0], accent, art.louvres);
        }
        if (near) planterBox(site, hole.x, hole.y - 0.12, hole.w + 0.2);
      }
    }
    if (arched && index === 0) balcony(site, 0.12, w * 0.4, 0.95, named ? signWidth(w) / 2 + 0.2 : undefined);
  } else if (kind === 'drum') {
    wallSkin(kit, wall, down(wall, 0.9), h)(-w / 2, 0, w / 2, h);
    const [radius, out] = [1.7, 1.05];
    kit.shape(HALF_DRUM, 'wall', wall, [0, 0, 0], [radius, h, out], [0, 0, 0], wallUv(0, 0, 4.8, h));
    const scale = [radius * 1.012, h * 0.62, out * 1.015] as const;
    const x = w / 2 - 0.62;
    for (const turn of [-0.95, 0, 0.95]) {
      const cell = pickFrom(rng, cells);
      const [sx, cx] = [Math.sin(turn), Math.cos(turn)];
      if (turn === 0)
        kit.shape(BENT_PANE, 'pane', 0xffffff, [0, h * 0.2, 0], [scale[0] * 1.15, scale[1], scale[2]], [0, 0, 0], cell);
      else
        kit.at(sx * radius, h * 0.2, cx * out, Math.atan2(sx / radius, cx / out), () => {
          kit.pane(cell, 0, 0, 0.015, 0.92, scale[1]);
          if (fine)
            for (const side of [-0.5, 0.5])
              beam(kit, 'trim', CREAM, [side - 0.04, 0, side + 0.04, scale[1]], -0.03, 0.08);
        });
    }
    for (const side of [-1, 1])
      framed({ ...site, fine: false }, { x: side * x, y: h * 0.24, w: 0.72, h: h * 0.56, arched: true }, 0, cells);
    if (near)
      for (const [y, r, tall] of [
        [0, 0.09, 0.16],
        [h * 0.2 - 0.1, 0.06, 0.1],
        [h * 0.82, 0.05, 0.1],
        [h - 0.2, 0.12, 0.2],
      ]) {
        kit.shape(HALF_DRUM, 'trim', CREAM, [0, y, 0], [radius + r, tall, out + r]);
        kit.shape(HALF_LID.over, 'trim', CREAM, [0, y + tall, 0], [radius + r, out + r, 1], [-Math.PI / 2, 0, 0]);
        kit.shape(HALF_LID.under, 'trim', down(CREAM, 0.6), [0, y, 0], [radius + r, out + r, 1], [Math.PI / 2, 0, 0]);
      }
    if (fine && index === 0)
      kit.shape(CONE, 'trim', down(CREAM, named ? 0.8 : 0.9), [0, 0, 0], [radius, named ? -0.13 : -0.6, out]);
  } else if (kind === 'loggia') {
    const holes = ROW(3, w - 0.5).map((x) => ({ x, y: 0.12, w: 1.6, h: 2.45, arched: true }));
    if (!fine) {
      wallSkin(kit, wall, down(wall, 0.9), h)(-w / 2, 0, w / 2, h);
      for (const hole of holes) framed(site, hole, 0, cells);
    } else {
      plaster(site, w, h, holes);
      kit.box('wall', down(wall, 0.92), [0, 0, -0.3], [w - 0.01, 0.02, 0.6]);
      for (const hole of holes) {
        reveal(kit, hole, 0.27, down(wall, 0.92), CREAM);
        kit.pane(pickFrom(rng, cells), hole.x, hole.y, -0.26, hole.w, hole.h);
        kit.shape(ARCHIVOLT, 'trim', CREAM, [hole.x, hole.y + hole.h - hole.w / 2, 0], [hole.w, hole.w, 0.09]);
      }
    }
    if (near)
      for (const x of [-w / 2 + 0.36, -w / 6 + 0.06, w / 6 - 0.06, w / 2 - 0.36]) {
        kit.shape(DRUM, 'solid', CREAM, [x, 0.12, 0.1], [0.12, 1.65, 0.12]);
        kit.box('trim', CREAM, [x, 1.7, 0.1], [0.32, 0.12, 0.32]);
        kit.box('trim', CREAM, [x, 0.1, 0.1], [0.3, 0.1, 0.3]);
      }
    balustrade(site, w - 0.4, 0.12, 0.24, 0.85);
  } else if (kind === 'glazed') {
    const holes = ROW(3, w - 0.2).map((x) => ({ x, y: h * 0.24, w: 0.98, h: h * 0.58, arched: index === 0 }));
    const skin = (x0: number, y0: number, x1: number, y1: number) =>
      tiled(
        kit,
        glaze,
        art.glaze,
        1.2,
        [x0, y0, 0],
        [x1 - x0, 0, 0],
        [0, y1 - y0, 0],
        [x0 + 60, y0],
        down(glaze, 0.94),
        'pane'
      );
    if (fine) pierced(w, h, holes, skin);
    else kit.sheet('wall', down(glaze, 0.86), [-w / 2, 0, 0], [w, 0, 0], [0, h, 0]);
    for (const hole of holes) {
      if (fine && hole.arched)
        kit.shape(SPANDREL, 'trim', glaze, [hole.x, hole.y + hole.h - hole.w / 2, 0], [hole.w, hole.w, 1]);
      framed(site, hole, 0.2, cells);
    }
    if (near) for (const y of [h * 0.12, h * 0.94]) beam(kit, 'trim', accent, [-w / 2, y, w / 2, y + 0.08], 0, 0.04);
  } else {
    const holes = ROW(2, w * 0.86).map((x) => ({ x: x - w * 0.06, y: h * 0.26, w: w * 0.36, h: h * 0.44 }));
    if (fine) plaster(site, w, h, holes);
    else wallSkin(kit, wall, down(wall, 0.9), h)(-w / 2, 0, w / 2, h);
    for (const hole of holes) {
      const lights = 3;
      const z = fine ? -0.2 : 0.05;
      for (let i = 0; i < lights; i++)
        kit.pane(
          pickFrom(rng, cells),
          hole.x + ((i + 0.5) / lights - 0.5) * hole.w,
          hole.y,
          z,
          hole.w / lights,
          hole.h
        );
      if (fine) reveal(kit, hole, 0.2, down(wall, 0.95), CREAM);
      if (near) {
        beam(
          kit,
          'trim',
          CREAM,
          [hole.x - hole.w / 2 - 0.2, hole.y + hole.h + 0.1, hole.x + hole.w / 2 + 0.2, hole.y + hole.h + 0.2],
          0,
          0.42
        );
        beam(
          kit,
          'trim',
          accent,
          [hole.x - hole.w / 2 - 0.1, hole.y - 0.14, hole.x + hole.w / 2 + 0.1, hole.y],
          0,
          0.12
        );
      }
    }
    if (near) {
      for (const y of [0.1, 0.24, 0.38])
        beam(kit, 'trim', y === 0.24 ? accent : CREAM, [-w / 2, y, w / 2, y + 0.06], 0, 0.06);
      const x = w / 2 - 0.5;
      kit.shape(
        DISC,
        'pane',
        0xffffff,
        [x, h * 0.62, 0.03],
        [0.3, 0.3, 1],
        [0, 0, 0],
        part(cells[0], 0.1, 0.1, 0.9, 0.7)
      );
      kit.shape(RING, 'trim', CREAM, [x, h * 0.62, 0.03], [0.32, 0.32, 0.7]);
    }
  }
  if (near) beam(kit, 'trim', CREAM, [-w / 2 - 0.03, h - 0.16, w / 2 + 0.03, h], 0, 0.14);
}

function planterBox({ kit, art, accent, fine }: Site, x: number, y: number, width: number) {
  kit.relief('trim', down(accent, 0.9), [x, y - 0.06, 0.17], [width, 0.22, 0.26]);
  if (fine) crown(kit, kit.extra, art.leaf, [x, y + 0.24, 0.2], [width * 0.5, 0.16, 0.16], 12, 0.32, BOUGAINVILLEA);
}

function balustrade({ kit, art, near }: Site, w: number, y: number, z: number, height: number) {
  const panels = Math.max(1, Math.round(w / 1.9));
  const each = w / panels;
  for (let i = 0; i < panels; i++) {
    const x = -w / 2 + i * each;
    kit.sheet('cutout', 0xffffff, [x, y + 0.1, z], [each, 0, 0], [0, height - 0.22, 0], 0xffffff, art.balusters);
    if (near) kit.box('trim', CREAM, [x + each, y, z], [0.24, height + 0.04, 0.24]);
  }
  kit.box('trim', CREAM, [-w / 2, y, z], [0.24, height + 0.04, 0.24]);
  beam(kit, 'trim', CREAM, [-w / 2, y, w / 2, y + 0.1], z - 0.1, 0.2);
  beam(kit, 'trim', CREAM, [-w / 2, y + height - 0.12, w / 2, y + height], z - 0.12, 0.24);
}

function dormer({ kit, art, rng, wall, tile, near }: Site, x: number, y: number, z: number) {
  kit.at(x, y, z, 0, () => {
    kit.shape(HALF_DRUM, 'wall', down(wall, 0.9), [0, 0.72, -1.4], [0.62, 1.5, 0.62], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'trim', CREAM, [0, 0.72, 0.01], [0.6, 0.6, 1]);
    kit.box('wall', wall, [0, 0, -0.7], [1.2, 0.72, 1.4]);
    kit.pane(pickFrom(rng, art.arched), 0, 0.08, 0.05, 0.86, 1.1);
    if (near) kit.shape(RING, 'trim', down(tile, 0.9), [0, 0.72, 0.02], [0.63, 0.63, 0.8]);
  });
}

function crownOf(site: Site, top: Crown, w: number, depth: number) {
  const { kit, art, rng, near, fine, wall, tile, accent } = site;
  beam(kit, 'trim', CREAM, [-w / 2 - 0.08, -0.02, w / 2 + 0.08, 0.2], 0, 0.36);
  if (fine)
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.42) kit.tooth('trim', CREAM, [x, -0.18, 0.14], [0.12, 0.17, 0.26]);
  if (top === 'pantiles') {
    const [rise, run] = [2, 2.3];
    tiled(
      kit,
      tile,
      art.scallops,
      1.9,
      [-w / 2 - 0.12, 0.12, 0.5],
      [w + 0.24, 0, 0],
      [0, rise, -run],
      [0, 0],
      down(tile, 1.08)
    );
    kit.sheet('wall', down(tile, 0.7), [w / 2, 0.1, -depth], [-w, 0, 0], [0, rise, depth - run + 0.5]);
    const gable = [
      [-0.4, 0],
      [depth, 0],
      [run - 0.5, rise + 0.1],
    ] as const;
    const facingLeft = gable.map(([x, y]) => [-x, y] as const).reverse();
    kit.at(w / 2, 0, 0, Math.PI / 2, () => kit.outline('wall', down(wall, 0.9), gable));
    kit.at(-w / 2, 0, 0, -Math.PI / 2, () => kit.outline('wall', down(wall, 0.9), facingLeft));
    for (const x of [-w / 4, w / 4]) dormer(site, x, 0.32, 0.1);
    kit.rod(
      'trim',
      down(tile, 0.85),
      [-w / 2 - 0.12, rise + 0.12, 0.5 - run],
      [w / 2 + 0.12, rise + 0.12, 0.5 - run],
      0.1
    );
    return;
  }
  if (top === 'scroll') {
    const tall = 2.9;
    kit.shape(SCROLL, 'wall', wall, [0, 0.2, -0.05], [w, tall, 1], [0, 0, 0], wallUv(0, 0, w, tall));
    kit.shape(SCROLL_RIM, 'trim', CREAM, [0, 0.2, 0.05], [w, tall, 0.4]);
    kit.box('wall', down(wall, 0.85), [0, 0, -1.4], [w * 0.7, 1.1, 2.4]);
    kit.shape(
      DISC,
      'pane',
      0xffffff,
      [0, 1.55, 0.0],
      [0.4, 0.4, 1],
      [0, 0, 0],
      part(art.glass[1], 0.05, 0.1, 0.95, 0.75)
    );
    kit.shape(RING, 'trim', CREAM, [0, 1.55, 0.04], [0.45, 0.45, 1.1]);
    if (near) {
      for (const side of [-1, 1]) vase(kit, rng, art.leaf, [side * (w / 2 - 0.2), 0.62, -0.1], 0.8, CREAM);
      kit.shape(BULB, 'trim', 0xd8ae62, [0, tall + 0.4, -0.1], [0.12, 0.26, 0.12]);
      for (const side of [-1, 1]) kit.shape(RING, 'trim', accent, [side * w * 0.24, 0.72, 0.02], [0.2, 0.2, 0.7]);
    }
    return;
  }
  if (top === 'fins') {
    kit.box('wall', wall, [0, 0, -0.3], [w, 0.8, 0.6]);
    for (const [i, [wide, tall]] of (
      [
        [2.3, 1.3],
        [1.5, 2],
        [0.7, 2.8],
      ] as const
    ).entries()) {
      kit.box('wall', i % 2 ? down(wall, 0.94) : wall, [0, 0, -0.2 + i * 0.1], [wide, tall, 0.5]);
      if (near) kit.slab('trim', CREAM, [0, tall + 0.045, -0.2 + i * 0.1], [wide + 0.08, 0.09, 0.56]);
    }
    if (!near) return;
    const tube = lit(accent, 1.5);
    for (const side of [-1, 1]) {
      kit.rod('glow', tube, [side * 0.48, 0.3, 0.2], [side * 0.48, 1.85, 0.2], 0.022);
      kit.rod('glow', tube, [side * 0.9, 0.3, 0.1], [side * 0.9, 1.15, 0.1], 0.022);
      vase(kit, rng, art.leaf, [side * (w / 2 - 0.45), 0.8, -0.25], 0.75, CREAM);
    }
    return;
  }
  balustrade(site, w - 0.2, 0.2, 0.08, 0.92);
  if (top === 'balustrade') {
    if (near) for (const side of [-1, 1]) vase(kit, rng, art.leaf, [side * (w / 2 - 0.1), 1.14, 0.08], 0.8, CREAM);
    return;
  }
  for (const x of [-w / 2 + 0.7, 0, w / 2 - 0.7]) {
    kit.box('trim', CREAM, [x, 0.2, -0.7], [0.14, 2.5, 0.14]);
    kit.box('trim', CREAM, [x, 0.2, -2.6], [0.14, 2.5, 0.14]);
  }
  for (const z of [-0.7, -2.6]) kit.box('trim', CREAM, [0, 2.66, z], [w - 0.8, 0.14, 0.1]);
  if (!near) return;
  for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.45) kit.slab('trim', CREAM, [x, 2.86, -1.6], [0.07, 0.12, 2.6]);
  crown(kit, rng, art.leaf, [w * 0.2, 2.9, -0.8], [1.3, 0.35, 0.5], fine ? 26 : 9, 0.7, BOUGAINVILLEA);
  kit.at(0, 0.15, 0, 0, () => parasol(kit, -w * 0.18, -1.3, 1, site.shop.stripe));
}

const BUSY: ReadonlySet<Treat> = new Set(['gelato', 'cakes', 'flowers']);

const inside = ({ shop: { treat, room, stripe } }: Site): Inside => ({
  goods: adored(treat),
  busy: BUSY.has(treat),
  back: { screen: room },
  lining: stripe[1],
});

const [CUT, SHOP_CUT] = [0.6, 1];

function shopGlass(site: Site, hole: Hole, depth: number) {
  const { kit, shop, fine } = site;
  const glass = -depth + 0.01;
  if (!fine) {
    kit.pane(shop.window, hole.x, hole.y, glass, hole.w, hole.h);
    return;
  }
  openShop(kit, hole, inside(site), { glass, deep: SHOP_CUT + glass - 0.02 });
  const paint = shade(shop.paint);
  const bars = Math.max(2, Math.round(hole.w / 0.95));
  for (let i = 1; i < bars; i++) {
    const x = hole.x + (i / bars - 0.5) * hole.w;
    beam(kit, 'trim', paint, [x - 0.03, hole.y, x + 0.03, hole.y + hole.h], -depth + 0.01, 0.06);
  }
  const head = hole.arched ? hole.y + hole.h - hole.w / 2 : hole.y + hole.h * 0.76;
  beam(kit, 'trim', paint, [hole.x - hole.w / 2, head - 0.03, hole.x + hole.w / 2, head + 0.03], -depth + 0.01, 0.06);
}

const signWidth = (w: number) => Math.min(w - 1, 4);

function signBoard({ kit, shop, near }: Site, y: number, width: number) {
  if (near) {
    kit.slab('trim', shop.paint, [0, y + 0.3, 0.07], [width + 0.14, 0.74, 0.1]);
    kit.rod('trim', CREAM, [-width / 2 - 0.07, y + 0.69, 0.1], [width / 2 + 0.07, y + 0.69, 0.1], 0.035);
  }
  kit.pane(shop.sign, 0, y, 0.13, width, 0.6);
}

function groundFloor(site: Site, kind: Ground, w: number, h: number, depth: number, side: 1 | -1, setback: boolean) {
  const { kit, art, rng, near, fine, wall, accent, shop } = site;
  const cut = fine && kind !== 'porch' ? SHOP_CUT : CUT;
  kit.box('wall', down(wall, 0.88), [0, 0, -(depth + cut) / 2], [w, h, depth - cut]);
  endWalls(kit, down(wall, 0.8), w, h, cut);
  if (near) beam(kit, 'trim', down(CREAM, 0.86), [-w / 2 - 0.02, 0, w / 2 + 0.02, 0.36], 0, 0.05);
  const room = setback && near;
  const door = (x: number, wide: number, tall: number, back: number) => {
    kit.pane(pickFrom(rng, art.doors), x, 0.1, -back + 0.01, wide, tall);
    const hole = { x, y: 0.1, w: wide, h: tall, arched: true };
    reveal(kit, hole, back, down(wall, 0.9), 0xd8c4b6);
    if (near) kit.relief('trim', 0xe6d6c8, [x, 0, 0.1], [wide + 0.3, 0.1, 0.4]);
    return hole;
  };
  const holes: Hole[] = [];
  if (kind === 'cafe' || kind === 'boutique') {
    const back = kind === 'cafe' ? 0.45 : 0.35;
    const centred = kind === 'boutique';
    const doorX = centred ? 0 : side * (w / 2 - 0.95);
    holes.push(door(doorX, 1.15, 2.35, back));
    const spots = centred ? [-w / 4 - 0.26, w / 4 + 0.26] : [-side * 0.72];
    for (const x of spots) {
      const glass = { x, y: 0.5, w: centred ? w / 2 - 1.05 : w - 2.4, h: 1.9 };
      shopGlass(site, glass, centred ? 0.2 : 0.35);
      reveal(kit, glass, centred ? 0.2 : 0.35, shop.paint);
      if (near)
        beam(kit, 'trim', CREAM, [glass.x - glass.w / 2 - 0.08, 0.4, glass.x + glass.w / 2 + 0.08, 0.5], 0, 0.14);
      holes.push(glass);
    }
    signBoard(site, 2.82, signWidth(w));
    if (near && !centred) {
      awning(kit, shop.stripe, -side * 0.72, 2, w - 2.2, CREAM);
      if (fine)
        kit.rod(
          'trim',
          CREAM,
          [-side * 0.72 - (w - 2.2) / 2, 1.99, 1.44],
          [-side * 0.72 + (w - 2.2) / 2, 1.99, 1.44],
          0.02
        );
    }
    if (near && centred)
      for (const x of spots) {
        const reach = w / 4 - 0.46;
        kit.shape(HALF_DRUM, 'solid', shop.stripe[0], [x, 2.42, 0], [reach, 0.34, 0.5]);
        kit.shape(HALF_LID.under, 'trim', CREAM, [x, 2.42, 0], [reach, 0.5, 1], [Math.PI / 2, 0, 0]);
      }
    if (room && !centred) {
      bistro(kit, -side * 1.6, 0.72, accent);
      if (w > 6) bistro(kit, -side * -0.25, 0.8, accent);
    } else if (room) for (const x of spots) planter(kit, rng, art.leaf, x, 0.36, w / 2 - 1.2, CREAM);
  } else if (kind === 'arcade') {
    for (const x of ROW(3, w - 0.3)) {
      const hole = { x, y: 0.02, w: 1.62, h: 2.62, arched: true };
      if (Math.abs(x) < 0.1) kit.pane(pickFrom(rng, art.doors), x, 0.02, -0.45, 1.62, 2.62);
      else if (fine) {
        kit.sheet('trim', shop.paint, [x - 0.81, 0.02, -0.4], [1.62, 0, 0], [0, 0.48, 0]);
        kit.box('trim', CREAM, [x, 0.46, -0.42], [1.62, 0.05, 0.12]);
        openShop(kit, { x, y: 0.5, w: 1.62, h: 2.14 }, inside(site), { glass: -0.45, deep: SHOP_CUT - 0.47 });
      } else kit.pane(shop.window, x, 0.02, -0.45, 1.62, 2.62);
      reveal(kit, hole, 0.46, down(wall, 0.86), 0xe0cabc);
      if (near) kit.shape(ARCHIVOLT, 'trim', CREAM, [x, 0.02 + 2.62 - 0.81, 0], [1.62, 1.62, 0.09]);
      holes.push(hole);
    }
    if (near)
      for (const x of [-w / 2 + 0.24, -w / 6 + 0.02, w / 6 - 0.02, w / 2 - 0.24]) {
        kit.shape(DRUM, 'solid', CREAM, [x, 0.2, 0.08], [0.14, 1.5, 0.14]);
        kit.box('trim', CREAM, [x, 0, 0.08], [0.36, 0.2, 0.36]);
        kit.box('trim', CREAM, [x, 1.68, 0.08], [0.36, 0.14, 0.36]);
      }
    signBoard(site, 2.86, Math.min(w - 1.6, 3.6));
    if (room) surfboards(kit, side * (w / 2 - 1.1), 0.3);
  } else if (kind === 'parlour') {
    holes.push(door(0, 1.25, 2.35, 0.4));
    for (const end of [-1, 1]) {
      const x = end * (w / 4 + 0.32);
      const [half, out] = [w / 4 - 0.52, 0.62];
      kit.shape(HALF_DRUM, 'solid', shop.paint, [x, 0, 0], [half, 0.62, out]);
      if (fine) {
        const hole = { x, y: 0.63, w: half * 1.9, h: 1.7 };
        kit.shape(HALF_DRUM, 'glass', 0xffffff, [x, 0.62, 0], [half * 0.97, 1.72, out * 0.97]);
        kit.shape(
          HALF_LID.over,
          'ware',
          shop.stripe[1],
          [x, 0.63, 0],
          [half * 0.96, out * 0.96, 1],
          [-Math.PI / 2, 0, 0]
        );
        openShop(kit, hole, inside(site), { glass: 0, deep: SHOP_CUT - 0.02, standsAt: out * 0.4, pane: false });
        holes.push(hole);
      } else
        kit.shape(HALF_DRUM, 'pane', 0xffffff, [x, 0.62, 0], [half * 0.97, 1.72, out * 0.97], [0, 0, 0], shop.window);
      kit.shape(HALF_DRUM, 'solid', CREAM, [x, 2.34, 0], [half + 0.06, 0.2, out + 0.06]);
      kit.shape(HALF_LID.over, 'trim', CREAM, [x, 2.54, 0], [half + 0.06, out + 0.06, 1], [-Math.PI / 2, 0, 0]);
      kit.shape(HALF_LID.over, 'trim', CREAM, [x, 0.62, 0], [half, out, 1], [-Math.PI / 2, 0, 0]);
      if (!fine) continue;
      for (let i = 1; i < 6; i++) {
        const angle = Math.PI * (i / 6 - 0.5);
        const [px, pz] = [x + Math.sin(angle) * half, Math.cos(angle) * out];
        kit.rod('trim', CREAM, [px, 0.62, pz], [px, 2.36, pz], 0.022);
      }
    }
    signBoard(site, 2.78, Math.min(w - 1, 4.2));
    if (near) giantCone(kit, side * (w / 2 - 0.2), 3.1);
    if (room) for (const end of [-1, 1]) vase(kit, rng, art.leaf, [end * 0.92, 0.05, 0.62], 0.75, accent);
  } else {
    const windows = [-1, 1].map((end) => ({ x: end * (w / 2 - 1.15), y: 0.82, w: 1.25, h: 1.95, arched: true }));
    for (const hole of windows) {
      framed(site, hole, 0.22, art.glass);
      if (near) planterBox(site, hole.x, 0.72, 1.35);
    }
    holes.push(door(0, 1.3, 2.5, 0.4), ...windows);
    if (near) {
      for (const end of [-1, 1]) {
        kit.shape(DRUM, 'solid', CREAM, [end * 0.98, 0.1, 0.8], [0.12, 2.52, 0.12]);
        kit.box('trim', CREAM, [end * 0.98, 0, 0.8], [0.34, 0.16, 0.34]);
        kit.box('trim', CREAM, [end * 0.98, 2.56, 0.8], [0.32, 0.12, 0.32]);
      }
      balcony(site, 2.86, 1.3, 1.12);
      kit.box('trim', 0xe6d6c8, [0, 0, 0.62], [2.4, 0.1, 1.2]);
      kit.box('trim', 0xeadccf, [0, 0, 0.42], [2, 0.18, 0.8]);
    }
    if (room) for (const end of [-1, 1]) planter(kit, rng, art.leaf, end * (w / 2 - 1.05), 0.9, 1.6, wall);
  }
  plaster(site, w, h, kind === 'porch' && !fine ? holes.slice(0, 1) : holes);
}

function giantCone(kit: StreetKit, x: number, y: number) {
  kit.rod('trim', CREAM, [x, y + 0.6, 0], [x, y + 0.6, 0.62], 0.03);
  kit.shape(CONE, 'solid', 0xd9a25e, [x, y + 0.7, 0.62], [0.26, -0.85, 0.26]);
  for (const [dx, dy, r, colour] of [
    [0, 0.8, 0.29, 0xf3a7bc],
    [0.03, 1.12, 0.24, 0xfff2d8],
    [-0.02, 1.38, 0.17, 0xa9d8cf],
  ])
    kit.shape(DRUM, 'solid', colour, [x + dx, y + dy - r * 0.5, 0.62], [r, r * 0.9, r]);
  for (const [dy, r, colour] of [
    [0.8, 0.29, 0xf3a7bc],
    [1.12, 0.24, 0xfff2d8],
    [1.38, 0.17, 0xa9d8cf],
  ])
    kit.ball('solid', colour, [x, y + dy, 0.62], [r * 1.08, r, r * 1.08]);
  kit.ball('trim', 0xd8425c, [x, y + 1.58, 0.62], [0.07, 0.07, 0.07]);
}

export function dreamHouse(art: DreamArt, villa: Villa, shop: DreamShop, rng: Rng, corner = false): House {
  const seed = pickInt(rng, 1, 1_000_000);
  const wall = pickFrom(rng, STUCCO);
  const floors = corner ? 2 : villa.storeys.length;
  return {
    width: pickFloat(rng, ...villa.width),
    depth: 8,
    floors,
    groundHeight: 3.6,
    floorHeight: 3,
    wall,
    trim: CREAM,
    roof: TILE[0],
    windows: { every: 2, width: 1, height: 1.8, rise: 0.6 },
    dark: art.glass,
    lit: art.glass,
    casement: { panes: [2, 3], frame: 0xfff4ec, head: 'none' },
    home: 0,
    top: 'flat',
    ground: () => undefined,
    build: (kit, { width, depth, groundHeight, floorHeight }, close) => {
      const own = makeRng(seed);
      const site: Site = {
        kit,
        art,
        rng: own,
        near: close && (kit.fine || within(kit, 20)),
        fine: kit.fine && close && within(kit, 33),
        wall,
        tile: pickFrom(own, TILE),
        glaze: pickFrom(own, GLAZE),
        accent: pickFrom(own, ACCENT),
        shop,
      };
      if (isDistant(kit)) {
        distantFront(kit, {
          width,
          depth,
          groundHeight,
          floorHeight,
          floors,
          wall: villa.storeys[0] === 'glazed' ? site.glaze : wall,
          windows: art.arched,
          door: pickFrom(own, art.doors),
          shop: shop.window,
          sign: shop.sign,
          trim: CREAM,
          top: villa.top === 'pantiles' ? 'slope' : villa.top === 'scroll' ? 'gable' : 'flat',
          roof: { cell: art.scallops, colour: site.tile },
        });
        return;
      }
      const side = own() < 0.5 ? 1 : -1;
      const floor = (salt: number, draw: (site: Site) => void) => {
        const drawn = (own: StreetKit, full: boolean) =>
          draw({ ...site, kit: own, fine: full, rng: makeRng(seed + salt) });
        if (site.fine || !close) drawn(kit, site.fine);
        else onApproach(kit, drawn, { parts: salt === 1 ? 2 : 1 });
      };
      floor(1, (own) => groundFloor(own, villa.ground, width, groundHeight, depth, side, !corner));
      for (let i = 0; i < floors; i++)
        kit.at(0, groundHeight + i * floorHeight, 0, 0, () =>
          floor(2 + i, (own) =>
            storey(own, villa.storeys[i % villa.storeys.length], width, floorHeight, depth, i, villa.ground !== 'porch')
          )
        );
      kit.at(0, groundHeight + floors * floorHeight, 0, 0, () =>
        crownOf({ ...site, rng: makeRng(seed + 9) }, villa.top, width, depth)
      );
    },
  };
}
