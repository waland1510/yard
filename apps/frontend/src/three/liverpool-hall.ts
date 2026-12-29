import { ledge, made } from './front-shapes';
import type { LiverpoolArt } from './liverpool-art';
import { trackBeds } from './liverpool-beds';
import {
  aisleWall,
  concourse,
  farWindow,
  GALLERY,
  HAZE,
  IRON,
  plainConcourse,
  seen,
  waitingRoom,
} from './liverpool-concourse';
import { BRICK, CREAM, GABLE } from './liverpool-front';
import { liverpoolTracks, TRACK } from './liverpool-trains';
import { INDOORS, type SetKit } from './set-kit';
import { stationFlank } from './station-flank';
import { castColumn, FLAGS, luggage, platformLamp } from './station-platform';
import { framedPrint } from './station-posters';
import { castBin, slattedBench } from './street-furniture';
import { type Layer, lit, type Point, type Shade, type StreetKit, tinted } from './street-kit';
import { shedRoof } from './train-shed';

export const DECK = { y: 0.92, front: -23.4, back: -47.9 };
const HALL = -28;
const PAVILION = -26.6;
const HALF = 9.92;
const AISLE = 17.4;
/** The last houses of two streets reach this far in through the outer walls. */
const INNER = 15.85;
const WALL = DECK.back + 0.3;
const LODGE = -35.5;

function deckEdge(kit: StreetKit, side: number) {
  const [from, to] = [DECK.front, PAVILION];
  kit.box('trim', 0x9c9080, [side * HALF, DECK.y - 0.1, (from + to) / 2], [0.12, 0.1, from - to]);
  if (!kit.fine) return;
  const x = side * (HALF - 0.12);
  for (const y of [DECK.y + 0.145, DECK.y + 1]) kit.rod('iron', IRON, [x, y, from - 0.12], [x, y, to], 0.028);
  const bars = 20;
  for (let i = 0; i <= bars; i++) {
    const z = from - 0.12 + (i / bars) * (to - from + 0.12);
    const post = i % bars === 0;
    kit.rod('iron', IRON, [x, DECK.y, z], [x, DECK.y + (post ? 1.16 : 1), z], post ? 0.034 : 0.012);
    if (post) kit.ball('iron', 0xb0873f, [x, DECK.y + 1.2, z], [0.055, 0.06, 0.055]);
  }
}

function steps(kit: StreetKit) {
  const stone = 0x9c9080;
  for (let i = 0; i < 6; i++) {
    const front = -21.3 - i * 0.36;
    // Narrower at the foot, to leave a way between the steps and the bus stop.
    const wide = (HALF - 1.92 + i * 0.36) * 2;
    const depth = front - DECK.front + 0.5;
    kit.box('trim', tinted(stone, 0.86 + i * 0.03), [0, 0.02 + i * 0.15, front - depth / 2], [wide, 0.15, depth]);
    if (kit.fine) kit.box('trim', 0xb59a3c, [0, 0.171 + i * 0.15, front - 0.05], [wide, 0.004, 0.05]);
  }
}

function deck(kit: StreetKit) {
  const deep = DECK.front - DECK.back;
  kit.box('trim', 0x75695c, [0, 0, DECK.front - deep / 2], [HALF * 2, DECK.y - 0.01, deep]);
  for (const side of [-1, 1]) deckEdge(kit, side);
  kit.floor('trim', 0x8f8577, -HALF, HALL, HALF, DECK.front, DECK.y);
  if (kit.fine) flags(kit);
  else
    kit.sheet(
      INDOORS,
      seen(0.36, 0.25, 0.16, 0),
      [-INNER, DECK.y, HALL],
      [INNER * 2, 0, 0],
      [0, 0, DECK.back - HALL],
      HAZE
    );
}

function flags(kit: StreetKit) {
  const lay = (x0: number, x1: number, near: number, columns: number, rows: number) => {
    const [wide, deep] = [(x1 - x0) / columns, (near - WALL) / rows];
    for (let i = 0; i < columns * rows; i++) {
      const [column, row] = [i % columns, Math.floor(i / columns)];
      const tone = 0.86 + ((column * 5 + row * 3) % 7) * 0.035 - ((column + row) % 2) * 0.1;
      const [x, z] = [x0 + column * wide, near - row * deep];
      kit.floor('trim', tinted(FLAGS, tone), x, z - deep, x + wide, z, DECK.y);
    }
  };
  lay(-9.8, 9.8, HALL, 12, 12);
  for (const side of [-1, 1]) lay(side < 0 ? -INNER : 9.8, side < 0 ? -9.8 : INNER, LODGE, 5, 8);
}

function plainAisles(kit: StreetKit, { fronts, posters, waiting }: LiverpoolArt) {
  const iron: Shade = seen(0.035, 0.055, 0.05, 0.1);
  for (const side of [-1, 1]) {
    const run = 28.3 + DECK.back;
    const from = side < 0 ? -28.3 : DECK.back;
    const wall = (x: number, y: number, h: number, low: Shade, high: Shade) =>
      kit.sheet(INDOORS, low, [side * x, y, from], [0, 0, side < 0 ? run : -run], [0, h, 0], high);
    wall(INNER, DECK.y, 7.9, seen(0.26, 0.13, 0.08, 0.2), seen(0.1, 0.06, 0.05, 0.3));
    wall(9.62, 8.2, 1.2, seen(0.1, 0.09, 0.07, 0.1), seen(0.05, 0.05, 0.045, 0.1));
    kit.sheet(
      INDOORS,
      HAZE,
      [side < 0 ? -INNER : 9.6, 8.8, DECK.back],
      [INNER - 9.6, 0, 0],
      [0, 0, -run],
      seen(0.12, 0.09, 0.08, 0.3)
    );
    kit.sheet(
      INDOORS,
      seen(0.2, 0.1, 0.065, 0.1),
      [side < 0 ? -9.8 : INNER, DECK.y, LODGE],
      [9.8 - INNER, 0, 0],
      [0, 7.9, 0],
      seen(0.1, 0.06, 0.05, 0.3)
    );
    // The trains cross this row between the second column and the last.
    for (const z of [-29.4, -33.4, -45.9]) {
      const x = side * 9.6;
      kit.rod(INDOORS, iron, [x, DECK.y, z], [x, 8.3, z], 0.15);
      kit.post(INDOORS, seen(0.5, 0.38, 0.2, 0.2), [x, 7.1, z], 0.24, 0.15);
      for (const end of [-1, 1]) kit.rod(INDOORS, iron, [x, 7, z], [x, 8.35, z + end * 1.35], 0.045);
    }
    kit.ball(INDOORS, lit(0xffd49a, 4.2), [side * 13.2, 7.7, -45.9], [0.5, 0.06, 0.12]);
    kit.at((side * (9.8 + INNER)) / 2, DECK.y, LODGE - 0.03, Math.PI, () => {
      kit.pane(fronts[0], 0, 0, 0, 3.2, 3.14);
      kit.pane(waiting, 0, 3.5, 0, 3.9, 0.53);
      for (const end of [-1, 1]) kit.pane(posters[end + 1], end * 2.3, 1, 0, 1, 1.45);
    });
    for (const [i, z] of [-30.1, -32.3, -38, -40.5, -43].entries()) {
      const [x, high] = [i < 2 ? 9.86 : INNER - 0.04, 1.65];
      kit.at(side * x, DECK.y, z, (-side * Math.PI) / 2, () => kit.pane(posters[i % 3], 0, 1.3, 0, 1.14, high));
    }
  }
}

function aisles(set: SetKit, art: LiverpoolArt) {
  const { kit } = set;
  const [height, long, middle] = [7.9, LODGE - WALL, (LODGE + WALL) / 2];
  const [near, far] = [9.72, INNER];
  const lamp = (near + far) / 2;
  for (const side of [-1, 1]) {
    kit.at(side * INNER, DECK.y, middle, (-side * Math.PI) / 2, () => aisleWall(kit, art.posters, long, height));
    kit.at(side * lamp, DECK.y, LODGE, Math.PI, () => waitingRoom(set, art, far - near, height, side));
    kit.sheet(
      INDOORS,
      seen(0.17, 0.12, 0.1, 0.2),
      [side < 0 ? -far : near, DECK.y + height, WALL],
      [far - near, 0, 0],
      [0, 0, long],
      seen(0.22, 0.16, 0.12, 0.1)
    );
    const x = side * 9.62;
    kit.box('iron', IRON, [x, 8.24, middle], [0.16, 1.1, long]);
    for (const y of [8.18, 9.28]) kit.box('iron', IRON, [x, y, middle], [0.42, 0.08, long]);
    for (let i = 1; i < 12; i++) kit.box('iron', IRON, [x, 8.26, WALL + (i / 12) * long], [0.3, 1.02, 0.06]);
    for (let i = 1; i <= 3; i++) {
      const z = WALL + (i / 4) * long;
      kit.box('iron', IRON, [side * lamp, 8.52, z], [far - near, 0.28, 0.16]);
      kit.rod('iron', IRON, [side * lamp, 6.9, z], [side * lamp, 8.52, z], 0.02);
      kit.box('iron', IRON, [side * lamp, 6.84, z], [0.5, 0.1, 0.5]);
      kit.ball('glow', lit(0xffd49a, 3.4), [side * lamp, 6.76, z], [0.17, 0.12, 0.17]);
    }
    kit.light({ colour: 0xffc27a, intensity: 1.1, reach: 11, size: 0.5 }, [side * lamp, 6.4, middle]);
    castColumn(kit, IRON, [x, DECK.y, -45.9], 7.32);
    kit.at(side * 9.86, DECK.y, -31.2, (-side * Math.PI) / 2, () => lodgeSide(kit, art));
  }
}

function lodgeSide(kit: StreetKit, { posters }: LiverpoolArt) {
  const long = 6.6;
  kit.relief('trim', 0x857662, [0, 0, 0.03], [long, 0.42, 0.06]);
  for (const y of [1.18, 3.3]) ledge(kit, CREAM, [0, y, 0], [long, 0.1, 0.08]);
  for (const [i, x] of [-2.2, 0, 2.2].entries()) framedPrint(kit, posters[i], x, 1.48, 1.14, 0x4a3324);
  for (const x of [-1.1, 1.1]) {
    kit.rod('iron', IRON, [x, 3.05, 0], [x, 3.05, 0.3], 0.02);
    kit.ball('glow', lit(0xffd49a, 3.4), [x, 2.9, 0.3], [0.1, 0.12, 0.1]);
  }
  kit.light({ colour: 0xffc27a, intensity: 0.45, reach: 6, size: 0.4 }, [0, 2.9, 0.8]);
}

function outside(kit: StreetKit) {
  const [x, z, height] = [AISLE + 0.2, HALL + 0.1, 9.9];
  for (const side of [-1, 1] as const) {
    kit.box('wall', BRICK, [side * (x - 0.9), 0, z - 0.2], [1.8, height, 0.4]);
    stationFlank(kit, { from: [side * x, z], side, length: 14.4, height, brick: BRICK, stone: CREAM, iron: IRON });
  }
}

export const ISLAND = { ramp: -31.1, nose: -32.6, tail: -42.6, foot: -43.9, high: 0.4, top: DECK.y + 0.4 };
export const LANDING = DECK.y + GALLERY.y + 0.2;

const reachAt = (z: number) => TRACK.x + (TRACK.z - z) * Math.tan(TRACK.turn) - (1.775 + 0.24) / Math.cos(TRACK.turn);

function island(kit: StreetKit, art: LiverpoolArt) {
  const { ramp, nose, tail, foot, high, top } = ISLAND;
  const heightAt = (z: number) => (z > nose || z < tail ? DECK.y + 0.005 : top);
  const strip = (
    colour: Shade,
    near: number,
    far: number,
    from: (z: number) => number,
    to: (z: number) => number,
    lift = 0
  ) =>
    kit.ground('trim', colour, [
      [from(near), heightAt(near) + lift, near],
      [to(near), heightAt(near) + lift, near],
      [to(far), heightAt(far) + lift, far],
      [from(far), heightAt(far) + lift, far],
    ]);
  const rows = 9;
  for (let i = 0; i < rows; i++) {
    const [near, far] = [i, i + 1].map((k) => nose + (k / rows) * (tail - nose));
    strip(tinted(FLAGS, 0.92 + ((i * 3) % 5) * 0.04), near, far, (z) => -reachAt(z), reachAt);
  }
  for (const [near, far] of [
    [ramp, nose],
    [tail, foot],
  ])
    strip(tinted(FLAGS, 0.82), near, far, (z) => -reachAt(z), reachAt);
  for (const side of [-1, 1]) {
    const line = (colour: number, inner: number, outer: number, lift: number) => {
      const [a, b] = side < 0 ? [outer, inner] : [inner, outer];
      const at = (off: number) => (z: number) => side * (reachAt(z) - off);
      for (const [near, far] of [
        [ramp, nose],
        [nose, tail],
        [tail, foot],
      ])
        strip(colour, near, far, at(a), at(b), lift);
    };
    line(0xd8d0bf, 0.34, 0, 0.006);
    line(0xd9a12a, 0.62, 0.5, 0.008);
    const run = side < 0 ? [nose, tail] : [tail, nose];
    const [x0, x1] = run.map((z) => side * reachAt(z));
    kit.sheet('trim', 0x5d554b, [x0, DECK.y, run[0]], [x1 - x0, 0, run[1] - run[0]], [0, high, 0], 0x8b8172);
    for (const [low, up] of [
      [ramp, nose],
      [foot, tail],
    ])
      wedge(kit, [side * reachAt(low), DECK.y, low], [side * reachAt(up), DECK.y, up], high);
  }
  for (const [i, z] of [-34.2, -37.6, -41].entries())
    platformLamp(kit, IRON, [0, top, z], i ? undefined : art.platforms);
  for (const [x, z, yaw] of [
    [-1.3, -35.9, -Math.PI / 2],
    [1.3, -35.9, Math.PI / 2],
    [-2.6, -39.3, -Math.PI / 2],
    [2.6, -39.3, Math.PI / 2],
  ])
    kit.at(x, top, z, yaw, () => slattedBench(kit, 0, 0, 0x6d4a30));
  kit.at(0, top, 0, 0, () => castBin(kit, 0, -39.3));
  luggage(kit, IRON, [-4.3, top, -40.9], 0.5);
}

function wedge(kit: StreetKit, low: Point, foot: Point, high: number, layer: Layer = 'trim', colour: Shade = 0x5d554b) {
  const tip: Point = [foot[0], foot[1] + high, foot[2]];
  const facesOut = (low[2] - foot[2]) * low[0] > 0;
  const side = made([facesOut ? [low, foot, tip, tip] : [foot, low, tip, tip]], ([, y, z]) => [z, y]);
  kit.shape(side, layer, colour, [0, 0, 0], [1, 1, 1]);
  side.dispose();
}

function plainPlatform(kit: StreetKit) {
  const { ramp, nose: near, tail: far, foot, high, top } = ISLAND;
  const half = 2.62;
  const run = far - near;
  const slope = seen(0.5, 0.42, 0.34, 0);
  kit.sheet(INDOORS, slope, [-half, DECK.y, ramp], [half * 2, 0, 0], [0, high, near - ramp]);
  kit.sheet(INDOORS, slope, [-half, top, far], [half * 2, 0, 0], [0, -high, foot - far]);
  kit.sheet(INDOORS, seen(0.44, 0.33, 0.22, 0), [-half, top, near], [half * 2, 0, 0], [0, 0, run], HAZE);
  for (const side of [-1, 1]) {
    kit.sheet(
      INDOORS,
      seen(0.8, 0.72, 0.6, 0),
      [side * (half - 0.09) - 0.09, top + 0.01, near],
      [0.18, 0, 0],
      [0, 0, run],
      HAZE
    );
    const from = side < 0 ? near : far;
    kit.sheet(
      INDOORS,
      seen(0.3, 0.24, 0.18, 0),
      [side * half, DECK.y, from],
      [0, 0, side < 0 ? run : -run],
      [0, high, 0]
    );
    for (const [low, up] of [
      [ramp, near],
      [foot, far],
    ])
      wedge(kit, [side * half, DECK.y, low], [side * half, DECK.y, up], high, INDOORS, seen(0.3, 0.24, 0.18, 0));
  }
  const iron = seen(0.035, 0.055, 0.05, 0);
  for (const z of [-34.2, -37.6, -41]) {
    kit.rod(INDOORS, iron, [0, top, z], [0, 7.6, z], 0.1);
    for (const side of [-1, 1]) {
      kit.rod(INDOORS, iron, [0, 5.2, z], [side * 0.8, 5.6, z], 0.04);
      kit.ball(INDOORS, lit(0xffd49a, 4), [side * 0.8, 5.4, z], [0.17, 0.2, 0.17]);
    }
  }
}

export function liverpoolHall({ kit }: SetKit, inside: SetKit, art: LiverpoolArt) {
  const { radius, spring } = GABLE;
  const { kit: hall } = inside;
  shedRoof(hall, { x: 0, spring, radius: radius - 0.24, length: 20, from: -28.1, dim: 0.42 });
  steps(kit);
  deck(hall);
  farWindow(hall, WALL);
  liverpoolTracks(hall);
  trackBeds(hall, kit.fine ? ISLAND : null);
  if (!kit.fine) {
    plainAisles(hall, art);
    hall.at(0, DECK.y, WALL, 0, () => plainConcourse(hall, art, INNER));
    plainPlatform(hall);
    return;
  }
  aisles(inside, art);
  outside(kit);
  hall.at(0, DECK.y, WALL, 0, () => concourse(inside, art, INNER));
  island(hall, art);
}
