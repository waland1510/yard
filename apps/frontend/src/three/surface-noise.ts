import * as THREE from 'three';
import type { Steps } from './in-turns';
import { paintedLater } from './paint-later';

type Rng = () => number;

const ROWS_AT_ONCE = 128;
const STONES_AT_ONCE = 3000;

export function addNoise(field: Float32Array, size: number, across: number, up: number, amount: number, rng: Rng) {
  const lattice = Float32Array.from({ length: across * up }, () => (rng() * 2 - 1) * amount);
  const cells = new Uint16Array(size);
  const nexts = new Uint16Array(size);
  const eases = new Float32Array(size);
  for (let x = 0; x < size; x++) {
    const at = (x * across) / size;
    const cell = Math.floor(at);
    const f = at - cell;
    cells[x] = cell;
    nexts[x] = (cell + 1) % across;
    eases[x] = f * f * (3 - 2 * f);
  }
  const row = new Float32Array(across);
  for (let y = 0; y < size; y++) {
    const at = (y * up) / size;
    const cell = Math.floor(at);
    const f = at - cell;
    const ease = f * f * (3 - 2 * f);
    const low = cell * across;
    const high = ((cell + 1) % up) * across;
    for (let c = 0; c < across; c++) row[c] = lattice[low + c] + (lattice[high + c] - lattice[low + c]) * ease;
    for (let x = 0, i = y * size; x < size; x++, i++) {
      const from = row[cells[x]];
      field[i] += from + (row[nexts[x]] - from) * eases[x];
    }
  }
}

/** Mostly within -1..1, but not clamped to it. */
export function* clouds(size: number, cells: number, octaves: number, rng: Rng, gain = 0.55): Steps<Float32Array> {
  const field = new Float32Array(size * size);
  let amount = 1;
  for (let o = 0; o < octaves; o++, amount *= gain) {
    addNoise(field, size, cells << o, cells << o, amount, rng);
    yield;
  }
  return field;
}

/** Here and below, `size` has to be a power of two. */
export function* pebbles(
  size: number,
  count: number,
  [small, large]: readonly [number, number],
  rng: Rng,
  lay: (texel: number, dome: number, stone: number) => void
): Steps<void> {
  const wrap = size - 1;
  for (let n = 0; n < count; n++) {
    if (n % STONES_AT_ONCE === 0) yield;
    const [cx, cy, stone] = [rng() * size, rng() * size, rng()];
    const radius = small + (large - small) * rng() ** 2;
    const squash = 0.75 + rng() * 0.5;
    const reach = Math.ceil(radius * 1.3);
    for (let y = Math.floor(cy) - reach; y <= cy + reach; y++) {
      for (let x = Math.floor(cx) - reach; x <= cx + reach; x++) {
        const far = (((x - cx) * squash) ** 2 + ((y - cy) / squash) ** 2) / (radius * radius);
        if (far < 1) lay((y & wrap) * size + (x & wrap), Math.sqrt(1 - far), stone);
      }
    }
  }
}

export function wander(
  size: number,
  { x, y, heading, length, width, sway }: Record<'x' | 'y' | 'heading' | 'length' | 'width' | 'sway', number>,
  rng: Rng,
  mark: (texel: number, centre: number) => void
) {
  const wrap = size - 1;
  const reach = Math.ceil(width);
  let [px, py, bend] = [x, y, 0];
  for (let step = 0; step < length; step++) {
    bend = bend * 0.93 + (rng() - 0.5) * sway;
    px += Math.cos(heading + bend);
    py += Math.sin(heading + bend);
    for (let ty = Math.floor(py) - reach; ty <= py + reach; ty++) {
      for (let tx = Math.floor(px) - reach; tx <= px + reach; tx++) {
        const centre = 1 - Math.hypot(tx - px, ty - py) / width;
        if (centre > 0) mark((ty & wrap) * size + (tx & wrap), centre);
      }
    }
  }
}

interface Block {
  /** In texels; `x` may run past the tile and must be wrapped. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export function courses(
  size: number,
  rows: number,
  [shortest, longest]: readonly [number, number],
  uneven: number,
  rng: Rng
): Block[] {
  const share = Array.from({ length: rows }, () => 1 + (rng() - 0.5) * uneven);
  const total = share.reduce((a, b) => a + b, 0);
  const blocks: Block[] = [];
  let top = 0;
  let sum = 0;
  for (const each of share) {
    sum += each;
    const bottom = Math.round((sum / total) * size);
    const lengths: number[] = [];
    let run = 0;
    while (run < size) {
      const length = shortest + rng() * (longest - shortest);
      lengths.push(length);
      run += length;
    }
    let [x, laid] = [rng() * size, 0];
    const start = Math.round(x);
    for (const length of lengths) {
      laid += length;
      const end = start + Math.round((laid / run) * size);
      const from = Math.round(x);
      blocks.push({ x: from, y: top, w: end - from, h: bottom - top });
      x = end;
    }
    top = bottom;
  }
  return blocks;
}

export function eachTexel(size: number, { x, y, w, h }: Block, visit: (texel: number, dx: number, dy: number) => void) {
  const wrap = size - 1;
  for (let ty = 0; ty < h; ty++) {
    const row = ((y + ty) & wrap) * size;
    const dy = Math.min(ty, h - 1 - ty);
    for (let tx = 0; tx < w; tx++) visit(row + ((x + tx) & wrap), Math.min(tx, w - 1 - tx), dy);
  }
}

const byte = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255));

/** The shaders read RG as slope, B as share of roughness, A as tone (0.5 neutral); `height` is in texels. */
export function* packRelief(
  height: Float32Array,
  size: number,
  rough: Float32Array,
  tone: Float32Array
): Steps<Uint8Array> {
  const wrap = size - 1;
  const out = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) {
    if (y % ROWS_AT_ONCE === 0) yield;
    const above = ((y + 1) & wrap) * size;
    const below = ((y - 1) & wrap) * size;
    for (let x = 0; x < size; x++, i++) {
      const dx = (height[y * size + ((x - 1) & wrap)] - height[y * size + ((x + 1) & wrap)]) / 2;
      const dy = (height[below + x] - height[above + x]) / 2;
      const long = Math.sqrt(dx * dx + dy * dy + 1);
      out[i * 4] = byte(0.5 + dx / long / 2);
      out[i * 4 + 1] = byte(0.5 + dy / long / 2);
      out[i * 4 + 2] = byte(rough[i]);
      out[i * 4 + 3] = byte(tone[i]);
    }
  }
  return out;
}

export interface Tile {
  size: number;
  data: Uint8Array;
}

export function tilingTexture(paint: () => Tile, colorSpace: THREE.ColorSpace = THREE.NoColorSpace) {
  const texture = paintedLater(new THREE.DataTexture(), () => {
    const { size, data } = paint();
    return { data, width: size, height: size };
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.colorSpace = colorSpace;
  texture.needsUpdate = true;
  return texture;
}
