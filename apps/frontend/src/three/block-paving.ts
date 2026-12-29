import { coloured, type Skin } from './ground-skins';
import type { Steps } from './in-turns';
import { makeRng } from './rng';
import { clouds, courses, eachTexel, packRelief } from './surface-noise';

type Rgb = readonly [number, number, number];

const STONE: readonly Rgb[] = [
  [139, 130, 113],
  [131, 125, 112],
  [122, 119, 111],
  [145, 134, 114],
  [128, 118, 103],
  [118, 117, 113],
];

interface Blockwork {
  seed: number;
  rows: number;
  /** A share of the tile, not metres. */
  lengths: readonly [number, number];
  uneven: number;
  /** All in metres, down to `lean`; `joint` is half the gap between two blocks. */
  joint: number;
  arris: number;
  depth: number;
  riven: number;
  lean: number;
  tones: readonly Rgb[];
  tile: number;
}

function* blockwork(size: number, recipe: Blockwork): Steps<Skin> {
  const { seed, rows, lengths, uneven, joint, arris, depth, riven, lean, tones, tile } = recipe;
  const rng = makeRng(seed);
  const texel = tile / size;
  const height = new Float32Array(size * size);
  const tone = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const dry = new Float32Array(size * size);
  const face = yield* clouds(size, 12, 6, rng, 0.62);
  const stains = yield* clouds(size, 3, 5, rng, 0.6);
  const paint = new Float32Array(size * size * 3);
  const wobble = yield* clouds(size, 32, 3, rng);
  const blocks = courses(size, rows, [lengths[0] * size, lengths[1] * size], uneven, rng);
  for (const block of blocks) {
    yield;
    const colour = tones[Math.floor(rng() * tones.length)];
    const light = 0.93 + rng() * 0.13;
    const [leanX, leanY] = [(rng() - 0.5) * lean, (rng() - 0.5) * lean];
    const lift = (rng() - 0.5) * lean * 0.6;
    const wear = 0.6 + rng() * 0.9;
    const worn = (joint + arris * wear) / texel;
    const gap = joint / texel;
    const polish = 0.72 + rng() * 0.28;
    const settled = Math.max(0, (-lift / (lean * 0.3) - 0.45) / 0.55);
    let n = 0;
    eachTexel(size, block, (i, dx, dy) => {
      const [tx, ty] = [n % block.w, Math.floor(n / block.w)];
      n++;
      const [ax, ay] = [Math.max(0, worn - dx), Math.max(0, worn - dy)];
      const edge = Math.hypot(ax, ay) + wobble[i] * gap * 0.55;
      const rim = Math.min(1, Math.max(0, edge / worn));
      const sunk = edge > worn - gap ? 1 : 0;
      const leaning = (tx / block.w - 0.5) * leanX + (ty / block.h - 0.5) * leanY + lift;
      height[i] = sunk ? -depth + face[i] * 0.0008 : leaning + face[i] * riven - rim ** 3 * depth * 0.75;
      const mark = light * (1 + face[i] * 0.075 + stains[i] * 0.075) * (1 - 0.2 * rim ** 3);
      const dirt = sunk ? 0.54 + wobble[i] * 0.08 : mark;
      tone[i] = sunk ? 0.2 : 0.5 + face[i] * 0.08;
      rough[i] = sunk ? 1 : polish + face[i] * 0.05;
      dry[i] = 1 - settled * 0.24;
      paint[i * 3] = colour[0] * dirt;
      paint[i * 3 + 1] = colour[1] * dirt;
      paint[i * 3 + 2] = colour[2] * dirt * (sunk ? 0.92 : 1);
    });
  }
  for (let i = 0; i < height.length; i++) height[i] /= texel;
  return {
    size,
    colour: yield* coloured(size, (i, put) => put(paint[i * 3], paint[i * 3 + 1], paint[i * 3 + 2], dry[i])),
    *carve() {
      return { size, data: yield* packRelief(height, size, rough, tone) };
    },
  };
}

export function* flagstones(size: number, tile: number): Steps<Skin> {
  const skin = yield* blockwork(size, {
    seed: 777,
    rows: 7,
    lengths: [0.13, 0.25],
    uneven: 0.28,
    joint: 0.0055,
    arris: 0.011,
    depth: 0.009,
    riven: 0.0014,
    lean: 0.007,
    tones: STONE,
    tile,
  });
  const rng = makeRng(778);
  const spot = (count: number, radius: number, by: number) => {
    for (let n = 0; n < count; n++) {
      const [cx, cy] = [rng() * size, rng() * size];
      const r = (radius * (0.6 + rng() * 0.8) * size) / tile;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) {
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const far = Math.hypot(x - cx, y - cy) / r;
          if (far >= 1) continue;
          const at = ((y & (size - 1)) * size + (x & (size - 1))) * 4;
          const k = 1 + by * Math.min(1, (1 - far) * 3);
          for (let c = 0; c < 3; c++) skin.colour[at + c] = Math.min(255, skin.colour[at + c] * k);
        }
      }
    }
  };
  yield;
  spot(70, 0.014, -0.3);
  spot(24, 0.012, 0.18);
  spot(9, 0.1, -0.12);
  return skin;
}

export const setts = (size: number, tile: number): Steps<Skin> =>
  blockwork(size, {
    seed: 4111,
    rows: 24,
    lengths: [0.05, 0.075],
    uneven: 0.2,
    joint: 0.005,
    arris: 0.022,
    depth: 0.016,
    riven: 0.0022,
    lean: 0.007,
    tones: [
      [104, 101, 98],
      [92, 91, 92],
      [114, 108, 101],
      [98, 92, 88],
      [84, 85, 88],
    ],
    tile,
  });

const CHIPS: readonly Rgb[] = [
  [217, 138, 146],
  [232, 185, 164],
  [143, 184, 180],
  [201, 162, 92],
  [185, 166, 198],
  [140, 128, 136],
  [255, 255, 255],
  [168, 196, 216],
];

export function* terrazzo(size: number, tile: number): Steps<Skin> {
  const rng = makeRng(66);
  const across = 6;
  const slab = size / across;
  const joint = 0.004 / (tile / size);
  const cloud = yield* clouds(size, 4, 6, rng, 0.6);
  const tint = Array.from({ length: across * across }, () => 0.95 + rng() * 0.09);
  const paint = new Float32Array(size * size * 3);
  const rough = new Float32Array(size * size).fill(0.8);
  const height = new Float32Array(size * size);
  const wrap = size - 1;
  for (let i = 0; i < size * size; i++) {
    const v = 219 * (1 + cloud[i] * 0.035);
    paint[i * 3] = v * 1.03;
    paint[i * 3 + 1] = v;
    paint[i * 3 + 2] = v * 0.955;
  }
  const chips = Math.round(7600 * (tile / 4) ** 2);
  for (let n = 0; n < chips; n++) {
    if (n % 700 === 0) yield;
    const [cx, cy] = [rng() * size, rng() * size];
    const reach = ((0.004 + rng() ** 2.6 * 0.026) / tile) * size;
    const colour = CHIPS[Math.floor(rng() * CHIPS.length)];
    const cover = 0.55 + rng() * 0.35;
    const gloss = 0.5 + rng() * 0.2;
    const corners = Array.from({ length: 5 }, () => 0.55 + rng() * 0.5);
    const turn = rng() * Math.PI * 2;
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
      for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
        const [dx, dy] = [x - cx, y - cy];
        const at = ((Math.atan2(dy, dx) + turn + Math.PI * 2) / (Math.PI * 2)) * 5;
        const edge = corners[Math.floor(at) % 5] * (1 - (at % 1)) + corners[(Math.floor(at) + 1) % 5] * (at % 1);
        const share = Math.min(1, edge * reach - Math.hypot(dx, dy) + 0.5) * cover;
        if (share <= 0) continue;
        const i = (y & wrap) * size + (x & wrap);
        for (let c = 0; c < 3; c++) paint[i * 3 + c] += (colour[c] - paint[i * 3 + c]) * share;
        rough[i] += (gloss - rough[i]) * share;
      }
    }
  }
  for (let y = 0, i = 0; y < size; y++) {
    if (y % 64 === 0) yield;
    const row = Math.floor(y / slab);
    const dy = Math.min(y % slab, slab - (y % slab));
    for (let x = 0; x < size; x++, i++) {
      const along = (x + (row % 2) * slab * 0.5) % size;
      const dx = Math.min(along % slab, slab - (along % slab));
      const gap = Math.min(1, Math.max(0, (joint * 2 - Math.min(dx, dy)) / joint));
      const shade = tint[row * across + Math.floor(along / slab)] * (1 - 0.42 * gap);
      for (let c = 0; c < 3; c++) paint[i * 3 + c] *= shade;
      rough[i] += (1 - rough[i]) * gap;
      height[i] = -gap * 1.1;
    }
  }
  const tone = new Float32Array(size * size).fill(0.5);
  return {
    size,
    colour: yield* coloured(size, (i, put) => put(paint[i * 3], paint[i * 3 + 1], paint[i * 3 + 2])),
    *carve() {
      return { size, data: yield* packRelief(height, size, rough, tone) };
    },
  };
}
