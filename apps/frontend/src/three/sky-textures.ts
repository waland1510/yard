import * as THREE from 'three';
import { makeRng, pickFloat, pickInt } from './rng';

const CLOUD_SIZE = 256;
const ROOF_COLUMNS = 4096;
export const ROOF_DEGREES = 5;

function octave(out: Float32Array, cells: number, weight: number, rng: () => number, billow: boolean) {
  const grid = Float32Array.from({ length: cells * cells }, rng);
  const step = cells / CLOUD_SIZE;
  const ease = (f: number) => f * f * f * (f * (f * 6 - 15) + 10);
  for (let y = 0; y < CLOUD_SIZE; y++) {
    const gy = y * step;
    const row = Math.floor(gy);
    const fy = ease(gy - row);
    const [above, below] = [row * cells, ((row + 1) % cells) * cells];
    for (let x = 0; x < CLOUD_SIZE; x++) {
      const gx = x * step;
      const col = Math.floor(gx);
      const fx = ease(gx - col);
      const next = (col + 1) % cells;
      const top = grid[above + col] + (grid[above + next] - grid[above + col]) * fx;
      const bottom = grid[below + col] + (grid[below + next] - grid[below + col]) * fx;
      const value = top + (bottom - top) * fy;
      out[y * CLOUD_SIZE + x] += (billow ? 1 - Math.abs(value * 2 - 1) : value) * weight;
    }
  }
}

function layered(rng: () => number, octaves: readonly (readonly [number, number])[], billow: boolean): Float32Array {
  const field = new Float32Array(CLOUD_SIZE * CLOUD_SIZE);
  for (const [cells, weight] of octaves) octave(field, cells, weight, rng, billow);
  const { least, most } = field.reduce(
    (range, value) => ({ least: Math.min(range.least, value), most: Math.max(range.most, value) }),
    { least: Number.POSITIVE_INFINITY, most: Number.NEGATIVE_INFINITY }
  );
  return field.map((value) => (value - least) / (most - least));
}

export function cloudPixels(): Uint8Array {
  const rng = makeRng(0x5c1e);
  const broad = [
    [5, 0.5],
    [10, 0.27],
    [21, 0.14],
    [43, 0.09],
  ] as const;
  const fine = [
    [13, 0.42],
    [27, 0.3],
    [53, 0.17],
    [107, 0.11],
  ] as const;
  const heaps = layered(rng, broad, false);
  const wisps = layered(rng, fine, true);
  const pixels = new Uint8Array(CLOUD_SIZE * CLOUD_SIZE * 2);
  heaps.forEach((value, i) => {
    pixels[i * 2] = Math.round(value * 255);
    pixels[i * 2 + 1] = Math.round(wisps[i] * 255);
  });
  return pixels;
}

function roofRow(rng: () => number, tallest: number, landmarks: number): Float32Array {
  const row = new Float32Array(ROOF_COLUMNS);
  const raise = (column: number, height: number) => {
    const i = ((column % ROOF_COLUMNS) + ROOF_COLUMNS) % ROOF_COLUMNS;
    row[i] = Math.max(row[i], height);
  };
  let height = 0.4;
  for (let at = 0; at < ROOF_COLUMNS; ) {
    const width = pickInt(rng, 7, 34);
    height = THREE.MathUtils.clamp(height + pickFloat(rng, -0.16, 0.16), 0.22, 0.62);
    const gabled = rng() < 0.42;
    for (let i = 0; i < width; i++) {
      const slope = 1 - Math.abs((i / width) * 2 - 1);
      raise(at + i, tallest * (gabled ? height + slope * 0.13 : height));
    }
    for (let pots = pickInt(rng, 0, 3); pots > 0; pots--) {
      const stack = at + pickInt(rng, 1, width - 2);
      raise(stack, tallest * (height + 0.17));
      raise(stack + 1, tallest * (height + 0.17));
    }
    at += width;
  }
  for (let i = 0; i < landmarks; i++) {
    const at = pickInt(rng, 0, ROOF_COLUMNS);
    const top = tallest * pickFloat(rng, 0.78, 1);
    const kind = rng();
    const half = kind < 0.4 ? 8 : kind < 0.7 ? 15 : pickInt(rng, 9, 18);
    for (let x = -half; x <= half; x++) {
      const out = Math.abs(x) / half;
      const spire = out < 0.35 ? top * (1 - out * 1.4) : top * 0.5;
      const dome = top * (out < 0.08 ? 1 : 0.55 + 0.3 * Math.sqrt(1 - out * out));
      const slab = top * 0.86;
      raise(at + x, kind < 0.4 ? spire : kind < 0.7 ? dome : slab);
    }
  }
  return row;
}

export function rooflinePixels(): Uint8Array {
  const rng = makeRng(0x10d0);
  const far = roofRow(rng, 0.62, 16);
  const near = roofRow(rng, 0.4, 5);
  const pixels = new Uint8Array(ROOF_COLUMNS * 2);
  far.forEach((height, i) => {
    pixels[i * 2] = Math.round(height * 255);
    pixels[i * 2 + 1] = Math.round(near[i] * 255);
  });
  return pixels;
}

export function cloudTexture(): THREE.DataTexture {
  const texture = new THREE.DataTexture(cloudPixels(), CLOUD_SIZE, CLOUD_SIZE, THREE.RGFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function rooflineTexture(): THREE.DataTexture {
  const texture = new THREE.DataTexture(rooflinePixels(), ROOF_COLUMNS, 1, THREE.RGFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
