import * as THREE from 'three';
import type { Steps } from './in-turns';
import type { UvRect } from './mesh-batch';
import { laterInTurns } from './paint-later';
import { type Ink, PixelSheet, type Region } from './pixel-sheet';
import { makeRng, pickFloat } from './rng';

export type Spray = 'plane' | 'broad' | 'blossom' | 'box' | 'fir' | 'twig' | 'willow' | 'leaf';

const CELL = 256;
const SIDE = CELL * 4;
export const LEAF_CUTOFF = 0.42;

const PLACES: Record<Spray, readonly (readonly [number, number])[]> = {
  plane: [
    [0, 0],
    [1, 0],
  ],
  broad: [
    [2, 0],
    [3, 0],
  ],
  blossom: [
    [0, 1],
    [1, 1],
  ],
  box: [
    [2, 1],
    [3, 1],
  ],
  fir: [
    [0, 2],
    [1, 2],
  ],
  twig: [
    [2, 2],
    [3, 2],
  ],
  willow: [
    [0, 3],
    [1, 3],
  ],
  leaf: [
    [2, 3],
    [3, 3],
  ],
};

type Rng = () => number;
type Edge = (along: number, across: number) => number;
type Spot = readonly [number, number];

interface Pen {
  sheet: PixelSheet;
  region: Region;
  rng: Rng;
}

const BARK: Ink = [86, 76, 66];
const LEAVES_AT_ONCE = 24;

const oval: Edge = (along, across) => 0.33 * Math.sin(Math.PI * Math.min(1, along ** 0.78)) - Math.abs(across);
const blade: Edge = (along, across) => 0.105 * Math.sin(Math.PI * along ** 0.7) - Math.abs(across);

const LOBES = [
  [0, 0.63],
  [0.98, 0.56],
  [1.95, 0.38],
] as const;

const lobed: Edge = (along, across) => {
  const [x, y] = [along - 0.36, across];
  const angle = Math.abs(Math.atan2(y, x));
  let reach = 0.13;
  for (const [towards, length] of LOBES)
    reach = Math.max(reach, 0.13 + (length - 0.13) * Math.max(0, 1 - Math.abs(angle - towards) / 0.66) ** 1.15);
  return (reach - Math.hypot(x, y)) * 0.6;
};

const petals: Edge = (along, across) => {
  const [x, y] = [along - 0.5, across];
  return 0.33 + 0.17 * Math.abs(Math.cos(Math.atan2(y, x) * 2.5)) - Math.hypot(x, y);
};

function stamp({ sheet, region }: Pen, edge: Edge, [x, y]: Spot, angle: number, size: number, ink: Ink) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  sheet.around(region, x + (c * size) / 2, y + (s * size) / 2, size * 0.66, (dx, dy, px, py) => {
    const along = 0.5 + (dx * c + dy * s) / size;
    const across = (dy * c - dx * s) / size;
    if (along < 0 || along > 1) return;
    const cover = edge(along, across) * size + 0.5;
    if (cover <= 0) return;
    const rib = Math.max(0, 1 - Math.abs(across) * size * 0.9) * 0.16;
    const tone = (across > 0 ? 1.04 : 0.9) * (0.86 + 0.2 * along) + rib;
    sheet.blend(px, py, ink[0] * tone, ink[1] * tone, ink[2] * tone, cover);
  });
}

function leafInk(rng: Rng, front: number): Ink {
  const tone = 92 + 116 * front + rng() * 30;
  const sun = (rng() - 0.5) * 22;
  return [tone + sun, tone + 4, tone - 14 - sun];
}

interface Sprig {
  edge: Edge;
  size: readonly [number, number];
  twigs: number;
  each: number;
}

function* sprig(pen: Pen, { edge, size, twigs, each }: Sprig): Steps<void> {
  const { sheet, region, rng } = pen;
  const middle: Spot = [region.x + CELL / 2, region.y + CELL / 2];
  const spots: { at: Spot; angle: number }[] = [];
  for (let i = 0; i < twigs; i++) {
    let angle = (i / twigs) * Math.PI * 2 + rng() * 0.7;
    let at: Spot = [middle[0] + (rng() - 0.5) * 80, middle[1] + (rng() - 0.5) * 80];
    const reach = pickFloat(rng, 56, 108);
    for (let k = 0; k < each; k++) {
      angle += (rng() - 0.5) * 0.5;
      const next: Spot = [at[0] + (Math.cos(angle) * reach) / each, at[1] + (Math.sin(angle) * reach) / each];
      sheet.stroke(region, at, next, 1.5 - (k / each) * 0.8, BARK);
      at = next;
      for (const side of [-1, 1]) {
        spots.push({ at, angle: angle + side * pickFloat(rng, 0.35, 1.35) });
      }
    }
    spots.push({ at, angle });
  }
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const room = CELL / 2 - 4;
  for (const [i, { at, angle }] of spots.entries()) {
    if (i % LEAVES_AT_ONCE === 0) yield;
    const length = pickFloat(rng, size[0], size[1]);
    const tip = Math.hypot(at[0] + Math.cos(angle) * length - middle[0], at[1] + Math.sin(angle) * length - middle[1]);
    if (tip > room) continue;
    stamp(pen, edge, at, angle, length, leafInk(rng, i / spots.length));
  }
}

const GOLDEN = 2.39996;

function* blossomSprig(pen: Pen): Steps<void> {
  const { sheet, region, rng } = pen;
  const middle: Spot = [region.x + CELL / 2, region.y + CELL / 2];
  const bunches = Array.from({ length: 27 }, (_, i) => {
    const [angle, out] = [i * GOLDEN + rng() * 0.6, 100 * Math.sqrt((i + 0.4) / 27)];
    const at: Spot = [middle[0] + Math.cos(angle) * out, middle[1] + Math.sin(angle) * out];
    return { at, half: pickFloat(rng, 13, 23), light: pickFloat(rng, 0.88, 1.03), order: rng() };
  });
  for (const { at } of bunches) sheet.stroke(region, middle, at, 1.1, BARK);
  bunches.sort((a, b) => a.order - b.order);
  for (const { at, half, light } of bunches) {
    yield;
    for (let i = 13; i >= 0; i--) {
      const [turn, out] = [i * GOLDEN + rng(), half * Math.sqrt(i / 14)];
      const size = pickFloat(rng, 11, 16);
      const face = rng() * Math.PI * 2;
      const flower: Spot = [
        at[0] + Math.cos(turn) * out - (Math.cos(face) * size) / 2,
        at[1] + Math.sin(turn) * out - (Math.sin(face) * size) / 2,
      ];
      const tone = light * (253 - (52 * out) / half - rng() * 12);
      stamp(pen, petals, flower, face, size, [tone + 6, tone - (18 * out) / half, tone - (7 * out) / half]);
    }
  }
}

function* bough({ sheet, region, rng }: Pen): Steps<void> {
  const needles = (from: Spot, to: Spot, length: number, tone: number) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const span = Math.hypot(dx, dy);
    const heading = Math.atan2(dy, dx);
    sheet.stroke(region, from, to, 1.6, [96, 78, 62]);
    for (let d = 0; d < span; d += 1.7) {
      const at: Spot = [from[0] + (dx * d) / span, from[1] + (dy * d) / span];
      const shorter = length * (1 - (0.55 * d) / span) * pickFloat(rng, 0.75, 1.1);
      for (const side of [-1, 1]) {
        const angle = heading + side * pickFloat(rng, 0.5, 0.95);
        const light = tone * pickFloat(rng, 0.72, 1.12);
        sheet.stroke(
          region,
          at,
          [at[0] + Math.cos(angle) * shorter, at[1] + Math.sin(angle) * shorter],
          0.95,
          [light * 0.94, light, light * 0.92],
          0.95
        );
      }
    }
  };
  const x = region.x + CELL / 2;
  const [foot, top] = [region.y + 4, region.y + CELL - 26];
  for (let i = 0; i < 11; i++) {
    const t = i / 11;
    for (const side of [-1, 1]) {
      const y = foot + (top - foot) * (t * 0.9 + rng() * 0.03);
      const reach = (1 - t * 0.78) * pickFloat(rng, 84, 108);
      needles([x, y], [x + side * reach * 0.86, y + reach * pickFloat(rng, 0.5, 0.7)], 15, 130 + 60 * rng());
      yield;
    }
  }
  needles([x, foot], [x, top], 17, 205);
}

function* bareTwigs({ sheet, region, rng }: Pen): Steps<void> {
  const fork = (from: Spot, angle: number, length: number, half: number, order: number) => {
    const bend = angle + (rng() - 0.5) * 0.4;
    const to: Spot = [from[0] + Math.cos(bend) * length, from[1] + Math.sin(bend) * length];
    const tone = pickFloat(rng, 150, 205);
    sheet.stroke(region, from, to, half, [tone, tone * 0.95, tone * 0.9]);
    if (order === 0) return;
    const shoots = order > 2 ? 3 : 2;
    for (let i = 0; i < shoots; i++)
      fork(to, bend + (i - (shoots - 1) / 2) * pickFloat(rng, 0.5, 0.85), length * 0.76, half * 0.72, order - 1);
  };
  yield;
  fork([region.x + CELL / 2, region.y + 2], Math.PI / 2, 62, 2.6, 4);
}

function* hangingStrands(pen: Pen): Steps<void> {
  const { sheet, region, rng } = pen;
  for (let i = 0; i < 12; i++) {
    yield;
    let at: Spot = [region.x + 20 + i * 19.6 + (rng() - 0.5) * 11, region.y + CELL - 2];
    const steps = Math.round(pickFloat(rng, 15, 30));
    const lean = (rng() - 0.5) * 0.12;
    for (let k = 0; k < steps; k++) {
      const next: Spot = [at[0] + lean * 8 + Math.sin(k * 0.5 + i) * 0.7, at[1] - 8.2];
      sheet.stroke(region, at, next, 0.9, [120, 116, 84]);
      const side = k % 2 ? 1 : -1;
      const front = rng();
      stamp(
        pen,
        blade,
        next,
        -Math.PI / 2 + side * pickFloat(rng, 0.25, 0.7),
        pickFloat(rng, 19, 27),
        leafInk(rng, front)
      );
      at = next;
    }
  }
}

const PAINT: Record<Spray, (pen: Pen, variant: number) => Steps<void>> = {
  plane: (pen) => sprig(pen, { edge: lobed, size: [17, 28], twigs: 18, each: 8 }),
  broad: (pen) => sprig(pen, { edge: oval, size: [12, 18], twigs: 25, each: 10 }),
  blossom: blossomSprig,
  *box(pen) {
    yield* sprig(pen, { edge: oval, size: [11, 16], twigs: 24, each: 11 });
    yield* sprig(pen, { edge: oval, size: [10, 15], twigs: 24, each: 11 });
  },
  fir: bough,
  twig: bareTwigs,
  willow: hangingStrands,
  *leaf(pen, variant) {
    yield;
    const { region } = pen;
    stamp(pen, variant ? oval : lobed, [region.x + 10, region.y + CELL / 2], 0, CELL - 20, [226, 226, 214]);
  },
};

interface FoliageSheet {
  texture: THREE.DataTexture;
  rects: Record<Spray, readonly UvRect[]>;
}

let sheet: FoliageSheet | null = null;

export function foliageSheet(): FoliageSheet {
  if (sheet) return sheet;
  const picture = new PixelSheet(SIDE, SIDE, [150, 152, 128]);
  const pieces: (() => void)[] = [];
  const paint = (name: Spray) =>
    PLACES[name].map(([column, row], variant) => {
      const region = { x: column * CELL, y: row * CELL, w: CELL, h: CELL };
      const rng = makeRng(name.length * 7001 + column * 31 + row * 977);
      pieces.push(laterInTurns(() => PAINT[name]({ sheet: picture, region, rng }, variant)));
      return picture.rect(region);
    });
  const rects = {
    plane: paint('plane'),
    broad: paint('broad'),
    blossom: paint('blossom'),
    box: paint('box'),
    fir: paint('fir'),
    twig: paint('twig'),
    willow: paint('willow'),
    leaf: paint('leaf'),
  };
  sheet = { texture: picture.texture(pieces, { solidAt: LEAF_CUTOFF, cell: CELL }), rects };
  return sheet;
}

const BARK_SIDE = 256;
const ROWS_AT_ONCE = 32;
const PLATES = { across: 20, up: 6 } as const;

interface BarkMaps {
  colour: THREE.DataTexture;
  relief: THREE.DataTexture;
}

let bark: BarkMaps | null = null;

function* paintBark(colour: PixelSheet, relief: PixelSheet): Steps<void> {
  const rng = makeRng(4409);
  const plates = Array.from({ length: PLATES.across * PLATES.up }, () => [rng(), rng(), rng()] as const);
  const height = new Float32Array(BARK_SIDE * BARK_SIDE);
  for (let y = 0; y < BARK_SIDE; y++) {
    if (y % ROWS_AT_ONCE === 0) yield;
    for (let x = 0; x < BARK_SIDE; x++) {
      const [u, v] = [x / BARK_SIDE, y / BARK_SIDE];
      const drift = 0.02 * Math.sin(v * Math.PI * 4) + 0.012 * Math.sin(v * Math.PI * 10 + u * Math.PI * 2);
      const [gx, gy] = [(u + drift + 1) * PLATES.across, v * PLATES.up];
      let [first, second, plate] = [9, 9, 0];
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const [cx, cy] = [Math.floor(gx) + i, Math.floor(gy) + j];
          const row = (cy + PLATES.up) % PLATES.up;
          const [ox, oy, tone] = plates[row * PLATES.across + (cx % PLATES.across)];
          const d = Math.hypot(cx + ox - gx, cy + oy - gy);
          if (d < first) [first, second, plate] = [d, first, tone];
          else if (d < second) second = d;
        }
      }
      const crack = Math.min(1, (second - first) * 1.7);
      height[y * BARK_SIDE + x] = crack * (0.62 + 0.38 * plate);
    }
  }
  const at = (x: number, y: number) =>
    height[((y + BARK_SIDE) % BARK_SIDE) * BARK_SIDE + ((x + BARK_SIDE) % BARK_SIDE)];
  const slope = new THREE.Vector3();
  for (let y = 0; y < BARK_SIDE; y++) {
    if (y % ROWS_AT_ONCE === 0) yield;
    for (let x = 0; x < BARK_SIDE; x++) {
      const h = at(x, y);
      const tone = 128 + 84 * h + (rng() - 0.5) * 22;
      colour.blend(x, y, tone, tone * 0.985, tone * 0.95, 1);
      slope.set((at(x - 1, y) - at(x + 1, y)) * 1.5, (at(x, y - 1) - at(x, y + 1)) * 1.5, 1).normalize();
      relief.blend(x, y, slope.x * 127 + 128, slope.y * 127 + 128, slope.z * 127 + 128, 1);
    }
  }
}

export function barkMaps(): BarkMaps {
  if (bark) return bark;
  const colour = new PixelSheet(BARK_SIDE, BARK_SIDE, [0, 0, 0]);
  const relief = new PixelSheet(BARK_SIDE, BARK_SIDE, [0, 0, 0]);
  const paint = laterInTurns(() => paintBark(colour, relief));
  const tiled = (picture: PixelSheet, space: THREE.ColorSpace) => {
    const texture = picture.texture([paint]);
    texture.colorSpace = space;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  };
  bark = { colour: tiled(colour, THREE.SRGBColorSpace), relief: tiled(relief, THREE.NoColorSpace) };
  return bark;
}
