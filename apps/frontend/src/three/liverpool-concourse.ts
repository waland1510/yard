import * as THREE from 'three';
import { ring } from './arch-work';
import { sash } from './carved-front';
import {
  beam,
  bricksOver,
  DISC,
  type Hole,
  ledge,
  pierced,
  reveal,
  riseOf,
  type Skin,
  spandrels,
  wallSkin,
} from './front-shapes';
import { type LiverpoolArt, STANDS } from './liverpool-art';
import { BRICK, CREAM, GABLE } from './liverpool-front';
import { flowerBucket } from './market-goods';
import type { UvRect } from './mesh-batch';
import type { Outlook } from './room-outlook';
import { INDOORS, type SetKit } from './set-kit';
import { framedPrint } from './station-posters';
import { aBoard, slattedBench } from './street-furniture';
import { lit, type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';
import type { Shop } from './street-shops';
import { wallClock } from './wall-clock';

export const IRON = 0x1c433e;
const BRASS = 0xa9803c;
const WOOD = 0x4a3324;
const LAMP = lit(0xffd49a, 3.4);
export const HAZE = new THREE.Color(0.05, 0.036, 0.036);

export const seen = (r: number, g: number, b: number, far: number) =>
  new THREE.Color(r * 0.62, g * 0.6, b * 0.56).lerp(HAZE, Math.min(1, far * 0.7));

const UNIT = 3.42;
const HEAD = 2.72;
const BOARD = 0.56;
export const GALLERY = { y: 3.5, deep: 1.75, half: 10.3, rail: 1.02 };
/** A train crosses the wall at a slant, so its way through is not centred on the rails. */
const PORTAL: Hole = { x: 13.2, y: 0, w: 4.5, h: 5.7, arched: true };
const TUNNEL = 1.8;
const UPSTAIRS = 0.22;

const UPPER_ROOM = { kind: 'office', panes: [2, 2], light: 0.85, drapes: 0.3 } as const;

const paintOf = ({ paint }: Shop) => Number.parseInt(paint.slice(1), 16);
const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

function shopWindow(set: SetKit, { goods }: Shop, paint: Shade, x: number) {
  const { kit, glaze } = set;
  const [w, sill, high] = [1.96, 0.52, HEAD - 0.6];
  kit.box('trim', darker(paint, 0.9), [x, 0, 0], [w + 0.08, sill, 0.16]);
  for (const dx of [-0.5, 0.5])
    for (const edge of [
      [x + dx - 0.4, 0.12, x + dx + 0.4, 0.15],
      [x + dx - 0.4, sill - 0.12, x + dx + 0.4, sill - 0.09],
      [x + dx - 0.4, 0.15, x + dx - 0.37, sill - 0.12],
      [x + dx + 0.37, 0.15, x + dx + 0.4, sill - 0.12],
    ] as const)
      beam(kit, 'trim', paint, edge, 0.08, 0.02);
  ledge(kit, darker(paint, 1.15), [x, sill, -0.02], [w + 0.08, 0.05, 0.16]);
  const guest = goods === 'cafe' ? 'coffee' : undefined;
  kit.room(
    { kind: 'shop', room: [3, 2.9, 2.8, sill + 0.05], panes: [1, 1], light: 1, drapes: 0, stock: goods, guest },
    [x, sill + 0.05, -0.02],
    [w, high]
  );
  sash(kit, { x, y: sill + 0.05, w, h: high }, 0, [3, 1], paint);
  beam(kit, 'trim', paint, [x - w / 2, 2.1, x + w / 2, 2.16], 0, 0.07);
  glaze([x, sill + 0.05, 0.01], [w, high]);
}

function shopDoor(set: SetKit, { goods }: Shop, paint: Shade, x: number, side: number) {
  const { kit, glaze } = set;
  const [half, top] = [0.42, 2.14];
  const room = { kind: 'shop', room: [3, 2.9, 2.8, 0.62], panes: [1, 1], light: 1, drapes: 0, stock: goods } as const;
  for (const edge of [
    [x - half, 0, x - half + 0.1, top],
    [x + half - 0.1, 0, x + half, top],
    [x - half + 0.1, top - 0.1, x + half - 0.1, top],
    [x - half + 0.1, 0, x + half - 0.1, 0.62],
  ] as const)
    beam(kit, 'trim', darker(paint, 1.1), edge, -0.03, 0.05);
  beam(kit, 'trim', darker(paint, 0.7), [x - 0.24, 0.14, x + 0.24, 0.48], 0.02, 0.012);
  kit.room(room, [x, 0.62, -0.02], [half * 2 - 0.2, top - 0.72]);
  beam(kit, 'trim', paint, [x - half - 0.03, top, x + half + 0.03, top + 0.07], -0.03, 0.1);
  kit.room({ ...room, room: [3, 2.9, 2.8, top] }, [x, top + 0.07, -0.02], [half * 2, HEAD - top - 0.1]);
  glaze([x, 0.62, 0.005], [half * 2 - 0.2, top - 0.72]);
  kit.rod('iron', BRASS, [x - side * 0.34, 0.95, 0.06], [x - side * 0.34, 1.25, 0.06], 0.014);
  kit.box('trim', 0x6f675b, [x, 0, 0.1], [half * 2 + 0.1, 0.06, 0.3]);
}

function pilaster(kit: StreetKit, x: number) {
  const stone = darker(CREAM, 0.94);
  kit.relief('trim', stone, [x, 0, 0.09], [0.34, GALLERY.y - 0.1, 0.22]);
  kit.relief('trim', darker(CREAM, 0.8), [x, 0, 0.1], [0.42, 0.42, 0.28]);
  ledge(kit, CREAM, [x, HEAD - 0.02, 0.2], [0.44, 0.1, 0.06]);
  for (const y of [0.52, HEAD - 0.3]) beam(kit, 'trim', stone, [x - 0.11, y, x + 0.11, y + 0.04], 0.2, 0.02);
}

function stand(set: SetKit, art: LiverpoolArt, n: number) {
  const { kit } = set;
  const shop = STANDS[n];
  const paint = paintOf(shop);
  const side = n % 2 ? -1 : 1;
  shopWindow(set, shop, paint, -side * 0.49);
  shopDoor(set, shop, paint, side * 1.05, side);
  for (const x of [-1.52, side * 0.56, 1.52]) kit.relief('trim', paint, [x, 0, 0], [0.07, HEAD, 0.12]);
  kit.relief('trim', darker(paint, 0.92), [0, HEAD, 0.05], [UNIT - 0.32, BOARD, 0.2]);
  kit.pane(art.fascias[n], 0, HEAD + 0.07, 0.155, UNIT - 0.52, BOARD - 0.14);
  ledge(kit, darker(paint, 1.2), [0, HEAD + BOARD, 0], [UNIT - 0.32, 0.08, 0.26]);
}

function goodsOutside(kit: StreetKit) {
  const at = (n: number) => (n - (STANDS.length - 1) / 2) * UNIT;
  const blooms = [
    { colours: [0xc23a56, 0xd9788c], roses: true },
    { colours: [0xe2dac6, 0xd8cdb0] },
    { colours: [0xd9a63a, 0xe3bb58] },
    { colours: [0x8562a6, 0xa58cc4] },
  ];
  blooms.forEach((bunch, i) => {
    flowerBucket(kit, [at(1) + 0.02 + i * 0.36, 0, 0.5 + (i % 2) * 0.3], bunch, 1.05);
  });
  const x = at(4) - 0.42;
  kit.box('solid', WOOD, [x, 0.66, 0.62], [1.3, 0.05, 0.5]);
  for (const dx of [-0.58, 0.58])
    for (const dz of [0.44, 0.8]) kit.box('solid', WOOD, [x + dx, 0, dz], [0.06, 0.66, 0.06]);
  const covers = [0xc8443a, 0x2f6f7a, 0xe2a83e, 0x41508c, 0x7c9a4d, 0x8c3f63, 0xe7ddc6];
  for (let i = 0; i < 24; i++) {
    const [row, column] = [i % 2, Math.floor(i / 2)];
    kit.shelved(
      'solid',
      covers[(i * 5 + row) % covers.length],
      [x - 0.56 + column * 0.102, 0.71, 0.51 + row * 0.23],
      [0.03 + ((i * 7) % 4) * 0.012, 0.16 + ((i * 3) % 4) * 0.012, 0.15]
    );
  }
  kit.at(at(2) - 1.05, 0, 0.75, -0.2, () => aBoard(kit, 0, 0));
}

function gallery(kit: StreetKit) {
  const { y, deep, half, rail } = GALLERY;
  const top = y + 0.2;
  kit.box('trim', 0x857a6b, [0, y, deep / 2], [half * 2, 0.2, deep]);
  kit.box('iron', IRON, [0, y - 0.14, deep + 0.03], [half * 2 + 0.06, 0.38, 0.06]);
  kit.box('iron', BRASS, [0, y + 0.02, deep + 0.065], [half * 2 + 0.06, 0.04, 0.02]);
  for (let i = 0; i <= STANDS.length; i++) {
    const x = (i - STANDS.length / 2) * UNIT;
    kit.box('iron', IRON, [x, y - 0.16, deep / 2], [0.1, 0.16, deep]);
    const arch = 1.02;
    for (let k = 0; k < 5; k++) {
      const [a, b] = [k, k + 1].map((step): Point => {
        const turn = (step / 5) * (Math.PI / 2);
        return [x, y - 0.12 - arch + Math.sin(turn) * arch, 0.2 + (1 - Math.cos(turn)) * 1.3];
      });
      kit.rod('iron', IRON, a, b, 0.035);
    }
    if (i === 0 || i === STANDS.length) continue;
    kit.rod('iron', IRON, [x, y - 0.5, 1.25], [x, y - 0.16, 1.25], 0.015);
    kit.ball('glow', LAMP, [x, y - 0.62, 1.25], [0.13, 0.15, 0.13]);
  }
  const bar = (from: Point, to: Point) => {
    kit.rod('iron', IRON, [from[0], top + 0.1, from[2]], [to[0], top + 0.1, to[2]], 0.02);
    kit.rod('solid', 0x6d4a30, [from[0], top + rail, from[2]], [to[0], top + rail, to[2]], 0.045);
    const count = Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.17);
    for (let i = 0; i <= count; i++) {
      const [x, z] = [from[0] + ((to[0] - from[0]) * i) / count, from[2] + ((to[2] - from[2]) * i) / count];
      const post = i % 20 === 0;
      kit.rod('iron', IRON, [x, top, z], [x, top + rail, z], post ? 0.032 : 0.011);
    }
  };
  const [edge, front] = [half - 0.06, deep - 0.06];
  bar([-edge, 0, front], [edge, 0, front]);
  for (const side of [-1, 1]) bar([side * edge, 0, 0.05], [side * edge, 0, front]);
}

function upstairs(set: SetKit, holes: readonly Hole[]) {
  const { kit } = set;
  holes.forEach((hole, i) => {
    const { x, y, w, h } = hole;
    const spring = y + h - riseOf(hole);
    reveal(kit, hole, UPSTAIRS, CREAM);
    kit.shape(bricksOver(hole, 0.28), 'wall', shade(CREAM), [x, spring, 0.015], [1, 1, 1]);
    const isDoor = y < GALLERY.y + 0.4;
    kit.room(
      {
        kind: 'office',
        room: [2.9, 3.4, 4, isDoor ? 0 : y - GALLERY.y - 0.2],
        panes: [2, isDoor ? 3 : 2],
        light: [0.95, 0.5, 1, 0.8, 0.6, 1][i % 6],
        drapes: 0.15,
        bars: { colour: new THREE.Color(0x2a3634), width: 0.045 },
      },
      [x, y, -UPSTAIRS],
      [w, h]
    );
    if (!isDoor) ledge(kit, CREAM, [x, y - 0.12, 0], [w + 0.3, 0.12, 0.14]);
  });
}

function portal(kit: StreetKit, side: number) {
  const hole = { ...PORTAL, x: side * PORTAL.x };
  const { x, w, h } = hole;
  const spring = h - riseOf(hole);
  const depth = TUNNEL / 3;
  for (let i = 0; i < 3; i++)
    kit.at(0, 0, -i * depth, 0, () =>
      reveal(
        kit,
        hole,
        depth,
        seen(0.3 - i * 0.12, 0.17 - i * 0.07, 0.11 - i * 0.045, i * 0.2),
        seen(0.2, 0.15, 0.11, i * 0.4),
        INDOORS
      )
    );
  kit.sheet(INDOORS, 0x050404, [x - w / 2, 0, -TUNNEL], [w, 0, 0], [0, h, 0], 0x020202);
  kit.shape(bricksOver(hole, 0.5), 'trim', shade(CREAM), [x, spring, 0.03], [1, 1, 1]);
  kit.box('trim', CREAM, [x, h - 0.06, 0.06], [0.46, 0.76, 0.2]);
  for (const end of [-1, 1]) {
    const at = x + (end * (w + 0.36)) / 2;
    kit.relief('trim', darker(CREAM, 0.9), [at, 0, 0.05], [0.36, spring, 0.14]);
    ledge(kit, CREAM, [at, spring - 0.14, 0], [0.46, 0.16, 0.2]);
    kit.relief('trim', darker(CREAM, 0.75), [at, 0, 0.07], [0.42, 0.5, 0.2]);
  }
  const [post, eye] = [x - side * 2.9, 3.1];
  kit.box('solid', 0x15161a, [post, eye - 0.34, 0.24], [0.26, 0.68, 0.16]);
  kit.rod('iron', IRON, [post, eye - 1.3, 0.2], [post, eye - 0.34, 0.2], 0.03);
  kit.ball('glow', lit(0xff2418, 2.6), [post, eye + 0.16, 0.32], [0.075, 0.075, 0.03]);
  kit.ball('solid', 0x0e2a16, [post, eye - 0.14, 0.32], [0.075, 0.075, 0.03]);
}

export function concourse(set: SetKit, art: LiverpoolArt, aisle: number) {
  const { kit } = set;
  const height = GABLE.spring - 0.92;
  const upper = STANDS.map((_, i): Hole => {
    const x = (i - (STANDS.length - 1) / 2) * UNIT;
    return Math.abs(x) < UNIT
      ? { x, y: GALLERY.y + 0.2, w: 1.3, h: 2.7, arched: true }
      : { x, y: GALLERY.y + 1.1, w: 1.5, h: 2.3, arched: true };
  });
  const portals = [-1, 1].map((side) => ({ ...PORTAL, x: side * PORTAL.x }));
  const plain: Skin = (x0, y0, x1, y1) =>
    kit.sheet(
      INDOORS,
      seen(0.26, 0.13, 0.08, 0.1),
      [x0, y0, -UPSTAIRS - 0.05],
      [x1 - x0, 0, 0],
      [0, y1 - y0, 0],
      seen(0.14, 0.08, 0.06, 0.2)
    );
  pierced(aisle * 2, height, portals, plain);
  pierced(aisle * 2, height, [...portals, ...upper], wallSkin(kit, BRICK, tinted(BRICK, 0.8), height));
  for (const hole of [...portals, ...upper]) spandrels(kit, hole, BRICK);
  upstairs(set, upper);
  for (const side of [-1, 1]) portal(kit, side);
  for (let i = 0; i <= STANDS.length; i++) pilaster(kit, (i - STANDS.length / 2) * UNIT);
  STANDS.forEach((_, i) => {
    kit.at((i - (STANDS.length - 1) / 2) * UNIT, 0, 0.06, 0, () => stand(set, art, i));
  });
  goodsOutside(kit);
  gallery(kit);
  wallClock(kit, [0, 6.05, 0.1], 0.62, { dial: art.dial, time: [18, 42], rim: IRON });
  ledge(kit, CREAM, [0, height - 0.5, 0], [aisle * 2, 0.16, 0.18]);
  ledge(kit, CREAM, [0, height - 0.24, 0], [19.4, 0.24, 0.34]);
  for (const x of [-UNIT * 2, 0, UNIT * 2])
    kit.light({ colour: 0xffc27a, intensity: 0.62, reach: 8, size: 0.5 }, [x, 2.7, 1.6]);
}

function painted(kit: StreetKit, art: LiverpoolArt) {
  art.fronts.forEach((front, i) => {
    for (const side of [-1, 1]) {
      const x = side * (i + 0.5) * UNIT;
      kit.pane(front, x, 0, 0.06, UNIT - 0.34, HEAD + BOARD);
      kit.sheet(INDOORS, seen(0.5, 0.42, 0.32, 0), [x + side * 1.54 - 0.17, 0, 0.1], [0.34, 0, 0], [0, GALLERY.y, 0]);
    }
  });
}

export function plainConcourse(kit: StreetKit, art: LiverpoolArt, aisle: number) {
  const height = GABLE.spring - 0.92;
  const [low, high] = [seen(0.26, 0.13, 0.08, 0.2), seen(0.1, 0.06, 0.05, 0.3)];
  kit.sheet(INDOORS, low, [-aisle, 0, 0], [aisle * 2, 0, 0], [0, height, 0], high);
  painted(kit, art);
  const iron = seen(0.035, 0.045, 0.045, 0);
  for (const side of [-1, 1]) {
    const { x, w, h } = PORTAL;
    const spring = h - w / 2;
    kit.sheet(INDOORS, 0x050404, [side * x - w / 2, 0, 0.03], [w, 0, 0], [0, spring, 0]);
    kit.shape(DISC, INDOORS, 0x050404, [side * x, spring, 0.03], [w / 2, w / 2, 1]);
    ring(kit, INDOORS, seen(0.5, 0.4, 0.28, 0), [side * x, spring, 0.05], [w / 2, w / 2 + 0.4], { steps: 10 });
  }
  const [dusk, dim] = [seen(0.36, 0.21, 0.19, 0.1), seen(0.15, 0.12, 0.2, 0.1)];
  for (let i = 0; i < STANDS.length; i++) {
    const [x, r, sill, head] = [(i - (STANDS.length - 1) / 2) * UNIT, 0.95, 4.83, 6.43];
    kit.sheet(INDOORS, dusk, [x - r, sill, 0.03], [r * 2, 0, 0], [0, head - sill, 0], dim);
    ring(kit, INDOORS, dim, [x, head, 0.03], [0, r], { steps: 8 });
    ring(kit, INDOORS, seen(0.36, 0.24, 0.15, 0), [x, head, 0.05], [r, r + 0.2], { steps: 8 });
    for (const dx of [-0.32, 0.32])
      kit.sheet(INDOORS, iron, [x + dx - 0.03, sill, 0.06], [0.06, 0, 0], [0, head + 0.88 - sill, 0]);
    for (const y of [5.4, 6.45]) kit.sheet(INDOORS, iron, [x - r, y, 0.06], [r * 2, 0, 0], [0, 0.05, 0]);
    kit.ball(INDOORS, LAMP, [x, 3.1, 1.2], [0.13, 0.15, 0.13]);
  }
  const { y, deep, half } = GALLERY;
  kit.sheet(
    INDOORS,
    seen(0.1, 0.1, 0.09, 0),
    [-half, y, deep],
    [half * 2, 0, 0],
    [0, 0.34, 0],
    seen(0.16, 0.14, 0.11, 0)
  );
  kit.sheet(INDOORS, seen(0.07, 0.06, 0.05, 0), [-half, y, 0], [half * 2, 0, 0], [0, 0, deep]);
  kit.sheet(INDOORS, seen(0.5, 0.34, 0.18, 0), [-half, y + 1.3, deep], [half * 2, 0, 0], [0, 0.06, 0]);
  const rails = 36;
  for (let i = 0; i <= rails; i++)
    kit.sheet(INDOORS, iron, [(i / rails - 0.5) * half * 2, y + 0.34, deep], [0.04, 0, 0], [0, 0.96, 0]);
}

export function farWindow(kit: StreetKit, z: number) {
  const { radius, spring } = GABLE;
  ring(kit, INDOORS, seen(0.12, 0.1, 0.17, 0.1), [0, spring, z - 0.1], [0, radius], {
    steps: 24,
    under: seen(0.4, 0.23, 0.2, 0.1),
  });
  const iron = seen(0.035, 0.045, 0.045, 0);
  for (const r of [3.4, 6.6, radius - 0.3])
    ring(kit, INDOORS, iron, [0, spring, z + 0.05], [r - 0.13, r + 0.13], { steps: 24 });
  for (let i = 0; i <= 12; i++) {
    const a = (Math.PI * i) / 12;
    const tip: Point = [Math.cos(a) * radius, spring + Math.sin(a) * radius, z + 0.05];
    kit.rod(INDOORS, iron, [0, spring, z + 0.05], tip, 0.07);
  }
}

export function waitingRoom(set: SetKit, art: LiverpoolArt, width: number, height: number, inner: number) {
  const { kit, glaze } = set;
  const door: Hole = { x: 0, y: 0, w: 1.4, h: 2.9, arched: true };
  const windows = [-1.98, 1.98].map((x): Hole => ({ x, y: 0.85, w: 1.6, h: 2.2, arched: true }));
  const upper = [-1.98, 1.98].map((x): Hole => ({ x, y: 4.9, w: 1.6, h: 2.2, arched: true }));
  const holes = [door, ...windows, ...upper];
  pierced(width, height, holes, wallSkin(kit, BRICK, tinted(BRICK, 0.8), height));
  const inside = { kind: 'shop', panes: [1, 1], light: 1, drapes: 0, stock: 'cafe' } as const;
  for (const hole of holes) {
    const { x, y, w, h } = hole;
    spandrels(kit, hole, BRICK);
    reveal(kit, hole, UPSTAIRS, CREAM);
    kit.shape(bricksOver(hole, 0.22), 'wall', shade(CREAM), [x, y + h - riseOf(hole), 0.015], [1, 1, 1]);
    // A side wall of the pavilion stands right behind the outer windows and would cut a furnished room in two.
    const furnished = x * inner > 0;
    const outlook: Outlook =
      y > 4
        ? { ...UPPER_ROOM, room: furnished ? [1.8, 3, 4, 0.7] : [6, 4, 4, 1.7] }
        : { ...inside, room: [furnished ? 1.8 : 6, 3.5, 4.2, y], guest: furnished ? 'coffee' : undefined };
    kit.room(outlook, [x, y, -UPSTAIRS], [w, h]);
    const spring = y + h - riseOf(hole);
    sash(kit, { x, y, w, h: spring - y }, -UPSTAIRS, [2, 1], 0x2a3634);
    beam(kit, 'trim', 0x2a3634, [x - 0.02, spring, x + 0.02, y + h], -UPSTAIRS, 0.03);
    glaze([x, y, 0.01 - UPSTAIRS], [w, h]);
    if (y) ledge(kit, CREAM, [x, y - 0.12, 0], [w + 0.3, 0.12, 0.16]);
  }
  beam(kit, 'trim', 0x2a3634, [-0.7, 0, 0.7, 0.6], -UPSTAIRS, 0.05);
  for (const x of [-0.12, 0.12]) kit.rod('iron', BRASS, [x, 0.95, -0.12], [x, 1.3, -0.12], 0.014);
  kit.relief('trim', IRON, [0, 3.5, 0.06], [4.1, 0.62, 0.12]);
  kit.pane(art.waiting, 0, 3.55, 0.125, 3.9, 0.52);
  ledge(kit, CREAM, [0, 4.3, 0], [width, 0.16, 0.16]);
  for (const side of [-1, 1]) {
    kit.at(side * 1.98, 0, 0.42, 0, () => slattedBench(kit, 0, 0, 0x6d4a30));
    kit.rod('iron', IRON, [side * 0.94, 3.05, 0], [side * 0.94, 3.05, 0.42], 0.02);
    kit.ball('glow', LAMP, [side * 0.94, 2.88, 0.42], [0.12, 0.14, 0.12]);
  }
  kit.light({ colour: 0xffc27a, intensity: 0.5, reach: 7, size: 0.5 }, [0, 2.9, 0.9]);
}

export function aisleWall(kit: StreetKit, posters: readonly UvRect[], length: number, height: number) {
  const bays = 3;
  const bay = length / bays;
  wallSkin(kit, tinted(BRICK, 0.92), tinted(BRICK, 0.72), height)(-length / 2, 0, length / 2, height);
  kit.relief('trim', darker(CREAM, 0.7), [0, 0, 0.04], [length, 0.42, 0.08]);
  ledge(kit, CREAM, [0, 3.05, 0], [length, 0.12, 0.1]);
  for (let i = 0; i <= bays; i++) {
    const x = Math.max(-length / 2 + 0.2, Math.min(length / 2 - 0.2, (i - bays / 2) * bay));
    kit.relief('wall', BRICK, [x, 0.42, 0.1], [0.4, height - 1, 0.2]);
    kit.relief('trim', darker(CREAM, 0.8), [x, 0, 0.12], [0.5, 0.5, 0.26]);
    ledge(kit, CREAM, [x, height - 0.7, 0], [0.56, 0.2, 0.3]);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5 - bays / 2) * bay;
    const hole: Hole = { x, y: 3.7, w: 1.5, h: 2.9, arched: true };
    const spring = hole.y + hole.h - riseOf(hole);
    const [dusk, dim] = [seen(0.5, 0.29, 0.26, 0), seen(0.21, 0.17, 0.29, 0)];
    kit.sheet(INDOORS, dusk, [x - 0.75, hole.y, 0.02], [1.5, 0, 0], [0, spring - hole.y, 0], dim);
    kit.shape(DISC, INDOORS, dim, [x, spring, 0.015], [0.75, 0.75, 1]);
    kit.shape(bricksOver(hole, 0.26), 'wall', shade(CREAM), [x, spring, 0.03], [1, 1, 1]);
    for (const dx of [-0.75, -0.25, 0.25, 0.75])
      kit.box('iron', IRON, [x + dx, hole.y, 0.05], [0.05, spring - hole.y + Math.sqrt(0.5625 - dx * dx), 0.05]);
    for (const y of [hole.y, hole.y + 0.72, hole.y + 1.44, spring])
      kit.box('iron', IRON, [x, y, 0.05], [1.5, 0.05, 0.05]);
    ledge(kit, CREAM, [x, hole.y - 0.14, 0], [1.9, 0.14, 0.16]);
    framedPrint(kit, posters[i % posters.length], x - 0.72, 0.98, 1.14, WOOD);
    framedPrint(kit, posters[(i + 1) % posters.length], x + 0.72, 0.98, 1.14, WOOD);
  }
}
