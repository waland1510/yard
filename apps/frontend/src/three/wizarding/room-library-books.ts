import { makeRng } from '../rng';
import type { Spot } from '../tube-light';
import { type Alcove, CLOTH, type Corners, type Crop, TONES } from './room-library-kit';
import { CLOTH_NAMES, type LibraryPrint, SIZES } from './room-library-prints';
import { type Cloth, COVERED, type Cover, STRIP, VOLUMES, type Volume, volumeOf } from './room-library-spines';
import { quads } from './room-nook';

const swatch = (cloth: Cloth): Crop => {
  const i = CLOTH_NAMES.indexOf(cloth);
  return [(i + 0.25) / CLOTH_NAMES.length, 0.25, (i + 0.75) / CLOTH_NAMES.length, 0.75];
};
const spineOf = ({ strip, from, wide, tall }: Volume): readonly [LibraryPrint, Crop] => [
  strip ? 'spinesB' : 'spinesA',
  [from / STRIP.long, 0, (from + wide) / STRIP.long, tall / STRIP.tall],
];
const EDGES: Crop = [0, 1, 1, 0];

const APART = 0.65;
export class Dealer {
  private readonly rng: () => number;
  private readonly waiting: Volume[];

  constructor(seed = 0) {
    this.rng = makeRng(seed * 31 + 11);
    this.waiting = VOLUMES.map((book) => [this.rng(), book] as const)
      .sort(([a], [b]) => a - b)
      .map(([, book]) => book);
  }

  book(room = 1): Volume {
    const { waiting, rng } = this;
    const at = waiting.findIndex(({ tall }) => tall <= room);
    const [book] = waiting.splice(Math.max(0, at), 1);
    waiting.splice(Math.ceil(waiting.length * (APART + rng() * (1 - APART))), 0, book);
    return book;
  }
}

interface Open {
  left?: boolean;
  right?: boolean;
  cover?: Cover;
}

function upright(den: Alcove, book: Volume, [x, y, z]: Spot, { left = false, right = false, cover }: Open = {}) {
  const { wide, tall, deep, cloth } = book;
  const [print, crop] = spineOf(book);
  const [r, top, back] = [x + wide, y + tall, z - deep];
  const back4: Corners = [
    [x, y, z],
    [r, y, z],
    [r, top, z],
    [x, top, z],
  ];
  den.quad(print, back4, crop, 0.42);
  den.quad(
    'leaves',
    [
      [x, top, z],
      [r, top, z],
      [r, top, back],
      [x, top, back],
    ],
    EDGES
  );
  if (left)
    den.quad(
      'cloths',
      [
        [x, y, back],
        [x, y, z],
        [x, top, z],
        [x, top, back],
      ],
      swatch(cloth)
    );
  if (right)
    den.quad(
      cover ?? 'cloths',
      [
        [r, y, z],
        [r, y, back],
        [r, top, back],
        [r, top, z],
      ],
      cover ? undefined : swatch(cloth)
    );
}

interface Lying {
  sides?: boolean;
  back?: boolean;
  cover?: Cover;
  turn?: number;
}
export function lying(
  den: Alcove,
  book: Volume,
  at: Spot,
  { sides = true, back = false, cover, turn = 0 }: Lying = {}
) {
  const { wide: thick, tall: long, deep, cloth } = book;
  const here = den.at(at, turn);
  const [half, top] = [long / 2, thick];
  const [print, crop] = spineOf(book);
  here.quad(
    print,
    [
      [half, 0, 0],
      [half, top, 0],
      [-half, top, 0],
      [-half, 0, 0],
    ],
    crop,
    0.3
  );
  const lid: Corners = [
    [-half, top, 0],
    [half, top, 0],
    [half, top, -deep],
    [-half, top, -deep],
  ];
  if (cover) here.quad(cover, [lid[1], lid[2], lid[3], lid[0]]);
  else here.quad('cloths', lid, swatch(cloth));
  if (sides) {
    here.quad(
      'leaves',
      [
        [half, 0, 0],
        [half, 0, -deep],
        [half, top, -deep],
        [half, top, 0],
      ],
      [0.12, 0, 0.88, 0.9]
    );
    here.quad(
      'leaves',
      [
        [-half, 0, -deep],
        [-half, 0, 0],
        [-half, top, 0],
        [-half, top, -deep],
      ],
      [0.12, 0, 0.88, 0.9]
    );
  }
  if (back)
    here.quad(
      'leaves',
      [
        [half, 0, -deep],
        [-half, 0, -deep],
        [-half, top, -deep],
        [half, top, -deep],
      ],
      [0.12, 0, 0.88, 0.9]
    );
}

const RIBBONS = [TONES.rust, TONES.lilac, TONES.ochre] as const;
function ribbon(den: Alcove, [x, y, z]: Spot, long: number, ink = 0) {
  const w = 0.0055;
  const strip = (from: Spot, to: Spot): Spot[] => [
    [from[0] - w, from[1], from[2]],
    [from[0] + w, from[1], from[2]],
    [to[0] + w, to[1], to[2]],
    [to[0] - w, to[1], to[2]],
  ];
  const knee: Spot = [x + 0.002, y, z + 0.026];
  den.shape(
    quads([strip([x, y + 0.012, z], knee), strip(knee, [x + 0.006, y - long, z + 0.03])]),
    RIBBONS[ink % RIBBONS.length],
    undefined,
    CLOTH
  );
}

export function pile(den: Alcove, dealer: Dealer, [x, y, z]: Spot, count: number, seed: number, open: Lying = {}) {
  const rng = makeRng(seed);
  const { cover } = open;
  const books = Array.from({ length: cover ? count - 1 : count }, () => dealer.book()).sort((a, b) => b.tall - a.tall);
  if (cover) books.push(volumeOf(COVERED[cover]));
  let high = y;
  books.forEach((book, i) => {
    const last = i === count - 1;
    const at: Spot = [x + (rng() - 0.5) * 0.02, high, z - rng() * 0.014];
    lying(den, book, at, { ...open, cover: last ? cover : undefined, turn: (rng() - 0.5) * 0.12 });
    high += book.wide;
  });
  return books;
}

export type Filling = 'full' | 'lean' | 'pile' | 'pileFirst' | 'gap' | 'far';
interface Shelf {
  from: number;
  to: number;
  y: number;
  room: number;
  z: number;
  filling: Filling;
  seed: number;
  free?: boolean;
  cover?: Cover;
  part?: number;
}

const PARTS = 6;
export function shelfOfBooks(
  den: Alcove,
  dealer: Dealer,
  { from, to, y, room, z, filling, seed, free, cover, part = seed }: Shelf
) {
  if (filling === 'far' || !(den.fine || free)) {
    const strip = part % PARTS < PARTS / 2 ? 0 : 1;
    const books = VOLUMES.filter((book) => book.strip === strip);
    const at = ((part % (PARTS / 2)) * STRIP.long) / (PARTS / 2);
    const start = Math.max(...books.map((book) => book.from).filter((left) => left <= at));
    const end = Math.max(...books.map((book) => book.from + book.wide).filter((right) => right <= start + to - from));
    const [last, top] = [from + end - start, y + Math.min(room, STRIP.tall)];
    den.quad(
      strip ? 'spinesB' : 'spinesA',
      [
        [from, y, z - 0.02],
        [last, y, z - 0.02],
        [last, top, z - 0.02],
        [from, top, z - 0.02],
      ],
      [start / STRIP.long, 0, end / STRIP.long, Math.min(1, room / STRIP.tall)]
    );
    return;
  }
  const rng = makeRng(seed * 7919 + 13);
  const stacked = filling === 'pile' || filling === 'pileFirst';
  const spare = stacked ? 0.235 : filling === 'lean' ? 0.1 : filling === 'gap' ? 0.14 : 0;
  const [start, end] = filling === 'pileFirst' ? [from + spare, to] : [from, to - spare];
  const tallest = room - 0.012;
  const row: { book: Volume; x: number; z: number }[] = [];
  let x = start + 0.002;
  for (let book = dealer.book(tallest); x + book.wide < end; book = dealer.book(tallest)) {
    row.push({ book, x, z: z - 0.018 - rng() * 0.016 });
    x += book.wide + 0.0008;
  }
  row.forEach(({ book, x: at, z: out }, i) => {
    const hides = (other?: (typeof row)[number]) =>
      other !== undefined && other.book.tall > book.tall - 0.004 && other.z > out - 0.005;
    upright(den, book, [at, y, out], {
      left: !hides(row[i - 1]) && (free || i > 0 || at > from + 0.02),
      right: !hides(row[i + 1]) && (free || i < row.length - 1 || to - at - book.wide > 0.02),
    });
    if ((seed * 5 + i * 3) % 23 === 0) ribbon(den, [at + book.wide / 2, y, out], 0.03 + rng() * 0.05, seed + i);
  });
  if (stacked) {
    const middle = filling === 'pile' ? to - spare / 2 + 0.004 : from + spare / 2 - 0.004;
    pile(den, dealer, [middle, y, z - 0.02], room > 0.22 ? 4 : 3, seed + 5);
    return;
  }
  if (filling === 'full') return;
  const leaning = cover ? volumeOf(COVERED[cover]) : dealer.book(tallest - 0.01);
  const tilt = filling === 'lean' ? 0.2 : 0.3;
  const foot = x + leaning.tall * Math.sin(tilt) + 0.001;
  if (foot + leaning.wide * Math.cos(tilt) > to - 0.004) return;
  upright(den.tilted([foot, y, z - 0.026], [0, 0, tilt]), leaning, [0, 0, 0], { left: true, right: true, cover });
}

type Lift = (x: number) => number;
export function openBook(den: Alcove, name: LibraryPrint, at: Spot, turn = 0, size = 1, cover: number = TONES.rust) {
  const [wide, tall] = SIZES[name];
  const [half, long] = [(wide / 2) * size, tall * size];
  const here = den.at(at, turn);
  const lift: Lift = (x) =>
    0.008 +
    0.02 * size * Math.sin(Math.min(1, Math.abs(x) / (half * 0.42)) * (Math.PI / 2)) -
    0.014 * size * (Math.abs(x) / half) ** 2;
  const steps = den.fine ? [0, 0.18, 0.5, 1] : [0, 0.4, 1];
  const rim: Spot[][] = [];
  for (const side of [-1, 1])
    for (let i = 0; i + 1 < steps.length; i++) {
      const [a, b] = side > 0 ? [steps[i], steps[i + 1]] : [-steps[i + 1], -steps[i]];
      const [xa, xb] = [a * half, b * half];
      here.quad(
        name,
        [
          [xa, lift(xa), long / 2],
          [xb, lift(xb), long / 2],
          [xb, lift(xb), -long / 2],
          [xa, lift(xa), -long / 2],
        ],
        [(a + 1) / 2, 0, (b + 1) / 2, 1]
      );
      for (const end of [1, -1])
        rim.push([
          [xa, 0.004, (end * long) / 2],
          [xb, 0.004, (end * long) / 2],
          [xb, lift(xb), (end * long) / 2],
          [xa, lift(xa), (end * long) / 2],
        ]);
    }
  for (const side of [-1, 1])
    rim.push([
      [side * half, 0.004, -long / 2],
      [side * half, 0.004, long / 2],
      [side * half, lift(half), long / 2],
      [side * half, lift(half), -long / 2],
    ]);
  here.shape(quads(rim), 0xd9c79c, undefined, { gloss: 0.1 });
  here.box([half * 2 + 0.016, 0.006, long + 0.014], cover, [0, 0.003, 0], CLOTH);
}
