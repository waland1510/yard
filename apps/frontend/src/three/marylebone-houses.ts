import { type CarvedFront, carvedFront, glazed, type Head } from './carved-front';
import { bushInStreet } from './foliage';
import { doorHole, doorway, frontWindow, panels } from './front-doors';
import { beam, DISC, type Hole, ledge, pierced, RING, TRIANGLE, wallSkin } from './front-shapes';
import type { Steps } from './in-turns';
import { railings } from './ironwork';
import { canopy } from './market-stall';
import { EAVES, mews } from './marylebone-mews';
import type { UvRect } from './mesh-batch';
import { pickFrom } from './rng';
import { dormer, downpipe, slates, stack } from './roof-tops';
import { shopBay } from './shop-bay';
import { CLOTH } from './shop-stand';
import { bevelled, windowBox } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade, tinted, wallUv } from './street-kit';
import { hangingSign } from './street-props';
import type { Goods } from './street-shops';

type Rng = () => number;
type Board = 'cafe' | 'bakery' | 'books';

interface House {
  x: number;
  wall: number;
  trim: number;
  heads: readonly [Head, Head];
  roof: 'mansard' | 'parapet' | 'gable';
  shop?: Board;
  door?: number;
  oriel?: boolean;
  steam?: boolean;
  open?: readonly { side: number; foot: number }[];
}

const WHOLE: Point = [1, 1, 1];
const WIDTH = 8;
const [GROUND, FIRST, SECOND] = [3.75, 3.6, 3.2];
const HEIGHT = GROUND + FIRST + SECOND;
const FRAME = 0xe9e0cc;
const SHARE = 0.38;
const DEEP = 7;
const SASH = { width: 0.045, colour: shade(FRAME) };
const ROSES = [0xc9405a, 0xe9a3ae, 0xf3e4d6, 0xb02f48];
const GREENS = [0x4c6a38, 0x5e7d42, 0x3f5c33];

const HOUSES: readonly House[] = [
  { x: -16.65, wall: 0xa5835a, trim: 0xcfc4ae, heads: ['hood', 'lintel'], roof: 'parapet', door: 0x5a1d2b },
  {
    x: -8.65,
    wall: 0x85614f,
    trim: 0xd2c5ac,
    heads: ['keystone', 'keystone'],
    roof: 'mansard',
    shop: 'books',
    oriel: true,
    steam: true,
  },
  {
    x: -0.65,
    wall: 0xe0d5bd,
    trim: 0xe4dac4,
    heads: ['pediment', 'lintel'],
    roof: 'parapet',
    shop: 'cafe',
    steam: true,
  },
  {
    x: 11.35,
    wall: 0x98644c,
    trim: 0xd6c9b0,
    heads: ['keystone', 'hood'],
    roof: 'gable',
    shop: 'bakery',
    open: [{ side: -1, foot: EAVES }],
  },
  { x: 19.35, wall: 0x94775a, trim: 0xcfc4ae, heads: ['hood', 'lintel'], roof: 'mansard', door: 0x1d4540, steam: true },
];

const SHOPS: Record<Board, { paint: number; gilt: number; goods: Goods; awning?: readonly [number, number] }> = {
  cafe: { paint: 0x14403a, gilt: 0xb8924c, goods: 'cafe', awning: [0x1f5a50, 0xe6dcc6] },
  bakery: { paint: 0x62202f, gilt: 0xb8924c, goods: 'cakes', awning: [0x86283a, 0xe6dcc6] },
  books: { paint: 0x203548, gilt: 0xb8924c, goods: 'books' },
};

function homeGround(kit: StreetKit, { wall, trim, door: paint = 0x1d4540 }: House, rng: Rng) {
  const door = { paint, trim, fan: 0.52, width: 1.08, light: 0.9 };
  const at = -2.46;
  const windows: Hole[] = [0.35, 2.7].map((x) => ({ x, y: 0.95, w: 1.34, h: 2.05 }));
  pierced(
    WIDTH,
    GROUND,
    [doorHole(at, door), ...windows],
    wallSkin(kit, shade(wall).clone().multiplyScalar(0.85), wall, GROUND)
  );
  beam(kit, 'trim', shade(trim).clone().multiplyScalar(0.8), [-WIDTH / 2, 0, WIDTH / 2, 0.42], 0, 0.06);
  for (const hole of windows)
    frontWindow(kit, hole, { panes: [3, 4], trim, frame: FRAME, light: rng() < 0.6 ? 1 : 0, luck: rng() });
  doorway(kit, at, door);
  railings(kit, [-1.55, 0.95], [WIDTH / 2 - 0.1, 0.95], 1);
  railings(kit, [-1.55, 0.95], [-1.55, 0.1], 1);
}

function oriel(kit: StreetKit, trim: Shade, light: number) {
  const [out, half, run] = [0.62, 0.8, 0.55];
  const flank = Math.atan2(out, run);
  const planes = [
    { x: 0, z: out, w: half * 2, yaw: 0 },
    { x: -half - run / 2, z: out / 2, w: Math.hypot(out, run), yaw: -flank },
    { x: half + run / 2, z: out / 2, w: Math.hypot(out, run), yaw: flank },
  ];
  for (const { x, z, w, yaw } of planes) {
    kit.at(x, 0, z, yaw, () => {
      kit.sheet('trim', trim, [-w / 2, 0, 0], [w, 0, 0], [0, 0.62, 0]);
      panels(kit, trim, [0, 0.06, 0], [w - 0.06, 0.52], w > 1 ? 2 : 1, [1]);
      const hole = { x: 0, y: 0.66, w: w - 0.16, h: 1.94 };
      glazed(
        kit,
        hole,
        { kind: 'home', room: [3.4, 3.3, 4, 0.66], panes: [w > 1 ? 3 : 1, 4], light, drapes: 0.6 },
        { back: 0.05, frame: trim, near: true, luck: 0.42 }
      );
      for (const side of [-1, 1])
        beam(kit, 'trim', trim, [side * (w / 2 - 0.05) - 0.05, 0, side * (w / 2 - 0.05) + 0.05, 2.7], -0.03, 0.05);
      ledge(kit, trim, [0, 0.6, 0], [w + 0.05, 0.07, 0.07]);
      ledge(kit, trim, [0, 2.6, 0], [w + 0.03, 0.2, 0.04]);
      ledge(kit, trim, [0, 2.8, 0], [w + 0.14, 0.1, 0.16]);
    });
  }
  for (let step = 0; step < 6; step++) {
    const share = Math.sqrt(1 - (step / 6) ** 2);
    const size: Point = [0.5 + 2.05 * share, 1, 0.08 + 0.54 * share];
    kit.shape(bevelled(1, 0.085, 1, 0.03), 'trim', trim, [0, -0.04 - step * 0.082, size[2] / 2 - 0.02], size);
  }
  kit.shape(bevelled(1, 0.1, 1, 0.04), 'solid', 0x6f757c, [0, 2.93, 0.24], [2.3, 1, 0.66]);
}

function balconet(kit: StreetKit, x: number, y: number, width: number) {
  kit.shape(bevelled(1, 0.1, 1, 0.015), 'trim', 0xbfb39b, [x, y - 0.05, 0.2], [width, 1, 0.44]);
  kit.at(x, y, 0, 0, () => {
    railings(kit, [-width / 2 + 0.05, 0.36], [width / 2 - 0.05, 0.36], 0.78);
    for (const side of [-1, 1])
      railings(kit, [side * (width / 2 - 0.05), 0.04], [side * (width / 2 - 0.05), 0.36], 0.78);
  });
}

function bookTrolley(kit: StreetKit) {
  const rng = kit.extra;
  const paint = 0x27496b;
  for (const side of [-1, 1]) {
    kit.box('trim', paint, [side * 0.72, 0.12, 0], [0.05, 0.98, 0.46]);
    kit.shape(DISC, 'iron', 0x17191c, [side * 0.62, 0.07, 0.24], [0.07, 0.07, 1]);
  }
  for (const [y, tilt] of [
    [0.3, 0.05],
    [0.74, 0.12],
  ]) {
    kit.slab('trim', paint, [0, y, 0], [1.44, 0.035, 0.44], [tilt, 0, 0]);
    kit.slab('trim', paint, [0, y + 0.03, 0.21], [1.44, 0.07, 0.025], [0, 0, 0]);
    for (let x = -0.66; x < 0.64; ) {
      const [thick, tall] = [0.022 + rng() * 0.03, 0.19 + rng() * 0.08];
      kit.box(
        'solid',
        tinted(pickFrom(rng, CLOTH), 0.8 + rng() * 0.5),
        [x + thick / 2, y + 0.03, 0.03],
        [thick, tall, 0.15]
      );
      x += thick + 0.003 + (rng() < 0.06 ? 0.06 : 0);
    }
  }
}

function climber(kit: StreetKit, side: number) {
  const rng = kit.extra;
  const x = side * (WIDTH / 2 - 0.14);
  const path: Point[] = Array.from({ length: 24 }, (_, i) => {
    const up = Math.min(1, i / 15);
    const over = Math.max(0, i - 15) / 8;
    return [x + Math.sin(i * 0.9) * 0.09 - side * over * 1.7, 0.2 + up * 3.75 + Math.sin(i * 1.3) * 0.05, 0.26];
  });
  for (let i = 1; i < path.length; i++) kit.rod('bark', 0x6b5842, path[i - 1], path[i], i < 12 ? 0.022 : 0.013);
  for (const [i, spot] of path.entries()) {
    const size: Point = [0.2 + rng() * 0.08, 0.2, 0.15];
    bushInStreet(kit, rng, { size, colours: GREENS, spray: 'broad', cards: 13, leaf: 0.2 }, spot);
    if (i % 2) continue;
    const bloom = {
      size: [0.13, 0.12, 0.08],
      colours: [ROSES[i % 4]],
      spray: 'blossom',
      cards: 6,
      leaf: 0.12,
    } as const;
    bushInStreet(kit, rng, bloom, [spot[0] + (rng() - 0.5) * 0.2, spot[1] + (rng() - 0.5) * 0.14, 0.4]);
  }
}

function gable(kit: StreetKit, { wall, trim }: House, rng: Rng) {
  const [half, rise] = [2.6, 2.7];
  kit.box('wall', wall, [0, 0, -0.17], [WIDTH, 0.5, 0.3]);
  ledge(kit, trim, [0, 0.5, -0.32], [WIDTH, 0.1, 0.42]);
  kit.shape(TRIANGLE, 'wall', wall, [0, 0.5, -0.02], [half * 2, rise, 1], [0, 0, 0], wallUv(0, 0, half * 2, rise));
  const slope = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    kit.slab(
      'trim',
      trim,
      [(side * half) / 2, 0.58 + rise / 2, -0.06],
      [Math.hypot(half, rise) + 0.1, 0.15, 0.42],
      [0, 0, -side * slope]
    );
    kit.shape(bevelled(0.5, 0.26, 0.46, 0.04), 'trim', trim, [side * half, 0.62, -0.05], WHOLE);
  }
  kit.ball('trim', trim, [0, rise + 0.78, -0.06], [0.13, 0.16, 0.13]);
  const eye: Point = [0, 1.42, 0.03];
  kit.room(
    { kind: 'home', room: [3, 2.6, 3, 0.8], panes: [2, 2], light: rng() < SHARE ? 1 : 0, drapes: 0, bars: SASH },
    [0, eye[1] - 0.37, eye[2]],
    [0.74, 0.74],
    rng()
  );
  kit.shape(RING, 'trim', trim, eye, [0.47, 0.47, 1.6]);
  kit.shape(RING, 'trim', trim, [0, eye[1], 0.05], [0.56, 0.56, 1.2]);
  for (const [x, y, w, h] of [
    [0, 0.57, 0.2, 0.26],
    [0, -0.57, 0.2, 0.26],
    [0.57, 0, 0.26, 0.2],
    [-0.57, 0, 0.26, 0.2],
  ])
    kit.shape(bevelled(1, 1, 0.16, 0.02), 'trim', trim, [x, eye[1] + y, 0.06], [w, h, 1]);
}

function roofTop(kit: StreetKit, house: House, rng: Rng) {
  const { wall, trim, roof } = house;
  if (roof === 'gable') gable(kit, house, rng);
  else {
    kit.box('wall', wall, [0, 0, -0.17], [WIDTH, 0.5, 0.3]);
    ledge(kit, trim, [0, 0.5, -0.34], [WIDTH, 0.1, 0.44]);
  }
  if (roof === 'mansard') {
    slates(kit, [-WIDTH / 2 + 0.1, 0.1, -0.7], WIDTH - 0.2, [2.3, 1.1]);
    for (const x of [-2.6, 0, 2.6])
      kit.at(0, 0, -0.6, 0, () => dormer(kit, [x, 0.5], [1.3, 1.6], trim, rng() < SHARE ? 1 : 0));
  }
  kit.at(WIDTH / 2 - 0.6, 0, -2.2, 0, () =>
    stack(kit, [1.35, roof === 'parapet' ? 2.4 : 3.4, 0.7], 4, wall === 0xe0d5bd ? 0x85614f : wall, 'wall')
  );
}

/** Must match where `roofTop` puts the chimney stacks. */
export const SMOKING: readonly Point[] = HOUSES.filter(({ steam }) => steam).map(({ x, roof }) => [
  x + WIDTH / 2 - 0.6,
  HEIGHT + (roof === 'parapet' ? 2.4 : 3.4) + 0.5,
  -2.2,
]);

function house(kit: StreetKit, spec: House, boards: Record<Board, UvRect>, book: UvRect, rng: Rng) {
  const { wall, trim, heads, shop, oriel: bay, open = [] } = spec;
  const upper: CarvedFront = {
    width: WIDTH,
    wall,
    wallTop: shade(wall).clone().multiplyScalar(0.9),
    trim,
    frame: FRAME,
    reveal: 0.18,
    home: SHARE,
    cornice: 'dentils',
    storeys: [
      {
        height: FIRST,
        columns: 3,
        course: true,
        blind: bay ? [1] : undefined,
        opening: { width: 1.3, height: 2.2, sill: 0.42, panes: [3, 4], head: heads[0] },
      },
      { height: SECOND, columns: 3, opening: { width: 1.22, height: 1.65, sill: 0.5, panes: [3, 4], head: heads[1] } },
    ],
  };
  kit.at(0, GROUND, 0, 0, () => {
    carvedFront(kit, upper, rng);
    if (bay) kit.at(0, 0.32, 0, 0, () => oriel(kit, FRAME, 1));
    for (const i of bay ? [-1, 1] : [-1, 0, 1]) {
      const x = (i * WIDTH) / 3;
      if (shop === 'cafe' || !shop) balconet(kit, x, 0.36, 1.75);
      if (shop) windowBox(kit, kit.extra, [x, 0.4, 0.2], 1.4, ROSES);
    }
  });
  if (shop) {
    const { paint, gilt, goods, awning } = SHOPS[shop];
    shopBay(kit, {
      width: WIDTH - 0.1,
      height: 3.52,
      paint,
      gilt,
      board: boards[shop],
      light: 1,
      goods,
    });
    kit.sheet('wall', wall, [-WIDTH / 2, 3.4, 0], [WIDTH, 0, 0], [0, GROUND - 3.4, 0], wall, wallUv(0, 0, WIDTH, 0.36));
    for (const x of [-WIDTH / 2, WIDTH / 2 - 0.12]) kit.sheet('wall', wall, [x, 0, 0], [0.12, 0, 0], [0, 3.4, 0]);
    kit.light({ colour: 0xffb56e, intensity: 0.85, reach: 9, size: 1.5 }, [0, 2.3, 0.5]);
    if (awning) canopy(kit, awning, WIDTH - 0.5, [2.44, 1.35], [2.74, 0.14]);
    if (shop === 'books') {
      hangingSign(kit, book, -WIDTH / 2 + 0.24, 4.1, 0.62, 0.72);
      kit.at(2.7, 0, 0.62, 0, () => bookTrolley(kit));
    }
  } else homeGround(kit, spec, rng);
  if (shop === 'cafe') for (const side of [-1, 1]) climber(kit, side);
  for (const { side, foot } of open) {
    const x = (side * WIDTH) / 2;
    const [from, tall] = [side < 0 ? -DEEP : 0, HEIGHT + 0.4 - foot];
    kit.sheet('wall', wall, [x, foot, from], [0, 0, -side * DEEP], [0, tall, 0], wall, wallUv(0, 0, DEEP, tall));
  }
  downpipe(kit, WIDTH / 2 - 0.1, HEIGHT - 0.7, 0x23262b);
  kit.at(0, HEIGHT, 0, 0, () => roofTop(kit, spec, rng));
}

export function* maryleboneHouses(kit: StreetKit, boards: Record<Board, UvRect>, book: UvRect, rng: Rng): Steps<void> {
  for (const spec of HOUSES) {
    kit.at(spec.x, 0, 0, 0, () => house(kit, spec, boards, book, rng));
    yield;
  }
  mews(kit, rng);
}
