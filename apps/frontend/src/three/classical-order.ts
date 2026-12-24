import { DRUM, fieldUnder, flatUv, made, type Quad, spansOf } from './front-shapes';
import { lathed } from './lathe';
import { block, course, flutedShaft, teeth } from './masonry';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';

const FLUTED = flutedShaft(20, 3);
const ATTIC_BASE = lathed(
  [
    [1.36, 0],
    [1.42, 0.08],
    [1.36, 0.18],
    [1.18, 0.21],
    [1.16, 0.27],
    [1.26, 0.33],
    [1.22, 0.42],
    [1.02, 0.46],
    [1, 0.5],
  ],
  16
);
const BELL = lathed(
  [
    [0.8, 0],
    [0.92, 0],
    [0.92, 0.06],
    [0.85, 0.08],
    [0.86, 0.6],
    [1.02, 0.86],
    [1.22, 1],
  ],
  12
);
const BLADE = [
  [0, 0, 0.5],
  [0.5, 0.04, 0.46],
  [0.82, 0.17, 0.34],
  [1, 0.4, 0.2],
  [0.9, 0.5, 0.08],
] as const;
const ACANTHUS = made(
  BLADE.slice(1).map(([y1, z1, w1], i): Quad => {
    const [y0, z0, w0] = BLADE[i];
    return [
      [-w0, y0, z0],
      [w0, y0, z0],
      [w1, y1, z1],
      [-w1, y1, z1],
    ];
  }),
  flatUv
);

function gable(rise: (x: number) => number, steps: number, band: number) {
  const line = Array.from({ length: steps + 1 }, (_, i) => [i / steps - 0.5, rise(i / steps - 0.5)] as const);
  const rim = spansOf(line).flatMap(([[x0, y0], [x1, y1]]): Quad[] => [
    [
      [x0, y0, 1],
      [x1, y1, 1],
      [x1, y1 + band, 1],
      [x0, y0 + band, 1],
    ],
    [
      [x0, y0 + band, 1],
      [x1, y1 + band, 1],
      [x1, y1 + band, 0],
      [x0, y0 + band, 0],
    ],
    [
      [x0, y0, 0],
      [x1, y1, 0],
      [x1, y1, 1],
      [x0, y0, 1],
    ],
  ]);
  return { field: made(fieldUnder(line), flatUv), rim: made(rim, flatUv) };
}

const HEADS = {
  gable: gable((x) => 1 - 2 * Math.abs(x), 2, 0.2),
  bow: gable((x) => 1 - 4 * x * x, 8, 0.2),
  broad: gable((x) => 1 - 2 * Math.abs(x), 2, 0.13),
};

export interface Dressing {
  stone: Shade;
  trim: Shade;
  snow?: Shade;
}

export function pediment(
  kit: StreetKit,
  kind: keyof typeof HEADS,
  { stone, trim, snow }: Dressing,
  [x, y, z]: Point,
  [width, rise, depth]: Point
): void {
  const { field, rim } = HEADS[kind];
  kit.shape(field, 'trim', stone, [x, y, z + depth * (kind === 'broad' ? 0.62 : 0.3)], [width, rise, 1]);
  kit.shape(rim, 'trim', trim, [x, y, z], [width * 1.02, rise, depth]);
  if (snow === undefined) return;
  const lift = rise * (kind === 'broad' ? 0.13 : 0.2);
  kit.shape(rim, 'trim', snow, [x, y + lift, z], [width * 1.02, rise * 0.99, depth * 1.02]);
}

function capital(kit: StreetKit, stone: Shade, [x, y, z]: Point, r: number, high: number) {
  const core = kit.fine ? stone : shade(stone).clone().multiplyScalar(0.6);
  kit.at(x, y, z, 0, () => {
    kit.shape(BELL, 'trim', core, [0, 0, 0], [r, high * 0.86, r]);
    for (let i = 0; i < 16; i++) {
      const upper = i % 2;
      kit.at(0, 0, 0, (i / 16) * Math.PI * 2, () =>
        kit.shape(ACANTHUS, 'trim', stone, [0, 0, r * 0.88], [r * 0.4, high * (upper ? 0.7 : 0.4), r * 0.62])
      );
    }
    for (const [sx, sz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      kit.bud('trim', stone, [sx * r * 1.02, high * 0.76, sz * r * 1.02], r * 0.22, 0.4);
    block(kit, 'trim', stone, [0, high * 0.86, 0], [r * 2.5, high * 0.14, r * 2.5]);
  });
}

/** `height` takes in the base and the capital, `r` is the radius at the foot. */
export function corinthian(
  kit: StreetKit,
  stone: Shade,
  [x, y, z]: Point,
  r: number,
  height: number,
  crown: Shade = stone
): void {
  const [plinth, head] = [r * 0.34, r * 2.3];
  block(kit, 'trim', stone, [x, y, z], [r * 2.8, plinth, r * 2.8]);
  const foot = y + plinth + r * 0.5;
  const top = y + height - head;
  kit.shape(ATTIC_BASE, 'trim', stone, [x, y + plinth, z], [r, r, r]);
  // Flutes this fine are only noise at the low tier's pixels.
  const plain = !kit.fine && r < 0.8;
  kit.shape(plain ? DRUM : FLUTED, 'trim', stone, [x, foot, z], [r, top - foot, r]);
  capital(kit, crown, [x, top, z], r, head);
}

export function pilaster(
  kit: StreetKit,
  stone: Shade,
  x: number,
  y: number,
  [width, height]: readonly [number, number],
  z = 0
): void {
  const head = width * 1.05;
  const out = width * 0.26;
  block(kit, 'trim', stone, [x, y, z + out * 0.8], [width * 1.35, width * 0.36, out * 1.6]);
  if (!kit.fine) {
    kit.box('trim', stone, [x, y, z + out / 2], [width, height, out]);
    block(kit, 'trim', stone, [x, y + height - head * 0.7, z + out * 0.8], [width * 1.3, head * 0.7, out * 1.6]);
    return;
  }
  block(kit, 'trim', stone, [x, y + width * 0.36, z + out * 0.65], [width * 1.16, width * 0.2, out * 1.3]);
  const [foot, top] = [y + width * 0.56, y + height - head];
  kit.box('trim', stone, [x, foot, z + out / 2], [width, top - foot, out]);
  for (let i = 0; i < 5; i++)
    kit.box('trim', stone, [x + (i / 4 - 0.5) * width * 0.86, foot, z + out + 0.02], [width * 0.1, top - foot, 0.04]);
  block(kit, 'trim', stone, [x, top, z + out * 0.6], [width * 1.06, head * 0.1, out * 1.2]);
  kit.box('trim', stone, [x, top, z + out / 2], [width * 0.96, head * 0.9, out]);
  for (const [at, high] of [
    [-0.34, 0.45],
    [0, 0.45],
    [0.34, 0.45],
    [-0.17, 0.74],
    [0.17, 0.74],
  ])
    kit.shape(ACANTHUS, 'trim', stone, [x + at * width, top, z + out], [width * 0.19, head * high, width * 0.34]);
  for (const side of [-1, 1])
    kit.bud('trim', stone, [x + side * width * 0.5, top + head * 0.74, z + out * 1.1], width * 0.13, 0.4);
  block(kit, 'trim', stone, [x, top + head * 0.86, z + out * 0.8], [width * 1.34, head * 0.14, out * 1.7]);
}

export function entablature(
  kit: StreetKit,
  { stone, trim, snow }: Dressing,
  [from, to]: readonly [number, number],
  y: number,
  high: number,
  z = 0
): void {
  const w = to - from;
  const out = high * 0.55;
  course(kit, trim, [from, to], y, high * 0.3, high * 0.16, z);
  kit.sheet('trim', stone, [from, y + high * 0.2, z + high * 0.08], [w, 0, 0], [0, high * 0.52, 0]);
  if (kit.fine) {
    const count = Math.round(w / (high * 0.34));
    teeth(kit, trim, [from, to], count, y + high * 0.58, [0.52, high * 0.14, high * 0.3], z);
  }
  course(kit, trim, [from, to], y + high * 0.72, high * 0.28, out, z);
  if (snow !== undefined) kit.box('trim', snow, [(from + to) / 2, y + high * 0.93, z + out / 2], [w, high * 0.1, out]);
}

export interface Porch {
  columns: number;
  spacing: number;
  foot: number;
  head: number;
  /** From the wall at z = 0 to the columns. */
  out: number;
  r: number;
  rise: number;
}

export function portico(
  kit: StreetKit,
  dressing: Dressing,
  { columns, spacing, foot, head, out, r, rise }: Porch
): void {
  const { stone } = dressing;
  const half = ((columns - 1) / 2) * spacing + r * 1.8;
  const [front, high] = [out + r * 0.8, r * 2.7];
  for (let i = 0; i < columns; i++)
    corinthian(kit, stone, [(i - (columns - 1) / 2) * spacing, foot, out], r, head - foot);
  block(kit, 'trim', stone, [0, head, front / 2], [half * 2, high, front]);
  entablature(kit, dressing, [-half, half], head, high, front);
  if (kit.fine)
    for (const side of [-1, 1])
      kit.at(side * half, 0, front / 2, (side * Math.PI) / 2, () =>
        entablature(kit, dressing, [-front / 2, front / 2], head, high)
      );
  pediment(kit, 'broad', dressing, [0, head + high * 0.96, 0], [half * 2 + high, rise, front + high * 0.52]);
}
