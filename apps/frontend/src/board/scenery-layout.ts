import { RIVER_PATH } from '../core/daily-case';
import { LANDMARK_NAMES } from '../core/map-data';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { makeRng } from '../three/rng';
import { at } from './geometry';
import { ARTWORK, type Artwork, terrace } from './landmark-art';
import type { Spot } from './pen';

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const SHEET: Box = { left: -10, right: 1210, top: -10, bottom: 862 };

const STOP_REACH = 16;
const TERRACE = { width: 44, height: 36 };
const LETTER = 6.2;

/** What a city is drawn from: its places' names, and the drawings of them. */
export interface CityDrawings {
  names: Readonly<Record<number, string>>;
  artwork: Readonly<Record<number, Artwork>>;
}

const LONDON: CityDrawings = { names: LANDMARK_NAMES, artwork: ARTWORK };

export const boxOf = ({ foot: [x, y], width, height }: Pick<Artwork, 'foot' | 'width' | 'height'>): Box => ({
  left: x - width / 2,
  right: x + width / 2,
  top: y - height,
  bottom: y,
});

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** How far a stop's disc reaches into a box, 0 when it is clear of it. */
const bite = (box: Box, node: number) => {
  const { x, y } = at(node);
  const away = Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
  return Math.max(0, STOP_REACH - away);
};
const crowding = (box: Box) => ALL_NODE_IDS.reduce((sum, node) => sum + bite(box, node), 0);

export function roomBeside(
  node: number,
  size: { width: number; height: number },
  taken: readonly Box[],
  name = LANDMARK_NAMES[node]
): Spot {
  const { x, y } = at(node);
  let best: Spot = [x, y];
  let least = Number.POSITIVE_INFINITY;
  for (let dy = -20; dy <= size.height + 20; dy += 4) {
    for (const dx of [0, 25, -25, 50, -50]) {
      const foot: Spot = [x + dx, y + dy];
      const box = boxOf({ foot, ...size });
      const cost =
        crowding(box) * 4 +
        taken.reduce((sum, other) => sum + overlap(box, other), 0) +
        overlap(box, nameBox(node, name)) +
        Math.hypot(dx, dy - size.height / 2) * 0.2;
      if (cost < least) [best, least] = [foot, cost];
    }
  }
  return best;
}

const nameBox = (node: number, name = ''): Box => {
  const { x, y } = at(node);
  const half = (name.length * LETTER) / 2;
  return { left: x - half, right: x + half, top: y + 17, bottom: y + 34 };
};

export interface Placed extends Artwork {
  node: number;
}

/** A drawing for every named place; one that nobody has drawn yet gets a terrace where there is room. */
export function placeLandmarks(named: readonly number[], { names, artwork }: CityDrawings = LONDON): Placed[] {
  const placed = named.flatMap((node) => (artwork[node] ? [{ node, ...artwork[node] }] : []));
  for (const node of named) {
    if (artwork[node]) continue;
    const foot = roomBeside(node, TERRACE, placed.map(boxOf), names[node]);
    placed.push({ node, ...TERRACE, foot, draw: terrace });
  }
  return placed.sort((a, b) => a.foot[1] - b.foot[1]);
}

export function riverAway(x: number, y: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 1; i < RIVER_PATH.length; i++) {
    const [ax, ay] = RIVER_PATH[i - 1];
    const [dx, dy] = [RIVER_PATH[i][0] - ax, RIVER_PATH[i][1] - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    nearest = Math.min(nearest, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return nearest;
}

export interface Bridge {
  x: number;
  y: number;
  turn: number;
}

export function bridgeOn(a: number, b: number): Bridge | null {
  const [from, to] = [at(a), at(b)];
  if (!ALL_EDGES.some((edge) => edge.a === Math.min(a, b) && edge.b === Math.max(a, b))) return null;
  const [rx, ry] = [to.x - from.x, to.y - from.y];
  for (let i = 1; i < RIVER_PATH.length; i++) {
    const [px, py] = RIVER_PATH[i - 1];
    const [qx, qy] = [RIVER_PATH[i][0] - px, RIVER_PATH[i][1] - py];
    const cross = rx * qy - ry * qx;
    if (cross === 0) continue;
    const along = ((px - from.x) * qy - (py - from.y) * qx) / cross;
    const down = ((px - from.x) * ry - (py - from.y) * rx) / cross;
    if (along < 0 || along > 1 || down < 0 || down > 1) continue;
    return { x: from.x + rx * along, y: from.y + ry * along, turn: (Math.atan2(ry, rx) * 180) / Math.PI };
  }
  return null;
}

const CROSSINGS: readonly Spot[] = [
  [182, 195],
  [168, 184],
  [141, 142],
  [86, 116],
  [107, 119],
];
export const BRIDGES: readonly Bridge[] = CROSSINGS.flatMap(([a, b]) => bridgeOn(a, b) ?? []);

export type Filler = { kind: 'house' | 'tree'; x: number; y: number; size: number };

const inside = (box: Box, x: number, y: number) => x > box.left && x < box.right && y > box.top && y < box.bottom;

export function fillTown(taken: readonly Box[], parks: readonly Box[], called = LONDON.names, seed = 1896): Filler[] {
  const random = makeRng(seed);
  const names = Object.entries(called).map(([id, name]) => nameBox(Number(id), name));
  const busy = [...taken, ...names];
  const town: Filler[] = [];
  for (let gy = 25; gy < 850; gy += 25) {
    for (let gx = 0; gx <= 1200; gx += 25) {
      const [roll, slip, lift] = [random(), random(), random()];
      const green = parks.some((park) => inside(park, gx, gy));
      const kind = green || roll < 0.18 ? 'tree' : 'house';
      if (roll > (green ? 0.46 : 0.62)) continue;
      const size = kind === 'tree' ? 11 + lift * 5 : 17 + lift * 4;
      const [x, y] = [gx + (slip - 0.5) * 5, gy + size / 2];
      const box = { left: x - size / 2, right: x + size / 2, top: y - size, bottom: y };
      if (crowding(box) > 0 || riverAway(x, y - size / 2) < 38) continue;
      if (busy.some((other) => overlap(box, other) > 0)) continue;
      busy.push(box);
      town.push({ kind, x, y, size });
    }
  }
  return town;
}
