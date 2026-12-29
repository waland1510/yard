import { awning } from './awnings';
import { ARCHIVOLT, beam, DISC, HALF_DRUM, type Hole, ledge, reveal } from './front-shapes';
import { bronzeLeaves } from './panem-houses-doors';
import {
  BRONZE,
  CREAM,
  casement,
  down,
  eagle,
  GOLD,
  GRANITE,
  granitePlinth,
  METAL,
  masonry,
  pilaster,
  type Site,
} from './panem-houses-parts';
import { showcase, showcaseDepth } from './panem-houses-showcase';
import { bistroSet, sconce } from './panem-street-pieces';
import { lit, type StreetKit } from './street-kit';
import { endWalls } from './theme-houses';

export type Ground = 'salon' | 'arcade' | 'portal' | 'bowfront' | 'cafe' | 'theatre';

interface Plot {
  w: number;
  h: number;
  depth: number;
  side: 1 | -1;
  /** Room on the pavement for tables. */
  setback: boolean;
}

const MARQUEE = 1.3;

function bulbs(kit: StreetKit, y: number, z: number, w: number) {
  const count = Math.round(w / 0.36);
  for (let i = 0; i < count; i++)
    kit.shape(
      DISC,
      'glow',
      lit(0xffe2a0, 2.2),
      [((i + 0.5) / count - 0.5) * w, y, z],
      [0.055, 0.055, 1],
      [Math.PI / 2, 0, 0]
    );
}

/** A thin black slab hung over the pavement, edged with gold and lit from below. */
function marquee({ kit, near, fine }: Site, x: number, y: number, w: number, out = MARQUEE) {
  if (!near) return;
  kit.at(x, 0, 0, 0, () => {
    ledge(kit, GRANITE, [0, y, 0], [w, 0.2, out]);
    for (const [low, grow] of [
      [0.015, 0.03],
      [0.16, 0.05],
    ])
      kit.relief(METAL, GOLD, [0, y + low, out / 2], [w + grow, 0.045, out + grow]);
    if (!fine) return;
    bulbs(kit, y - 0.01, out - 0.16, w - 0.1);
    bulbs(kit, y - 0.01, out - 0.6, w - 0.1);
    for (const side of [-1, 1])
      kit.rod(METAL, GOLD, [side * (w / 2 - 0.2), y + 0.2, out - 0.15], [side * (w / 2 - 0.2), y + 1, 0.02], 0.018);
  });
}

function board({ kit, shop, near }: Site, y: number, width: number, x = 0, z = 0.1) {
  const high = Math.min(0.66, width * 0.16);
  if (near) {
    kit.relief('trim', GRANITE, [x, y - 0.05, z / 2], [width + 0.12, high + 0.1, z]);
    kit.relief(METAL, GOLD, [x, y + high + 0.03, z / 2], [width + 0.18, 0.04, z + 0.06]);
    kit.relief(METAL, GOLD, [x, y - 0.09, z / 2], [width + 0.18, 0.04, z + 0.06]);
  }
  kit.pane(shop.sign, x, y, z + 0.015, width, high);
}

function doorway(site: Site, x: number, wide: number, tall: number, back: number, arched = false): Hole {
  const { kit, art, rng, near, fine, wall } = site;
  const hole = { x, y: 0.08, w: wide, h: tall, arched };
  const pick = Math.floor(rng() * art.doors.length);
  if (fine) bronzeLeaves(kit, hole, 0.01 - back, art.doors, pick);
  else kit.pane(art.doors[pick], x, 0.08, 0.04, wide, tall);
  if (fine) reveal(kit, hole, back, down(wall, 0.72), GRANITE);
  if (near) kit.box('trim', GRANITE, [x, 0, 0.16], [wide + 0.4, 0.09, 0.5]);
  return hole;
}

type Floor = (site: Site, plot: Plot, cut: number) => Hole[];

const salon: Floor = (site, { w, side }, cut) => {
  const { kit, near } = site;
  const doorX = side * (w / 2 - 1.15);
  const glass = { x: -side * 0.66, y: 0.52, w: w - 2.9, h: 2.36 };
  showcase(site, glass, cut);
  const holes = [doorway(site, doorX, 1.12, 2.8, cut), glass];
  marquee(site, -side * 0.66, 3.02, w - 2.6);
  board(site, 3.46, Math.min(w - 1.5, 4.1));
  for (const end of [-1, 1]) pilaster(site, end * (w / 2 - 0.26), 0, 0.4, 3.95, 0.24);
  if (near) kit.relief(METAL, GOLD, [doorX, 2.96, 0.04], [1.3, 0.07, 0.12]);
  return holes;
};

const arcade: Floor = (site, { w, h }, cut) => {
  const { kit, near, fine, wall } = site;
  const wide = Math.min(1.62, w / 3 - 0.42);
  const holes = [-1, 0, 1].map((i) => ({ x: (i * (w - 0.3)) / 3, y: 0.06, w: wide, h: 3, arched: true }));
  for (const hole of holes) {
    if (hole.x) showcase(site, { ...hole, arched: false }, cut, { lined: 0.3 });
    else doorway(site, 0, wide, 3, cut, true);
    if (!fine) continue;
    if (hole.x) reveal(kit, { ...hole, y: 0 }, 0.3, down(wall, 0.8), GRANITE);
    kit.shape(ARCHIVOLT, 'trim', CREAM, [hole.x, hole.y + hole.h - wide / 2, 0], [wide, wide, 0.12]);
    kit.relief(METAL, GOLD, [hole.x, hole.y + hole.h - 0.06, 0.08], [0.24, 0.42, 0.18]);
  }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) pilaster(site, (i * (w - 0.42)) / 3, 0, 0.3, 2.2, 0.2);
  board(site, h - 0.84, Math.min(w - 1.2, 3.7));
  if (near) ledge(kit, CREAM, [0, h - 1, 0], [w, 0.09, 0.14]);
  return holes;
};

const portal: Floor = (site, { w, h }, cut) => {
  const { kit, art, near, fine } = site;
  const door = doorway(site, 0, 1.5, 3.02, cut);
  const windows = [-1, 1].map((end) => ({ x: end * (w / 2 - 1.05), y: 0.98, w: 1, h: 2.02 }));
  for (const hole of windows) {
    casement(site, hole, 0.32, 'stepped', [2, 4]);
    if (near) kit.relief('trim', site.marble, [hole.x, 0.54, 0.03], [1.2, 0.34, 0.06]);
  }
  if (!near) return [door, ...windows];
  for (const [i, [edge, out, colour]] of (
    [
      [1.07, 0.12, CREAM],
      [0.93, 0.24, GRANITE],
      [0.82, 0.28, GOLD],
    ] as const
  ).entries()) {
    const layer = colour === GOLD ? METAL : 'trim';
    const [inner, head] = [0.79 - i * 0.01, 3.12 - i * 0.01];
    for (const end of [-1, 1])
      kit.relief(layer, colour, [(end * (inner + edge)) / 2, 0, out / 2], [edge - inner, head, out]);
    kit.relief(layer, colour, [0, head, out / 2], [edge * 2, edge + 2.33 - head, out]);
  }
  kit.sheet('cutout', 0xffffff, [-1, 3.4, 0.1], [2, 0, 0], [0, 0.78, 0], 0xffffff, art.sunburst);
  for (const end of [-1, 1]) sconce(site, end * 1.42, 2.15);
  kit.box('trim', CREAM, [0, 0, 0.475], [3, 0.095, 0.95]);
  kit.box('trim', CREAM, [0, 0.095, 0.33], [2.5, 0.085, 0.66]);
  if (fine) kit.sheet('trim', CREAM, [-0.75, 0.18, 0.01], [1.5, 0, 0], [0, 0, -cut - 0.01]);
  if (fine) eagle(kit, [0, h - 0.72, 0.42], 0.72);
  if (fine) kit.box('trim', CREAM, [0, h - 0.86, 0.3], [0.9, 0.12, 0.5]);
  return [door, ...windows];
};

/** Two round showcases, one each side of the door. */
const bowfront: Floor = (site, { w }, cut) => {
  const { kit, shop, near, fine } = site;
  const holes = [doorway(site, 0, 1.2, 2.75, cut)];
  for (const end of [-1, 1]) {
    const x = end * (w / 4 + 0.34);
    const [half, out] = [w / 4 - 0.5, 0.78];
    kit.shape(HALF_DRUM, 'trim', GRANITE, [x, 0, 0], [half, 0.6, out]);
    if (showcaseDepth(site)) {
      const hole = { x, y: 0.6, w: half * 1.84, h: 2.1 };
      kit.shape(HALF_DRUM, 'glass', 0xffffff, [x, 0.6, 0], [half * 0.97, 2.1, out * 0.97]);
      kit.shape(DISC, 'ware', GRANITE, [x, 0.612, 0], [half * 0.96, out * 0.96, 1], [-Math.PI / 2, 0, 0]);
      showcase(site, hole, cut, { bow: out });
      holes.push(hole);
    } else kit.shape(HALF_DRUM, 'pane', 0xffffff, [x, 0.6, 0], [half * 0.97, 2.1, out * 0.97], [0, 0, 0], shop.window);
    kit.shape(HALF_DRUM, 'trim', shop.paint, [x, 2.7, 0], [half + 0.03, 0.24, out + 0.03]);
    if (!near) continue;
    for (const y of [0.55, 2.68, 2.92]) {
      kit.shape(HALF_DRUM, METAL, GOLD, [x, y, 0], [half + 0.06, 0.05, out + 0.06]);
      kit.shape(DISC, METAL, GOLD, [x, y + 0.05, 0], [half + 0.06, out + 0.06, 1], [-Math.PI / 2, 0, 0]);
    }
    if (!fine) continue;
    for (let i = 0; i <= 6; i++) {
      const turn = Math.PI * (i / 6 - 0.5);
      const at = [x + Math.sin(turn) * half, Math.cos(turn) * out] as const;
      kit.rod(METAL, GOLD, [at[0], 0.6, at[1]], [at[0], 2.7, at[1]], 0.026);
    }
    kit.shape(HALF_DRUM, 'trim', GRANITE, [x, 2.97, 0], [half * 0.7, 0.16, out * 0.7]);
  }
  board(site, 3.28, Math.min(w - 1, 4.2));
  for (const end of [-1, 1]) pilaster(site, end * (w / 2 - 0.2), 0, 0.3, 3.95, 0.16);
  return holes;
};

const cafe: Floor = (site, { w, side, setback }, cut) => {
  const { kit, shop, near, fine } = site;
  const doorX = side * (w / 2 - 1.05);
  const glass = { x: -side * 0.7, y: 0.5, w: w - 2.7, h: 2.2 };
  showcase(site, glass, cut);
  const holes = [doorway(site, doorX, 1.1, 2.6, cut), glass];
  board(site, 3.3, Math.min(w - 1, 4.2));
  if (near) awning(kit, shop.stripe, -side * 0.7, 2.34, w - 2.4, GRANITE);
  if (near && setback) for (const x of [-side * (w / 2 - 1.2), -side * 0.3]) bistroSet(kit, x, 0.86, shop.paint);
  if (fine) sconce(site, side * (w / 2 - 0.26), 2.2, 0.8);
  return holes;
};

/** Tonight's show, seen from a marquee with too many bulbs. */
const theatre: Floor = (site, { w }, cut) => {
  const { kit, art, near, fine } = site;
  const wide = 2;
  const door = doorway(site, 0, wide, 2.7, cut);
  const [screenW, screenH] = [Math.min(1.5, w / 2 - 1.42), 1.9];
  for (const end of [-1, 1]) {
    const x = end * (w / 4 + 0.56);
    if (near) kit.relief(METAL, GOLD, [x, 0.62, 0.05], [screenW + 0.14, screenH + 0.14, 0.1]);
    kit.pane(art.posters[end > 0 ? 0 : 1], x, 0.69, 0.115, screenW, screenH);
  }
  if (!near) {
    board(site, 3.2, w - 1.2);
    return [door];
  }
  const [reach, deep, y] = [w - 1.1, 1.35, 3.02];
  ledge(kit, GRANITE, [0, y, 0], [reach, 0.86, deep]);
  kit.pane(site.shop.sign, 0, y + 0.1, deep + 0.02, reach - 0.3, 0.66);
  for (const level of [y - 0.03, y + 0.83])
    kit.box(METAL, GOLD, [0, level, deep / 2], [reach + 0.08, 0.07, deep + 0.08]);
  for (const z of fine ? [0.3, 0.7, 1.1] : [0.7]) bulbs(kit, y - 0.035, z, reach - 0.2);
  if (fine) {
    const count = Math.round(reach / 0.3);
    for (let i = 0; i <= count; i++)
      for (const level of [y + 0.055, y + 0.8])
        kit.shape(
          DISC,
          i % 2 ? 'beat' : 'offbeat',
          lit(0xffd98a, 2.4),
          [(i / count - 0.5) * (reach - 0.08), level, deep + 0.05],
          [0.035, 0.035, 1]
        );
    eagle(kit, [0, y + 0.92, deep - 0.35], 0.8);
    for (const end of [-1, 1]) kit.relief(METAL, BRONZE, [end * 1.12, 0, 0.06], [0.1, 2.9, 0.12]);
  }
  return [door];
};

const FLOORS: Record<Ground, Floor> = { salon, arcade, portal, bowfront, cafe, theatre };

export function groundFloor(site: Site, kind: Ground, plot: Plot) {
  const { kit, near, fine, wall } = site;
  const { w, h, depth } = plot;
  const deep = showcaseDepth(site);
  const cut = fine ? 0.55 : 0.01;
  const body = Math.max(cut, deep);
  kit.box('wall', down(wall, 0.86), [0, 0, -(depth + body) / 2], [w, h, depth - body]);
  if (fine) {
    endWalls(kit, down(wall, 0.8), w, h, body);
    kit.sheet('wall', down(wall, 0.5), [-w / 2, h - 0.02, 0], [w, 0, 0], [0, 0, -body]);
  }
  const holes = FLOORS[kind](site, plot, cut);
  masonry(site, w, h, fine ? holes : []);
  granitePlinth(site, w, holes);
  ledge(kit, CREAM, [0, h - 0.16, 0], [w, 0.2, near ? 0.3 : 0.16]);
  if (near) beam(kit, METAL, GOLD, [-w / 2, h + 0.04, w / 2, h + 0.08], 0, 0.27);
}
