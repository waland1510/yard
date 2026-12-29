import * as THREE from 'three';
import { distantFront, isDistant } from './distant-front';
import {
  ARCHIVOLT,
  beam,
  CONE,
  DISC,
  type Hole,
  leaning,
  part,
  pierced,
  reveal,
  type Skin,
  SPANDREL,
  TAPER,
  TRIANGLE,
  tiled,
  wallSkin,
  within,
} from './front-shapes';
import { conjured } from './goods-to-conjure';
import type { House } from './house-plan';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { type Inside, openShop } from './open-shop';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import type { Guest } from './room-guests';
import type { Stock } from './stock-art';
import { BULB, type Shade, type StreetKit, shade, tinted, wallUv } from './street-kit';
import { hangingSign } from './street-props';
import { endWalls } from './theme-houses';
import type { Trade } from './wizard-art';
import { ivy } from './wizard-ivy';
import { IRON, pavementGoods, raven, wallLantern } from './wizard-props';

type Rng = () => number;

export interface WizardShop {
  trade: Trade;
  inside: UvRect;
  name: UvRect;
  sign: UvRect;
  paint: number;
}

export interface WizardArt {
  daub: UvRect;
  studs: UvRect;
  braced: UvRect;
  slate: UvRect;
  scales: UvRect;
  boards: UvRect;
  rubble: UvRect;
  passage: UvRect;
  ivy: UvRect;
  doors: readonly UvRect[];
  lit: readonly UvRect[];
  dark: readonly UvRect[];
  notices: readonly UvRect[];
  shops: readonly WizardShop[];
}

type Cladding = 'close' | 'square' | 'braced' | 'nogged' | 'brick' | 'stone' | 'scales' | 'boards' | 'plaster';
type Crown = 'eaves' | 'gable' | 'twins' | 'stepped';
type Ground = 'bow' | 'twin-bows' | 'stall' | 'arches' | 'home' | 'passage';

export interface Front {
  storeys: readonly Cladding[];
  roof: Crown;
  ground: Ground;
  jetty: number;
  lean: number;
  width: readonly [number, number];
  oriel?: boolean;
}

export const FRONTS: readonly Front[] = [
  { storeys: ['close', 'braced'], roof: 'gable', ground: 'bow', jetty: 0.42, lean: 0.05, width: [4.8, 5.6] },
  { storeys: ['brick', 'brick', 'brick'], roof: 'stepped', ground: 'stall', jetty: 0, lean: 0.015, width: [4.4, 5] },
  { storeys: ['square', 'square'], roof: 'eaves', ground: 'twin-bows', jetty: 0.36, lean: 0.035, width: [5.8, 6.6] },
  { storeys: ['stone', 'scales'], roof: 'eaves', ground: 'arches', jetty: 0.12, lean: 0.02, width: [5.2, 6] },
  {
    storeys: ['braced', 'close', 'close'],
    roof: 'gable',
    ground: 'passage',
    jetty: 0.38,
    lean: 0.06,
    width: [4.6, 5.2],
  },
  {
    storeys: ['plaster', 'boards'],
    roof: 'eaves',
    ground: 'bow',
    jetty: 0.3,
    lean: 0.045,
    width: [5, 5.8],
    oriel: true,
  },
  { storeys: ['nogged', 'nogged'], roof: 'twins', ground: 'stall', jetty: 0.4, lean: 0.03, width: [6.2, 7] },
  { storeys: ['boards', 'boards'], roof: 'gable', ground: 'home', jetty: 0.18, lean: 0.07, width: [4.2, 4.8] },
  {
    storeys: ['brick', 'scales'],
    roof: 'eaves',
    ground: 'twin-bows',
    jetty: 0.22,
    lean: 0.03,
    width: [5.4, 6.2],
    oriel: true,
  },
  { storeys: ['stone', 'stone'], roof: 'stepped', ground: 'arches', jetty: 0, lean: 0.01, width: [5, 5.6] },
  {
    storeys: ['close', 'scales'],
    roof: 'twins',
    ground: 'bow',
    jetty: 0.4,
    lean: 0.04,
    width: [5.8, 6.4],
    oriel: true,
  },
];

const OAK = [0x4a3630, 0x584236, 0x3d3032, 0x66503c];
const WASH = [0xe6d6b8, 0xd9b98a, 0xc9a79a, 0xd8cfc0, 0xb8b49a, 0xc48e72, 0xa9a3b8];
const BRICK = [0xb06a54, 0x9c625c, 0xb87c5a, 0x8e6468];
const STONE = [0xb0a498, 0xa39a9c, 0xbcab94];
const BOARDS = [0x6a5a5e, 0x7c5a48, 0x4f5a62, 0x86705a];
const ROOF = [0x5d5a74, 0x6a5862, 0x4f5868, 0x8a5548, 0x775048];
const TILES = [0x9c5a48, 0x8a5f66, 0x6f6a80];
const NIGHT = 0x2a2136;
/** No storey lies quite level on the one below: each body reaches this far into the next and shuts out the sky. */
const LAP = 0.08;

interface Site {
  kit: StreetKit;
  art: WizardArt;
  rng: Rng;
  near: boolean;
  fine: boolean;
  oak: THREE.Color;
  wash: number;
  brick: number;
  stone: number;
  plank: number;
  scale: number;
  roof: number;
  shop: WizardShop;
  end?: 1 | -1;
}

export const down = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

function archInside(steps: number) {
  const [spots, index]: number[][] = [[], []];
  for (let i = 0; i <= steps; i++) {
    const turn = (i / steps) * Math.PI;
    for (const z of [0, 1]) spots.push(Math.cos(turn) / 2, Math.sin(turn) / 2, z);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}
const ARCH_INSIDE = archInside(10);

function cladding(
  { kit, art, wash, brick, stone, plank, scale, fine }: Site,
  kind: Cladding,
  h: number,
  from: number
): Skin {
  if (kind === 'brick' || kind === 'nogged') return wallSkin(kit, brick, down(brick, 0.72), h);
  const [cell, colour, size] =
    kind === 'stone'
      ? ([art.rubble, stone, 1.9] as const)
      : kind === 'scales'
        ? ([art.scales, scale, 1.7] as const)
        : kind === 'boards'
          ? ([art.boards, plank, 1.5] as const)
          : kind === 'plaster' || fine
            ? ([art.daub, wash, 2.6] as const)
            : ([kind === 'close' ? art.studs : art.braced, wash, h] as const);
  const [low, high] = [shade(colour), down(colour, 0.66)];
  const tone = (y: number) => low.clone().lerp(high, Math.min(1, y / h));
  return (x0, y0, x1, y1) =>
    tiled(kit, tone(y0), cell, size, [x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], [x0 + from, y0], tone(y1));
}

const LIGHT = 0.54;
const LEAD = { colour: shade(0x17120f), width: 0.017 };
const RESIDENTS: readonly Guest[] = ['reader', 'cat', 'lookout', 'plant'];

function leaded(kit: StreetKit, { x, y, w, h }: Hole, z: number, lit: boolean, luck: number) {
  const guest = lit && kit.extra() < 0.65 ? pickFrom(kit.extra, RESIDENTS) : undefined;
  const panes = [Math.max(2, Math.round(w / 0.17)), Math.max(3, Math.round(h / 0.21))] as const;
  const room = [Math.max(2.4, w + 1.2), 2.6, 3.4, 0.7] as const;
  kit.room(
    { kind: 'home', room, panes, light: lit ? 1.6 : 0, drapes: 0.8, guest, bars: LEAD },
    [x, y, z],
    [w, h],
    luck
  );
}

function lights(
  { kit, rng }: Pick<Site, 'kit' | 'rng'>,
  { cells, count, lit }: { cells: readonly UvRect[]; count: number; lit: boolean },
  { x, y, w, h }: Hole,
  z: number
) {
  const lucks = Array.from({ length: count }, () => rng());
  if (!kit.fine) {
    lucks.forEach((luck, i) => {
      const at = x + ((i + 0.5) / count - 0.5) * w;
      kit.pane(cells[Math.floor(luck * cells.length)], at, y, z, w / count, h);
    });
    return;
  }
  leaded(kit, { x, y, w, h }, z, lit, lucks[0]);
}

function casement(site: Site, hole: Hole, masonry: boolean) {
  const { kit, art, rng, oak, fine, near, stone } = site;
  const count = Math.max(1, Math.round(hole.w / LIGHT));
  const each = hole.w / count;
  const lit = rng() < 0.62;
  const z = fine ? -0.15 : 0.03;
  lights(site, { cells: lit ? art.lit : art.dark, count, lit }, hole, z);
  if (!near) return;
  const frame = masonry ? tinted(stone, 0.9) : oak;
  const [l, r, t] = [hole.x - hole.w / 2, hole.x + hole.w / 2, hole.y + hole.h];
  if (kit.fine && kit.world(0, hole.y, 0).y < 2.2)
    kit.relief('trim', frame, [hole.x, hole.y - 0.12, 0.08], [hole.w + 0.24, 0.12, 0.16]);
  else beam(kit, 'trim', frame, [l - 0.12, hole.y - 0.12, r + 0.12, hole.y], 0, 0.16);
  if (!fine) return;
  reveal(kit, hole, 0.15, frame);
  if (hole.arched) {
    const spring = t - hole.w / 2;
    kit.shape(ARCHIVOLT, 'trim', frame, [hole.x, spring, 0], [hole.w, hole.w, 0.09]);
  } else beam(kit, 'trim', frame, [l - 0.16, t, r + 0.16, t + 0.13], 0, masonry ? 0.13 : 0.1);
  for (let i = 1; i < count; i++)
    beam(kit, 'trim', frame, [l + i * each - 0.035, hole.y, l + i * each + 0.035, t], z, 0.1);
  if (count > 1 && !hole.arched)
    beam(kit, 'trim', frame, [l, hole.y + hole.h * 0.7, r, hole.y + hole.h * 0.7 + 0.05], z, 0.08);
}

function openings(rng: Rng, w: number, h: number, masonry: boolean): Hole[] {
  const y = h * 0.3;
  const tall = Math.min(1.35, h * 0.5);
  if (masonry) {
    const count = Math.max(2, Math.round(w / 1.9));
    const arched = rng() < 0.5;
    return Array.from({ length: count }, (_, i) => ({
      x: ((i + 0.5) / count - 0.5) * w,
      y: y - 0.1,
      w: LIGHT * 2,
      h: tall + 0.15,
      arched,
    }));
  }
  const pattern = rng();
  if (pattern < 0.4)
    return [{ x: pickFloat(rng, -0.2, 0.2), y, w: LIGHT * Math.min(6, Math.round((w * 0.62) / LIGHT)), h: tall }];
  if (pattern < 0.8) return [-1, 1].map((side) => ({ x: side * w * 0.25, y, w: LIGHT * (w > 5.4 ? 3 : 2), h: tall }));
  return [-1, 0, 1].map((side) => ({ x: side * w * 0.31, y, w: LIGHT * 2, h: tall }));
}

function oakFrame(site: Site, kind: Cladding, w: number, h: number, holes: readonly Hole[]) {
  const { kit, oak } = site;
  const aged = () => tinted(0xffffff, 0.8 + kit.extra() * 0.45).multiply(oak);
  const half = w / 2;
  const free = (x: number, r: number) => holes.filter((hole) => Math.abs(hole.x - x) < hole.w / 2 + r);
  const stud = (x: number, wide: number) => {
    const wonk = (kit.extra() - 0.5) * 0.05;
    let y = 0.2;
    for (const hole of free(x, wide / 2 - 0.02)) {
      if (hole.y - 0.12 > y + 0.05) beam(kit, 'trim', aged(), [x - wide / 2, y, x + wide / 2, hole.y - 0.12], 0, 0.055);
      y = hole.y + hole.h + 0.12;
    }
    if (h - 0.15 > y + 0.05)
      beam(kit, 'trim', aged(), [x - wide / 2 + wonk, y, x + wide / 2 + wonk, h - 0.15], 0, 0.055);
  };
  const spacing = kind === 'close' ? 0.46 : 1.02;
  const count = Math.round((w - 0.4) / spacing);
  for (let i = 1; i < count; i++) stud(-half + 0.2 + ((w - 0.4) * i) / count, kind === 'close' ? 0.15 : 0.17);
  for (const hole of holes) for (const side of [-1, 1]) stud(hole.x + side * (hole.w / 2 + 0.09), 0.17);
  if (kind === 'close') return;
  const sill = holes[0].y - 0.12;
  beam(kit, 'trim', aged(), [-half + 0.1, sill - 0.13, half - 0.1, sill], 0, 0.062);
  const bays = Math.round((w - 0.4) / spacing);
  const bay = (w - 0.4) / bays;
  for (let i = 0; i < bays; i++) {
    const x = -half + 0.2 + (i + 0.5) * bay;
    const slope = Math.atan2(sill - 0.3, bay - 0.17);
    const run = Math.hypot(sill - 0.3, bay - 0.17);
    const ways =
      kind === 'square' ? (i === 0 ? [-1] : i === bays - 1 ? [1] : []) : kind === 'braced' ? [1, -1] : [i % 2 ? 1 : -1];
    for (const way of ways)
      kit.slab('trim', aged(), [x, (sill + 0.08) / 2, 0.025], [run, 0.13, 0.05], [0, 0, way * slope]);
  }
}

function flank(site: Site, kind: Cladding, long: number, h: number) {
  const { kit, art, rng, oak, near, stone } = site;
  cladding({ ...site, fine: false }, kind, h, rng() * 3)(-long / 2, 0, long / 2, h);
  const frame = kind === 'brick' || kind === 'stone' ? tinted(stone, 0.8) : oak;
  for (const x of [-long * 0.24, long * 0.2]) {
    const [open, lit] = [rng() < 0.75, rng() < 0.5];
    if (!open) continue;
    const hole = { x, y: h * 0.32, w: LIGHT * 2, h: 1.2 };
    lights(site, { cells: lit ? art.lit : art.dark, count: 2, lit }, hole, 0.02);
    if (!near) continue;
    const [l, r, t] = [x - LIGHT, x + LIGHT, hole.y + hole.h];
    beam(kit, 'trim', frame, [l - 0.12, hole.y - 0.12, r + 0.12, hole.y], 0, 0.14);
    beam(kit, 'trim', frame, [l - 0.12, t, r + 0.12, t + 0.12], 0, 0.1);
    for (const edge of [l, x, r]) beam(kit, 'trim', frame, [edge - 0.05, hole.y, edge + 0.05, t], 0, 0.07);
  }
}

function underside(kit: StreetKit, colour: THREE.Color, w: number, jetty: number) {
  kit.sheet('trim', down(colour, 0.35), [-w / 2, 0, -jetty - 0.5], [w, 0, 0], [0, 0, jetty + 0.5]);
  if (kit.fine) kit.sheet('wall', NIGHT, [-w / 2, 0.02, -jetty - 0.5], [w, 0, 0], [0, 0, jetty + 0.5]);
}

function storey(
  site: Site,
  kind: Cladding,
  w: number,
  h: number,
  depth: number,
  jetty: number,
  oriel: boolean,
  over: number
) {
  const { kit, art, rng, oak, near, fine, stone, end } = site;
  const masonry = kind === 'brick' || kind === 'stone';
  const framed = kind === 'close' || kind === 'square' || kind === 'braced' || kind === 'nogged';
  const holes = openings(rng, w, h, masonry);
  const skin = cladding(site, kind, h, rng() * 3);
  const back = fine ? 0.24 : 0.02;
  kit.box('wall', NIGHT, [0, 0, -(depth + back) / 2], [w + 0.05, h + over, depth - back]);
  if (fine) {
    pierced(w, h, holes, skin);
    for (const hole of holes) {
      if (!hole.arched) continue;
      const foot = hole.y + hole.h - hole.w / 2;
      const tone = down(kind === 'brick' ? site.brick : stone, 0.75);
      if (kind === 'brick')
        kit.shape(
          SPANDREL,
          'wall',
          tone,
          [hole.x, foot, 0],
          [hole.w, hole.w, 1],
          [0, 0, 0],
          wallUv(0, 0, hole.w, hole.w / 2)
        );
      else
        kit.shape(
          SPANDREL,
          'cutout',
          tone,
          [hole.x, foot, 0],
          [hole.w, hole.w, 1],
          [0, 0, 0],
          part(art.rubble, 0, 0, 0.5, 0.25)
        );
    }
  } else skin(-w / 2, 0, w / 2, h);
  for (const hole of holes) casement(site, hole, masonry);
  if (end)
    kit.at(end * (w / 2 + 0.03), 0, -(depth + back) / 2, (end * Math.PI) / 2, () => flank(site, kind, depth - back, h));
  const edge = masonry ? tinted(stone, 0.95) : oak;
  underside(kit, edge, w, jetty);
  if (!near) return;
  beam(kit, 'trim', edge, [-w / 2 - 0.02, 0, w / 2 + 0.02, masonry ? 0.14 : 0.22], 0, 0.1);
  if (!fine) return;
  beam(kit, 'trim', edge, [-w / 2 - 0.02, h - 0.15, w / 2 + 0.02, h], 0, 0.075);
  if (masonry) {
    for (const side of [-1, 1])
      for (let y = 0.14, i = 0; y < h - 0.3; y += 0.3, i++) {
        const long = i % 2 ? 0.34 : 0.2;
        const x = side * (w / 2 - long / 2);
        beam(
          kit,
          'trim',
          tinted(stone, 0.8 + kit.extra() * 0.3),
          [x - long / 2, y, x + long / 2, y + 0.28],
          -0.24,
          0.27
        );
      }
  } else
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.1);
      beam(kit, 'trim', edge, [x - 0.1, 0, x + 0.1, h], -0.24, 0.32);
    }
  if (framed) oakFrame(site, kind, w, h, holes);
  if (jetty > 0.05) {
    for (let x = -w / 2 + 0.28; x < w / 2 - 0.2; x += 0.44) {
      const tone = tinted(0xffffff, 0.7 + kit.extra() * 0.4).multiply(oak);
      beam(kit, 'trim', tone, [x, -0.17, x + 0.15, 0.001], -jetty, jetty + 0.05);
      kit.sheet('trim', down(tone, 0.5), [x, -0.17, -jetty], [0.15, 0, 0], [0, 0, jetty + 0.05]);
    }
    for (const side of [-1, 1])
      kit.slab(
        'trim',
        oak,
        [side * (w / 2 - 0.14), -0.34, -jetty / 2],
        [0.16, 0.13, Math.hypot(jetty, 0.6)],
        [-Math.atan2(0.6, jetty), 0, 0]
      );
  }
  if (oriel) bay(site, h);
}

function bay(site: Site, h: number) {
  const { kit, art, rng, oak, wash, roof } = site;
  const [half, out, splay] = [0.82, 0.5, 0.34];
  const [low, high] = [h * 0.14, h * 0.88];
  const sill = h * 0.32;
  const lit = rng() < 0.8;
  const side = Math.hypot(out, splay);
  const faces = [
    [-half - splay / 2, out / 2, side, -Math.atan2(out, splay)],
    [0, out, half * 2, 0],
    [half + splay / 2, out / 2, side, Math.atan2(out, splay)],
  ] as const;
  for (const [x, z, w, yaw] of faces)
    kit.at(x, 0, z, yaw, () => {
      kit.sheet(
        'cutout',
        wash,
        [-w / 2, low, 0],
        [w, 0, 0],
        [0, sill - low, 0],
        wash,
        part(art.daub, 0, 0, w / 2.6, 0.2)
      );
      const count = Math.max(1, Math.round(w / LIGHT));
      lights(site, { cells: lit ? art.lit : art.dark, count, lit }, { x: 0, y: sill, w, h: high - sill - 0.1 }, 0);
      beam(kit, 'trim', oak, [-w / 2, low, w / 2, low + 0.1], 0, 0.05);
      beam(kit, 'trim', oak, [-w / 2, sill - 0.09, w / 2, sill], 0, 0.06);
      beam(kit, 'trim', oak, [-w / 2, high - 0.12, w / 2, high], 0, 0.07);
      for (let i = 0; i <= count; i++) {
        const at = (i / count - 0.5) * w;
        beam(kit, 'trim', oak, [at - 0.045, sill, at + 0.045, high], -0.02, 0.06);
      }
      const inward = kit.fine ? -0.5 : -0.4;
      tiled(kit, roof, art.slate, 2.2, [-w / 2 - 0.05, high, 0.1], [w + 0.1, 0, 0], [0, 0.5, inward]);
    });
  kit.shape(CONE, 'trim', down(oak, 0.8), [0, low, 0], [half + 0.2, -0.75, out + 0.05]);
}

function pitched(site: Site, x: number, w: number, rise: number, front: number, back: number, lap = 0.28) {
  const { kit, art, roof, oak } = site;
  const half = w / 2 + lap;
  const drop = (rise / (w / 2)) * lap;
  const run = front - back;
  const tall = rise + drop;
  const pale = down(roof, 1.16);
  tiled(kit, roof, art.slate, 2.2, [x + half, -drop, front], [0, 0, -run], [-half, tall, 0], [0, 0], pale);
  tiled(kit, roof, art.slate, 2.2, [x - half, -drop, back], [0, 0, run], [half, tall, 0], [0, 0], pale);
  if (front < 0) return;
  const soffit = down(oak, 0.4);
  kit.sheet('trim', soffit, [x + half, -drop, 0], [0, 0, front], [-half, tall, 0]);
  kit.sheet('trim', soffit, [x - half, -drop, front], [0, 0, -front], [half, tall, 0]);
}

function gableFace(site: Site, x: number, w: number, rise: number, kind: Cladding, z: number, window: boolean) {
  const { kit, art, rng, oak, fine, near } = site;
  const wall = kind === 'scales' ? art.scales : kind === 'boards' ? art.boards : art.daub;
  const colour = kind === 'scales' ? site.scale : kind === 'boards' ? site.plank : site.wash;
  kit.shape(TRIANGLE, 'wall', NIGHT, [x, 0, z - 0.03], [w, rise, 1]);
  kit.shape(
    TRIANGLE,
    'cutout',
    down(colour, 0.8),
    [x, 0, z],
    [w, rise, 1],
    [0, 0, 0],
    part(wall, 0, 0, 1, Math.min(1, rise / 2.4))
  );
  if (window) {
    const size = Math.min(1.05, w * 0.3);
    const [y, h] = [rise * 0.14, size * 1.1];
    const halves = [-1, 1].map((side) => ({ side, lit: rng() < 0.6, luck: rng() }));
    if (kit.fine) leaded(kit, { x, y, w: size, h }, z + 0.03, halves[0].lit, halves[0].luck);
    else
      for (const { side, lit, luck } of halves) {
        const cells = lit ? art.lit : art.dark;
        kit.pane(cells[Math.floor(luck * cells.length)], x + side * size * 0.25, y, z + 0.03, size / 2, h);
      }
    if (near) beam(kit, 'trim', oak, [x - size * 0.6, rise * 0.14 - 0.1, x + size * 0.6, rise * 0.14], z, 0.1);
    if (fine) {
      beam(
        kit,
        'trim',
        oak,
        [x - size * 0.6, rise * 0.14 + size * 1.1, x + size * 0.6, rise * 0.14 + size * 1.1 + 0.1],
        z,
        0.07
      );
      for (const side of [-1, 0, 1])
        beam(
          kit,
          'trim',
          oak,
          [x + side * size * 0.53 - 0.045, rise * 0.14, x + side * size * 0.53 + 0.045, rise * 0.14 + size * 1.1],
          z,
          0.07
        );
    }
  }
  if (!near) return;
  const angle = Math.atan2(rise, w / 2);
  const length = Math.hypot(rise, w / 2) + 0.4;
  for (const side of [-1, 1])
    kit.slab(
      'trim',
      oak,
      [x + (side * (w / 2 + 0.14)) / 2, rise / 2 - 0.06, z + 0.3],
      [length, 0.24, 0.07],
      [0, 0, -side * angle]
    );
  if (!fine) return;
  if (kind !== 'scales' && kind !== 'boards')
    for (let i = 1; i < 7; i++) {
      const at = (i / 7 - 0.5) * w;
      const top = rise * (1 - Math.abs(at) / (w / 2)) - 0.1;
      const from =
        window && Math.abs(at) < Math.min(1.05, w * 0.3) * 0.6 ? rise * 0.14 + Math.min(1.05, w * 0.3) * 1.1 : 0;
      if (top > from + 0.1) beam(kit, 'trim', oak, [x + at - 0.07, from, x + at + 0.07, top], z, 0.05);
    }
  kit.rod('trim', oak, [x, rise - 0.5, z + 0.32], [x, rise + 0.55, z + 0.32], 0.045);
  kit.shape(BULB, 'trim', oak, [x, rise - 0.52, z + 0.32], [0.08, 0.14, 0.08]);
  kit.shape(BULB, 'trim', oak, [x, rise + 0.55, z + 0.32], [0.07, 0.16, 0.07]);
}

function dormer(site: Site, x: number, y: number, z: number) {
  const { kit, art, rng, wash, oak } = site;
  const [w, h] = [1.05, 1.05];
  kit.at(x, y, z, 0, () => {
    for (const side of [-1, 1])
      kit.sheet(
        'trim',
        down(wash, 0.5),
        side < 0 ? [-w / 2, 0, -1.6] : [w / 2, 0, 0],
        [0, 0, side < 0 ? 1.6 : -1.6],
        [0, h, 0]
      );
    const lit = rng() < 0.7;
    lights(site, { cells: lit ? art.lit : art.dark, count: 2, lit }, { x: 0, y: 0.1, w: w * 0.94, h: h - 0.18 }, 0.01);
    beam(kit, 'trim', oak, [-w / 2 - 0.06, 0, w / 2 + 0.06, 0.1], 0, 0.1);
    if (site.fine) {
      for (const at of [-w / 2, 0, w / 2]) beam(kit, 'trim', oak, [at - 0.05, 0.1, at + 0.05, h], 0, 0.06);
      beam(kit, 'trim', oak, [-w / 2 - 0.05, h - 0.1, w / 2 + 0.05, h], 0, 0.07);
    }
    kit.at(0, h, 0, 0, () => {
      gableFace({ ...site, fine: false }, 0, w, 0.62, 'plaster', 0, false);
      pitched(site, 0, w, 0.62, 0.3, -1.9, 0.16);
    });
  });
}

const COURSE = 0.19;

function chimney(site: Site, x: number, y: number, z: number) {
  const { kit, brick, near, fine, stone, rng } = site;
  const tall = pickFloat(rng, 1.7, 2.5);
  kit.box('wall', down(brick, 0.85), [x, y, z], [1, 1.7, 0.8], down(brick, 0.8));
  kit.slab(near ? 'solid' : 'trim', down(stone, 0.7), [x, y + 1.76, z], [1.12, 0.12, 0.92]);
  if (!fine) {
    kit.box('wall', down(brick, 0.75), [x, y + 1.8, z], [0.72, tall, 0.4]);
    kit.slab('trim', down(stone, 0.6), [x, y + 1.87 + tall, z], [0.86, 0.14, 0.54]);
    return;
  }
  for (const side of [-1, 1]) {
    const courses = Math.round(tall / COURSE);
    for (let i = 0; i < courses; i++) {
      const twist = side * (i * 0.27);
      kit.slab(
        'solid',
        tinted(brick, 0.62 + (i % 2) * 0.16 + kit.extra() * 0.12),
        [x + side * 0.25, y + 1.82 + (i + 0.5) * COURSE, z],
        [0.33, COURSE, 0.33],
        [0, twist, 0]
      );
    }
    const head = y + 1.82 + courses * COURSE;
    kit.slab('solid', down(brick, 0.6), [x + side * 0.25, head + 0.045, z], [0.46, 0.09, 0.46]);
    kit.slab('solid', down(brick, 0.8), [x + side * 0.25, head + 0.13, z], [0.54, 0.08, 0.54]);
    kit.rod('solid', 0x9a5a40, [x + side * 0.25, head + 0.16, z], [x + side * 0.25, head + 0.55, z], 0.11);
  }
}

function roofOver(site: Site, front: Front, w: number, depth: number) {
  const { kit, art, rng, roof, oak, near, fine, brick, stone } = site;
  const last = front.storeys[front.storeys.length - 1];
  const stack = rng() < 0.5 ? -1 : 1;
  const perch = kit.extra();
  if (front.roof === 'eaves') {
    const [rise, run] = [3, 2.35];
    const drop = 0.45;
    const lip = (drop * run) / rise;
    tiled(
      kit,
      roof,
      art.slate,
      2.2,
      [-w / 2 - 0.06, -drop, lip],
      [w + 0.12, 0, 0],
      [0, rise + drop, -run - lip],
      [rng() * 2, 0],
      down(roof, 1.16)
    );
    kit.sheet('wall', down(roof, 0.8), [w / 2, -0.4, -run * 2 - 0.3], [-w, 0, 0], [0, rise + 0.4, run + 0.3]);
    for (const side of [-1, 1])
      kit.shape(
        TRIANGLE,
        'wall',
        down(brick, 0.7),
        [(side * w) / 2, 0, -run],
        [run * 2, rise, 1],
        [0, (side * Math.PI) / 2, 0]
      );
    kit.sheet('trim', down(oak, 0.5), [-w / 2, -drop, 0], [w, 0, 0], [0, 0, lip]);
    if (near)
      beam(kit, 'trim', down(IRON, 1.3), [-w / 2 - 0.1, -drop - 0.02, w / 2 + 0.1, -drop + 0.1], lip - 0.02, 0.12);
    const count = w > 5.6 ? 2 : 1;
    for (let i = 0; i < count; i++)
      dormer(site, ((i + 0.5) / count - 0.5) * w + pickFloat(rng, -0.25, 0.25), 0.45, -0.2);
    kit.rod('trim', down(roof, 0.75), [-w / 2 - 0.1, rise, -run], [w / 2 + 0.1, rise, -run], 0.1);
    if (fine) {
      for (let x = -w / 2 + 0.2; x < w / 2; x += 0.42)
        kit.shape(BULB, 'trim', down(roof, 0.7), [x, rise + 0.12, -run], [0.1, 0.13, 0.05]);
      if (perch < 0.3) raven(kit, [pickFloat(kit.extra, -1, 1), rise + 0.2, -run], pickFloat(kit.extra, -0.8, 0.8));
    }
    chimney(site, stack * (w / 2 - 0.65), rise - 1.4, -run - 0.1);
    return;
  }
  underside(kit, oak, w, 0);
  const back = -depth + 0.5;
  if (front.roof === 'stepped') {
    const rise = w * 0.62;
    const steps = 5;
    const skin = last === 'brick' ? brick : stone;
    for (let i = 0; i < steps; i++) {
      const [y, wide] = [(rise * i) / steps, w * (1 - i / steps)];
      kit.box('wall', down(skin, 0.8), [0, y, -0.2], [wide, rise / steps + 0.35, 0.4], down(skin, 0.7));
      if (near)
        for (const side of [-1, 1])
          kit.slab(
            'trim',
            tinted(stone, 0.95),
            [side * (wide / 2 - (w / steps) * 0.27), y + rise / steps + 0.4, -0.18],
            [(w / steps) * 0.62, 0.1, 0.52]
          );
    }
    const hole = { x: 0, y: rise * 0.24, w: LIGHT * 2, h: 1.25 };
    casement({ ...site, fine: false }, hole, true);
    if (near) {
      kit.shape(DISC, 'trim', tinted(stone, 0.9), [0, rise * 0.72, 0.03], [0.36, 0.36, 1]);
      kit.shape(DISC, 'glow', tinted(0xffc06a, 1.2), [0, rise * 0.72, 0.045], [0.26, 0.26, 1]);
      for (const turn of [0, Math.PI / 2])
        kit.slab('trim', IRON, [0, rise * 0.72, 0.06], [0.54, 0.035, 0.03], [0, 0, turn]);
    }
    pitched(site, 0, w - 0.3, rise * 0.94, -0.3, back, 0);
    chimney(site, stack * (w / 2 - 0.7), 0, -2.6);
    return;
  }
  const gables = front.roof === 'twins' ? [-w / 4, w / 4] : [0];
  const wide = w / gables.length;
  const rise = wide * (gables.length > 1 ? 0.92 : 0.8);
  for (const x of gables) {
    gableFace(site, x, wide, rise, last, 0.02, true);
    pitched(site, x, wide, rise, 0.36, back, gables.length > 1 ? 0.12 : 0.28);
    if (near) kit.rod('trim', down(roof, 0.75), [x, rise + 0.02, 0.36], [x, rise + 0.02, back], 0.09);
  }
  if (fine && perch < 0.3) raven(kit, [gables[0], rise + 0.62, 0.32], pickFloat(kit.extra, -0.8, 0.8));
  chimney(site, stack * (w / 2 - 0.55), rise * 0.15, -2.8);
}

function doorway(site: Site, x: number, w: number, depth: number, arched = false): Hole {
  const { kit, art, rng, oak, near, fine, stone } = site;
  const hole = { x, y: 0.12, w, h: 2.28, arched };
  kit.pane(pickFrom(rng, art.doors), x, 0.12, -depth + 0.02, w, arched ? 2.28 : 2.2);
  reveal(kit, hole, depth, arched ? tinted(stone, 0.8) : down(site.shop.paint, 0.9), tinted(stone, 0.7));
  if (near) {
    kit.box('trim', tinted(stone, 0.8), [x, 0, 0.12], [w + 0.2, 0.12, 0.34]);
    if (!arched && fine) kit.relief('trim', oak, [x, 2.4, 0.06], [w + 0.24, 0.14, 0.12]);
    else if (!arched) beam(kit, 'trim', oak, [x - w / 2 - 0.12, 2.4, x + w / 2 + 0.12, 2.54], 0, 0.12);
  }
  if (fine && !arched)
    for (const side of [-1, 1])
      beam(kit, 'trim', oak, [x + side * (w / 2 + 0.06) - 0.06, 0.05, x + side * (w / 2 + 0.06) + 0.06, 2.4], 0, 0.08);
  return hole;
}

const INSIDE: Record<Trade, Stock> = {
  cauldrons: 'sundries',
  brooms: 'sundries',
  books: 'books',
  bottles: 'pub',
  cages: 'sundries',
  hats: 'hats',
  sweets: 'tea',
  candles: 'sundries',
  globes: 'clocks',
  herbs: 'flowers',
};

const inside = ({ shop: { trade } }: Site): Inside => ({
  goods: conjured(trade),
  busy: trade === 'sweets',
  back: { stock: INSIDE[trade], light: 0.9 },
  lining: 0x6a4c36,
});

/** Less than `cut` in `groundFloor`: behind that the house is a solid block. */
const RECESS = 0.84;

function bowWindow(site: Site, x: number, w: number, out: number, slice: readonly [number, number]): Hole | undefined {
  const { kit, near, fine, shop } = site;
  const [sill, head] = [0.72, 2.32];
  const facets = fine ? 8 : near ? 5 : 3;
  const at = (i: number) => {
    const angle = Math.PI * (i / facets - 0.5);
    return [x + (Math.sin(angle) * w) / 2, Math.cos(angle) * out] as const;
  };
  const { paint, inside: picture } = shop;
  const lengths = Array.from({ length: facets }, (_, i) =>
    Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1])
  );
  const total = lengths.reduce((a, b) => a + b, 0);
  let gone = 0;
  for (let i = 0; i < facets; i++) {
    const [[x0, z0], [x1, z1]] = [at(i), at(i + 1)];
    const across = [x1 - x0, 0, z1 - z0] as const;
    const from = slice[0] + ((slice[1] - slice[0]) * gone) / total;
    gone += lengths[i];
    const to = slice[0] + ((slice[1] - slice[0]) * gone) / total;
    kit.sheet('trim', down(paint, 0.45), [x0, 0, z0], across, [0, sill, 0], paint);
    if (fine) kit.sheet('glass', 0xffffff, [x0, sill, z0], across, [0, head - sill, 0]);
    else
      kit.sheet('pane', 0xffffff, [x0, sill, z0], across, [0, head - sill, 0], 0xffffff, part(picture, from, 0, to, 1));
    kit.sheet('trim', paint, [x0, head, z0], across, [0, 0.16, 0], down(paint, 1.2));
    if (!fine) continue;
    if (i > 0) {
      kit.rod('trim', down(paint, 1.25), [x0, sill, z0], [x0, head, z0], 0.026);
      kit.rod('trim', down(paint, 0.7), [x0, 0.1, z0], [x0, sill, z0], 0.018);
    }
    for (const [y, r] of [
      [sill, 0.045],
      [0.14, 0.03],
      [head + 0.02, 0.035],
    ])
      kit.rod('trim', down(paint, 1.15), [x0, y, z0], [x1, y, z1], r);
    for (const t of [0.36, 0.7]) {
      const y = sill + (head - sill) * t;
      kit.rod('trim', down(paint, 1.2), [x0, y, z0], [x1, y, z1], 0.013);
    }
  }
  kit.shape(CONE, 'trim', 0x4d4c5c, [x, head + 0.16, 0], [w / 2 + 0.1, 0.32, out + 0.1]);
  kit.shape(DISC, 'trim', 0x17131c, [x, head + 0.159, 0], [w / 2 + 0.1, out + 0.1, 1], [Math.PI / 2, 0, 0]);
  if (!fine) return undefined;
  const hole = { x, y: sill, w: w - 0.24, h: head - sill };
  kit.shape(DISC, 'ware', 0x6a4c36, [x, sill, 0], [w / 2 - 0.02, out - 0.02, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'ware', 0x5a4030, [x, head, 0], [w / 2 - 0.02, out - 0.02, 1], [Math.PI / 2, 0, 0]);
  openShop(kit, hole, inside(site), { glass: 0, deep: RECESS, standsAt: out * 0.45, pane: false });
  return hole;
}

function shopWindow(site: Site, hole: Hole, depth: number, slice: readonly [number, number]) {
  const { kit, fine, shop, oak } = site;
  const z = -depth + 0.02;
  if (fine) openShop(kit, hole, inside(site), { glass: z, deep: RECESS + z });
  else kit.pane(part(shop.inside, slice[0], 0, slice[1], 1), hole.x, hole.y, z, hole.w, hole.h);
  reveal(kit, hole, depth, down(shop.paint, 0.9), oak);
  if (!fine) return;
  const bars = Math.round(hole.w / 0.42);
  for (let i = 1; i < bars; i++) {
    const x = hole.x + (i / bars - 0.5) * hole.w;
    beam(kit, 'trim', down(shop.paint, 1.2), [x - 0.022, hole.y, x + 0.022, hole.y + hole.h], z, 0.05);
  }
  for (const t of [0.36, 0.7])
    beam(
      kit,
      'trim',
      down(shop.paint, 1.2),
      [hole.x - hole.w / 2, hole.y + hole.h * t, hole.x + hole.w / 2, hole.y + hole.h * t + 0.04],
      z,
      0.05
    );
}

function groundFloor(site: Site, kind: Ground, first: Cladding, w: number, h: number, depth: number, side: 1 | -1) {
  const { kit, art, rng, near, fine, shop, stone, brick, oak, end: free } = site;
  const stony = kind === 'arches' || first === 'stone';
  const skinKind = stony ? 'stone' : kind === 'home' || first === 'brick' || kind === 'passage' ? 'brick' : 'boards';
  const skin = cladding({ ...site, plank: down(shop.paint, 1.9).getHex() }, skinKind, h, 0);
  const cut = 0.85;
  kit.box('wall', NIGHT, [0, 0, -(depth + cut) / 2], [w, h + LAP, depth - cut]);
  if (free)
    kit.at(free * (w / 2 + 0.01), 0, -(depth + cut) / 2, (free * Math.PI) / 2, () =>
      cladding(site, stony ? 'stone' : 'brick', h, 0)(-(depth - cut) / 2, 0, (depth - cut) / 2, h)
    );
  endWalls(kit, down(stony ? stone : brick, 0.6), w, h + LAP, cut);
  const holes: Hole[] = [];
  let goodsAt = -side * w * 0.3;
  if (kind === 'bow' || kind === 'passage') {
    const wide = kind === 'bow' ? Math.min(3, w - 2.3) : w - 2.5;
    const doorX = side * (w / 2 - 0.95);
    if (kind === 'passage') {
      const hole = { x: doorX, y: 0, w: 1.5, h: 2.45, arched: true };
      kit.pane(art.passage, doorX, 0, -cut + 0.02, 1.5, 2.45);
      reveal(kit, hole, cut, tinted(stone, 0.75), tinted(stone, 0.6));
      holes.push(hole);
    } else holes.push(doorway(site, doorX, 1.12, 0.6));
    const middle = -side * (w / 2 - wide / 2 - 0.35);
    const way = bowWindow(site, middle, wide, 0.5, [0, Math.min(1, wide / 3)]);
    if (way) holes.push(way);
    goodsAt = side * (w / 2 - 1.95);
  } else if (kind === 'twin-bows') {
    const wide = Math.min(2, (w - 1.9) / 2);
    holes.push(doorway(site, 0, 1.2, 0.6));
    for (const at of [-1, 1]) {
      const way = bowWindow(site, at * (0.72 + wide / 2), wide, 0.42, at < 0 ? [0, 0.5] : [0.5, 1]);
      if (way) holes.push(way);
    }
    goodsAt = side * (w / 2 - 0.4);
  } else if (kind === 'stall') {
    const doorX = side * (w / 2 - 0.95);
    holes.push(doorway(site, doorX, 1.12, 0.6));
    const window = { x: -side * 0.72, y: 0.85, w: w - 2.35, h: 1.6 };
    shopWindow(site, window, 0.3, [0, Math.min(1, window.w / 2.8)]);
    holes.push(window);
    if (near) {
      kit.box('trim', oak, [window.x, 0.74, 0.22], [window.w + 0.2, 0.08, 0.5]);
      kit.slab('trim', shop.paint, [window.x, 2.66, 0.44], [window.w + 0.1, 0.05, 0.95], [0.24, 0, 0]);
      for (const end of [-1, 1]) {
        const x = window.x + end * (window.w / 2 - 0.05);
        kit.rod('trim', IRON, [x, 2.5, 0.86], [x, 1.75, 0.03], 0.014);
        kit.box('trim', oak, [x, 0.04, 0.4], [0.08, 0.7, 0.08]);
      }
    }
  } else if (kind === 'arches') {
    const wide = Math.min(1.9, (w - 1.1) / 2);
    const windowX = -side * (w / 4);
    holes.push(doorway(site, side * (w / 4), Math.min(1.35, wide), 0.45, true));
    const window = { x: windowX, y: 0.55, w: wide, h: 2.05, arched: true };
    shopWindow(site, window, 0.4, [0, wide / 3]);
    holes.push(window);
  } else {
    holes.push(doorway(site, side * (w / 2 - 1), 1.1, 0.5));
    const window = { x: -side * 0.6, y: 0.95, w: LIGHT * 3, h: 1.25 };
    holes.push(window);
    casement({ ...site, fine: false }, window, true);
    if (fine) reveal(kit, window, 0.05, oak);
  }
  pierced(w, h, holes, skin);
  for (const hole of holes) {
    if (!hole.arched) continue;
    const foot = hole.y + hole.h - hole.w / 2;
    const at = [hole.x, foot, 0] as const;
    if (skinKind === 'stone')
      kit.shape(SPANDREL, 'cutout', stone, at, [hole.w, hole.w, 1], [0, 0, 0], part(art.rubble, 0, 0, 0.7, 0.35));
    else kit.shape(SPANDREL, 'wall', brick, at, [hole.w, hole.w, 1], [0, 0, 0], wallUv(0, 0, hole.w, hole.w / 2));
    if (!near) continue;
    kit.shape(ARCHIVOLT, 'trim', tinted(stone, 1), at, [hole.w, hole.w, 0.12]);
    if (fine) kit.shape(ARCH_INSIDE, 'trim', down(stone, 0.7), at, [hole.w, hole.w, 0.12]);
    for (const way of [-1, 1])
      kit.relief('trim', down(stone, 0.86), [hole.x + way * hole.w * 0.562, foot - 0.1, 0], [hole.w * 0.16, 0.1, 0.15]);
    kit.relief('trim', down(stone, 1.12), [hole.x, foot + hole.w * 0.47, 0], [0.17, hole.w * 0.19, 0.16]);
  }
  const boardW = Math.min(w - 0.7, 4);
  if (kind !== 'home') {
    kit.within(leaning([0, h - 0.6, 0.02], 0, 0, pickFloat(rng, -0.012, 0.012)), () => {
      if (near) beam(kit, 'trim', oak, [-boardW / 2 - 0.05, -0.05, boardW / 2 + 0.05, 0.51], 0, 0.08);
      kit.pane(shop.name, 0, 0, near ? 0.09 : 0.02, boardW, 0.46);
    });
  }
  if (!near) return;
  if (kind !== 'home') {
    hangingSign(kit, shop.sign, side * (w / 2 - 0.25), h - 0.05, 0.72, 0.82, IRON);
    kit.light({ colour: 0xffb260, intensity: 0.55, reach: 7.5, size: 1.4 }, [-side * 0.7, 1.7, 0.1]);
  }
  wallLantern(kit, -side * (w / 2 - 0.2), 2.75);
  if (fine) kit.stall((own) => pavementGoods(own, own.extra, shop.trade, goodsAt, art.boards), { plain: true });
  if (fine && kind !== 'bow') kit.pane(pickFrom(rng, art.notices), side * (w / 2 - 0.2), 1.35, 0.02, 0.26, 0.36);
}

export function crookedHouse(
  art: WizardArt,
  front: Front,
  shop: WizardShop,
  rng: Rng,
  fixed?: { floors: number }
): House {
  const seed = pickInt(rng, 1, 1_000_000);
  const floors = fixed?.floors ?? front.storeys.length;
  return {
    width: pickFloat(rng, ...front.width),
    depth: 8,
    floors,
    groundHeight: 3.3,
    floorHeight: 2.65,
    wall: 0xa8705e,
    wallTop: 0x6a4a4c,
    trim: OAK[0],
    roof: ROOF[0],
    windows: { every: 2, width: 1, height: 1.3, rise: 0.8 },
    dark: art.dark,
    lit: art.lit,
    casement: { panes: [4, 6], frame: 0x2c241f, head: 'none' },
    home: 0.6,
    top: 'flat',
    ground: () => undefined,
    ownEnd: true,
    build: (kit, { width, depth, groundHeight, floorHeight }, near, end) => {
      const own = makeRng(seed);
      const fine = kit.fine && near && within(kit, 33);
      const site: Site = {
        kit,
        art,
        rng: own,
        near,
        fine,
        oak: shade(pickFrom(own, OAK)),
        wash: pickFrom(own, WASH),
        brick: pickFrom(own, BRICK),
        stone: pickFrom(own, STONE),
        plank: pickFrom(own, BOARDS),
        scale: pickFrom(own, TILES),
        roof: pickFrom(own, ROOF),
        shop,
        end,
      };
      if (isDistant(kit)) {
        const kind = front.storeys[0];
        const plain = kind === 'brick' || kind === 'nogged';
        distantFront(kit, {
          width,
          depth,
          groundHeight,
          floorHeight,
          floors,
          wall: plain ? site.brick : down(site.wash, 0.6),
          skin: plain
            ? undefined
            : kind === 'stone'
              ? { cell: art.rubble, colour: site.stone }
              : { cell: kind === 'close' ? art.studs : art.braced, colour: site.wash },
          windows: [...art.lit, ...art.dark],
          door: pickFrom(own, art.doors),
          shop: shop.inside,
          sign: shop.name,
          trim: site.oak,
          top: front.roof === 'eaves' ? 'slope' : 'gable',
          roof: { cell: art.slate, colour: site.roof },
        });
        return;
      }
      const side = own() < 0.5 ? 1 : -1;
      const sway = fixed ? 0 : (own() < 0.5 ? 1 : -1) * front.lean * pickFloat(own, 0.6, 1);
      const street = (own: StreetKit, full: boolean) =>
        groundFloor(
          { ...site, kit: own, fine: full, rng: makeRng(seed + 1) },
          front.ground,
          front.storeys[0],
          width,
          groundHeight,
          depth,
          side
        );
      if (fine || !near) street(kit, fine);
      else onApproach(kit, street, { parts: 2, rooms: true });
      const foot = new THREE.Vector3(0, groundHeight, front.jetty);
      for (let i = 0; i < floors; i++) {
        const kind = front.storeys[i % front.storeys.length];
        const lean = sway * (i % 2 ? -0.45 : 1);
        const frame = leaning(
          [foot.x, foot.y, foot.z],
          lean,
          front.lean * 0.3,
          fixed ? 0 : pickFloat(own, -0.014, 0.014)
        );
        kit.within(frame, () =>
          storey(
            { ...site, rng: makeRng(seed + 2 + i) },
            kind,
            width,
            floorHeight,
            depth + foot.z,
            front.jetty,
            front.oriel === true && i === 0,
            i < floors - 1 ? LAP : 0
          )
        );
        foot.set(0, floorHeight, 0).applyMatrix4(frame);
        if (i < floors - 1) foot.z += front.jetty;
      }
      kit.within(leaning([foot.x, foot.y, foot.z], 0, 0, fixed ? 0 : pickFloat(own, -0.02, 0.02)), () =>
        roofOver({ ...site, rng: makeRng(seed + 9) }, front, width, depth)
      );
      if (!fine || own() > 0.3) return;
      kit.stall(
        (own) => ivy(own, art.ivy, { edge: (-side * width) / 2, way: side, height: groundHeight, jetty: front.jetty }),
        { plain: true }
      );
    },
  };
}

/** Call it with the frame's z pointing at the junction. */
export function turret(kit: StreetKit, art: WizardArt, rng: Rng, foot: number, height: number) {
  const sides = 8;
  const radius = 1.95;
  const each = 2 * radius * Math.tan(Math.PI / sides);
  const oak = shade(pickFrom(rng, OAK));
  const [wash, slates] = [pickFrom(rng, WASH), pickFrom(rng, ROOF)];
  const storeys = Math.max(1, Math.round((height - foot) / 2.65));
  const tall = (height + 0.7 - foot) / storeys;
  kit.at(0, 0, -0.55, 0, () => {
    kit.shape(CONE, 'solid', down(wash, 0.62), [0, foot + 0.02, 0], [radius * 1.02, -1.15, radius * 1.02]);
    for (let i = 0; i < sides; i++) {
      const yaw = (i / sides) * Math.PI * 2;
      if (Math.cos(yaw) < -0.3) continue;
      kit.at(0, 0, 0, yaw, () =>
        kit.at(0, 0, radius, 0, () => {
          kit.sheet('wall', NIGHT, [-each / 2, foot, -0.12], [each, 0, 0], [0, storeys * tall, 0]);
          for (let k = 0; k < storeys; k++) {
            const y = foot + k * tall;
            const hole = { x: 0, y: y + tall * 0.34, w: LIGHT * 2, h: tall * 0.48 };
            kit.sheet(
              'cutout',
              wash,
              [-each / 2, y, 0],
              [each, 0, 0],
              [0, tall, 0],
              down(wash, 0.72),
              part(art.daub, 0, 0, each / 2.6, 1)
            );
            const lit = rng() < 0.75;
            lights({ kit, rng }, { cells: lit ? art.lit : art.dark, count: 2, lit }, hole, 0.02);
            beam(kit, 'trim', oak, [-each / 2, y, each / 2, y + 0.2], 0, 0.1);
            beam(kit, 'trim', oak, [-0.62, hole.y - 0.1, 0.62, hole.y], 0, 0.12);
            beam(kit, 'trim', oak, [-0.62, hole.y + hole.h, 0.62, hole.y + hole.h + 0.1], 0, 0.09);
            if (kit.fine) {
              for (const x of [-0.58, 0, 0.58])
                beam(kit, 'trim', oak, [x - 0.04, hole.y, x + 0.04, hole.y + hole.h], 0, 0.07);
              for (const way of [-1, 1])
                kit.slab(
                  'trim',
                  oak,
                  [way * each * 0.24, y + tall * 0.19, 0.02],
                  [0.1, tall * 0.34, 0.05],
                  [0, 0, way * 0.75]
                );
            }
          }
          beam(kit, 'trim', oak, [-each / 2, foot + storeys * tall - 0.16, each / 2, foot + storeys * tall], 0, 0.12);
          kit.rod('trim', oak, [-each / 2, foot, 0], [-each / 2, foot + storeys * tall, 0], 0.09);
          kit.rod('trim', oak, [-each / 2, foot, 0.02], [0, foot - 1.1, -radius], 0.085);
          beam(kit, 'trim', oak, [-each / 2, foot - 0.12, each / 2, foot + 0.02], -0.1, 0.24);
          const eaves = foot + storeys * tall;
          const skirt = radius + 0.42;
          const wide = 2 * skirt * Math.tan(Math.PI / sides);
          const slope = (y: number, w: number, from: number, to: number, rise: number, shape: THREE.BufferGeometry) =>
            kit.shape(
              shape,
              'cutout',
              tinted(slates, 0.95 + y * 0.012),
              [0, y, from - radius],
              [w, Math.hypot(rise, from - to), 1],
              [-Math.atan2(from - to, rise), 0, 0],
              part(art.slate, 0, 0, w / 2.2, 1)
            );
          slope(eaves - 0.3, wide, skirt, skirt / 2, 1.75, TAPER);
          slope(eaves + 1.45, wide / 2, skirt / 2, 0, 3.1, TRIANGLE);
          kit.sheet('trim', down(oak, 0.4), [-wide / 2, eaves - 0.3, -0.1], [wide, 0, 0], [0, 0, 0.52]);
        })
      );
    }
    const tip = foot + storeys * tall + 4.5;
    kit.rod('trim', IRON, [0, tip - 0.3, 0], [0, tip + 1.3, 0], 0.035);
    kit.shape(BULB, 'trim', 0xb88a3c, [0, tip + 0.25, 0], [0.13, 0.16, 0.13]);
    kit.at(0, tip + 1, 0, 0.5, () => {
      kit.slab('trim', IRON, [0, 0, 0], [1.1, 0.04, 0.02]);
      kit.shape(TRIANGLE, 'trim', 0xb88a3c, [0.5, 0, 0.012], [0.3, 0.3, 1], [0, 0, -Math.PI / 2]);
      kit.shape(TRIANGLE, 'trim', 0xb88a3c, [0.5, 0, -0.012], [0.3, 0.3, 1], [0, Math.PI, Math.PI / 2]);
      kit.slab('trim', IRON, [-0.5, 0, 0], [0.24, 0.24, 0.02], [0, 0, 0.78]);
    });
    if (kit.fine) raven(kit, [0, tip + 1.3, 0], 0.4);
  });
}
