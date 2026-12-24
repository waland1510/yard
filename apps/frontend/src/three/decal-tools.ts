import type { PixelSheet, Region } from './pixel-sheet';

export type Rng = () => number;
export type Spot = readonly [number, number];
export type Art = (sheet: PixelSheet, region: Region, rng: Rng) => void;

export function lumps(rng: Rng, size: number, count: number) {
  const grid = Array.from({ length: count * count }, rng);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const [u, v] = [(x / size) * count, (y / size) * count];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [ease(u - i), ease(v - j)];
    const at = (a: number, b: number) =>
      grid[(((b % count) + count) % count) * count + (((a % count) + count) % count)];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
}

export function each(region: Region, paint: (x: number, y: number, u: number, v: number) => void) {
  for (let y = 0; y < region.h; y++)
    for (let x = 0; x < region.w; x++) paint(region.x + x, region.y + y, (x + 0.5) / region.w, (y + 0.5) / region.h);
}

export const near = (d: number, width: number) => Math.max(0, 1 - Math.abs(d) / width);
export const vignette = (u: number, v: number) =>
  Math.min(1, 6 * Math.min(u, 1 - u)) * Math.min(1, 6 * Math.min(v, 1 - v));
