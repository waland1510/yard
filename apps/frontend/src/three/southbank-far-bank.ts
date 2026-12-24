import { treeInStreet } from './foliage';
import { made, part, type Quad, TRIANGLE } from './front-shapes';
import { course } from './masonry';
import { makeRng } from './rng';
import type { FarFront, FarFronts } from './southbank-far-fronts';
import { cathedral, riverClock, steeple } from './southbank-steeples';
import { type Point, type StreetKit, tinted } from './street-kit';

/** Must stay just short of `FAR_BANK` in street-river.ts, where the water ends. */
const BANK = 86;
const ROAD = 3;
const HALF = 62;
const [GRANITE, WEED, IRON] = [0x9c978b, 0x3c4530, 0x26302f];
const LEAVES = [0x7ba04c, 0x6b9145, 0x8fb058];

type Roof = 'mansard' | 'parapet' | 'terrace';

interface Block {
  front: FarFront;
  x: number;
  wide: number;
  high: number;
  back: number;
  stone: number;
  roof: Roof;
  breaks?: readonly (readonly [from: number, to: number, out: number])[];
}

const BLOCKS: readonly Block[] = [
  {
    front: 'hotel',
    x: -36,
    wide: 18,
    high: 16.5,
    back: -9,
    stone: 0xe0d5bf,
    roof: 'mansard',
    breaks: [[0.78, 1, 0.8]],
  },
  {
    front: 'offices',
    x: -17.5,
    wide: 17,
    high: 17,
    back: -10,
    stone: 0xd8d0c0,
    roof: 'parapet',
    breaks: [
      [0, 0.2, 0.9],
      [0.8, 1, 0.9],
    ],
  },
  {
    front: 'palace',
    x: 4,
    wide: 24,
    high: 11.6,
    back: -8,
    stone: 0xd6ccb8,
    roof: 'parapet',
    breaks: [
      [0, 0.134, 0.9],
      [0.4, 0.6, 1.3],
      [0.866, 1, 0.9],
    ],
  },
  { front: 'chambers', x: 23.4, wide: 12.6, high: 9.6, back: -11, stone: 0x98583f, roof: 'mansard' },
  { front: 'glasshouse', x: 38, wide: 15, high: 14, back: -9, stone: 0xdfe3e0, roof: 'terrace' },
];

interface Tower {
  x: number;
  z: number;
  wide: number;
  high: number;
  top: number;
  tint: number;
}

const TOWERS: readonly Tower[] = [
  { x: 33, z: -96, wide: 13, high: 50, top: 1, tint: 0xd8e2e4 },
  { x: 49, z: -118, wide: 15, high: 70, top: 0.42, tint: 0xe6f1f4 },
  { x: 66, z: -108, wide: 14, high: 56, top: 1.24, tint: 0xd2dee6 },
  { x: 80, z: -92, wide: 16, high: 40, top: 1, tint: 0xcfd8d9 },
];

const tapers = new Map<number, ReturnType<typeof made>>();

function tapered(top: number) {
  const known = tapers.get(top);
  if (known) return known;
  const [low, high] = [0.5, top / 2];
  const square = (half: number, y: number): Point[] => [
    [-half, y, half],
    [half, y, half],
    [half, y, -half],
    [-half, y, -half],
  ];
  const [foot, head] = [square(low, 0), square(high, 1)];
  const sides = [3, 0, 1].map((i): Quad => [foot[i], foot[(i + 1) % 4], head[(i + 1) % 4], head[i]]);
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ] as const;
  const shape = made([...sides, [head[0], head[1], head[2], head[3]]], (_, i) => corners[i]);
  tapers.set(top, shape);
  return shape;
}

export function farBank(kit: StreetKit, fronts: FarFronts): void {
  kit.at(0, 0, BANK, Math.PI, () => {
    riverWall(kit);
    for (const block of BLOCKS) riverFront(kit, block, fronts);
    for (const { x, z, wide, high, top, tint } of kit.fine ? TOWERS : TOWERS.slice(0, 2))
      kit.shape(tapered(top), 'pane', tint, [x, ROAD, z], [wide, high, wide], [0, 0, 0], fronts.tower);
    kit.at(9, 0, -44, 0, () => cathedral(kit));
    steeple(kit, { at: [-4.6, ROAD, -26], tower: 17, spire: 9, stone: 0xdcd5c5, cap: 0xd8d2c4 });
    if (!kit.fine) return;
    steeple(kit, { at: [27.5, ROAD, -34], tower: 21, spire: 11, stone: 0xcfc7b4, cap: 0x74817f });
    crane(kit, [59, ROAD, -124]);
    promenade(kit);
  });
}

function riverWall(kit: StreetKit) {
  const top = ROAD + 0.9;
  if (!kit.fine) {
    kit.sheet('trim', tinted(GRANITE, 0.6), [-HALF, 0, 0], [HALF * 2, 0, 0], [0, top, 0], GRANITE);
    return;
  }
  kit.sheet('trim', tinted(WEED, 0.7), [-HALF, 0, 0], [HALF * 2, 0, 0], [0, 1, 0], WEED);
  kit.sheet('trim', tinted(GRANITE, 0.72), [-HALF, 1, 0], [HALF * 2, 0, 0], [0, top - 1.2, 0], GRANITE);
  course(kit, 0xb5afa2, [-HALF, HALF], top - 0.3, 0.42, 0.24);
  course(kit, 0xa9a396, [-HALF, HALF], ROAD - 0.3, 0.3, 0.12);
  for (let x = -40.5; x < 42; x += 9) {
    kit.box('trim', 0xaaa497, [x, 0.9, 0.16], [1.3, top + 0.05, 0.6]);
    kit.post('trim', IRON, [x, top + 0.9, 0.1], 0.1, 2.5);
    kit.bud('solid', 0xfaf5e4, [x, top + 3.7, 0.1], 0.42, 0);
    kit.sheet('trim', 0x2c3230, [x - 0.22, 1.7, 0.48], [0.44, 0, 0], [0, 0.5, 0]);
  }
}

function riverFront(
  kit: StreetKit,
  { front, x, wide, high, back, stone, roof, breaks = [] }: Block,
  fronts: FarFronts
) {
  const picture = fronts[front];
  kit.at(x, ROAD, back, 0, () => {
    kit.box('trim', stone, [0, 0, -6], [wide, high, 12]);
    kit.sheet('cutout', 0xffffff, [-wide / 2, 0, 0.08], [wide, 0, 0], [0, high, 0], 0xffffff, picture);
    if (roof === 'mansard') mansard(kit, stone, wide, high);
    if (front === 'offices') clockTower(kit, stone, high);
    if (!kit.fine) return;
    if (roof === 'terrace') {
      terraces(kit, wide, high);
      return;
    }
    const ends = [-wide / 2 - 0.3, wide / 2 + 0.3] as const;
    course(kit, stone, ends, high - 0.7, 0.8, 0.7);
    for (const [from, to, out] of breaks) {
      const [left, right] = [(from - 0.5) * wide, (to - 0.5) * wide];
      const shares = part(picture, from, 0, to, 1);
      kit.box('trim', stone, [(left + right) / 2, 0, out / 2], [right - left, high, out - 0.1]);
      kit.sheet('cutout', 0xffffff, [left, 0, out + 0.04], [right - left, 0, 0], [0, high, 0], 0xffffff, shares);
      course(kit, stone, [left - 0.25, right + 0.25], high - 0.7, 0.8, out + 0.6);
      if (roof !== 'mansard') kit.box('trim', stone, [(left + right) / 2, high, out / 2 - 1], [right - left, 1, 2.6]);
    }
    if (roof !== 'parapet') return;
    for (let at = -wide / 2; at < wide / 2; at += 0.62)
      kit.sheet('trim', stone, [at, high + 0.1, 0.1], [0.3, 0, 0], [0, 0.75, 0]);
    course(kit, stone, ends, high + 0.85, 0.24, 0.24);
    if (front !== 'palace') return;
    kit.shape(TRIANGLE, 'trim', stone, [0, high + 0.9, 1.8], [5.6, 1.9, 1]);
    kit.shape(TRIANGLE, 'trim', tinted(stone, 0.72), [0, high + 1.1, 1.84], [4.4, 1.4, 1]);
    kit.box('trim', 0x6d787c, [0, high, -5], [wide - 4, 1.9, 8]);
  });
}

function mansard(kit: StreetKit, stone: number, wide: number, high: number) {
  const [slate, rise] = [0x59636a, 3.2];
  kit.sheet('trim', slate, [-wide / 2, high, -0.5], [wide, 0, 0], [0, rise, -1.5]);
  for (const side of [-1, 1]) {
    kit.box('trim', tinted(stone, 0.86), [side * (wide / 2 - 0.5), high, -3], [1, rise + 2, 2.2]);
    if (kit.fine)
      for (const z of [-3.6, -2.9, -2.2])
        kit.box('trim', 0xa86a4c, [side * (wide / 2 - 0.5), high + rise + 2, z], [0.34, 0.8, 0.34]);
  }
  if (!kit.fine) return;
  const dormers = Math.round(wide / 2.6);
  for (let i = 0; i < dormers; i++) {
    const x = ((i + 0.5) / dormers - 0.5) * (wide - 2.4);
    kit.box('trim', 0xe6e0d2, [x, high + 0.4, -1.1], [1.3, 1.9, 1.4]);
    kit.sheet('trim', 0x44535c, [x - 0.4, high + 0.7, -0.38], [0.8, 0, 0], [0, 1.2, 0]);
    kit.box('trim', slate, [x, high + 2.3, -1.1], [1.6, 0.22, 1.7]);
  }
}

function clockTower(kit: StreetKit, stone: number, high: number) {
  kit.box('trim', stone, [0, high, -4], [12.4, 4.4, 7]);
  kit.box('trim', stone, [0, high + 4.4, -4], [8.6, 9.6, 6]);
  if (!kit.fine) {
    kit.shape(TRIANGLE, 'trim', stone, [0, high + 14, -1], [8, 2, 1]);
    return;
  }
  course(kit, stone, [-6.4, 6.4], high + 4, 0.5, 0.35, -0.5);
  for (const x of [-4.8, -3, 3, 4.8]) kit.sheet('trim', 0x4e5a60, [x - 0.4, high + 1, -0.46], [0.8, 0, 0], [0, 2.3, 0]);
  for (const x of [-3.9, 3.9]) kit.box('trim', stone, [x, high + 4.4, -1.1], [0.9, 10.4, 0.7]);
  riverClock(kit, [0, high + 9.2, -0.92], 2.9);
  course(kit, stone, [-4.5, 4.5], high + 13.7, 0.5, 0.4, -1);
  kit.box('trim', stone, [0, high + 14, -4], [6.2, 2, 4.6]);
  kit.box('trim', stone, [0, high + 16, -4], [3.8, 1.2, 3.2]);
  kit.rod('trim', 0xf2efe6, [0, high + 17.2, -4], [0, high + 23.4, -4], 0.1);
  kit.sheet('trim', 0xd8433f, [0.1, high + 21.2, -4], [2.9, 0.1, 0.4], [0, 1.9, 0]);
}

function terraces(kit: StreetKit, wide: number, high: number) {
  kit.box('trim', 0xe4e7e3, [0, high, -6.5], [wide - 3, 0.35, 11]);
  kit.box('pane', 0x9db6bf, [0, high + 0.35, -7], [wide - 4, 2.7, 9]);
  kit.box('trim', 0xe4e7e3, [0, high + 3, -7], [wide - 3.2, 0.35, 10]);
  for (let i = 0; i < 9; i++) kit.bud('trim', LEAVES[i % 3], [(i / 8 - 0.5) * (wide - 1), high + 0.4, -0.3], 0.55, i);
}

function crane(kit: StreetKit, [x, y, z]: Point) {
  const [yellow, top] = [0xd9b24a, y + 78];
  kit.box('trim', yellow, [x, y, z], [0.9, 78, 0.9]);
  kit.rod('trim', yellow, [x - 30, top + 6, z], [x + 9, top - 2, z], 0.42);
  kit.rod('trim', 0x8d8a80, [x, top + 7, z], [x - 20, top + 4.2, z], 0.12);
  kit.box('trim', 0x8d8a80, [x + 8, top - 4, z], [3, 2.6, 1.4]);
}

function promenade(kit: StreetKit) {
  const rng = makeRng(8101);
  for (const [x, height] of [
    [-42, 8.4],
    [-29.6, 7.6],
    [-24.4, 8.6],
    [-9.4, 7.4],
    [-2, 6.6],
    [10.6, 6.8],
    [16.8, 8.8],
    [21.6, 7.8],
    [28.8, 8.9],
    [33.4, 7.2],
    [44, 8.2],
  ])
    treeInStreet(kit, rng, { species: 'plane', height, colours: LEAVES, bark: 0x7d7464, detail: 0.13 }, [
      x,
      ROAD,
      -3 - rng() * 1.6,
    ]);
  for (const x of [-13, 25.4]) {
    kit.box('trim', 0xb5241d, [x, ROAD, -5.4], [9, 4.3, 2.4]);
    kit.sheet('trim', 0x2b363c, [x - 4.2, ROAD + 2.6, -4.16], [8.4, 0, 0], [0, 0.95, 0]);
    kit.sheet('trim', 0x2b363c, [x - 3.4, ROAD + 0.95, -4.16], [7.4, 0, 0], [0, 0.95, 0]);
  }
}
