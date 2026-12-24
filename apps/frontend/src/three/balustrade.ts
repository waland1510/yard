import type { Dressing } from './classical-order';
import { lathed } from './lathe';
import { block } from './masonry';
import type { Point, Shade, StreetKit } from './street-kit';

const BALUSTER = lathed(
  [
    [0.8, 0],
    [0.45, 0.12],
    [1, 0.36],
    [0.42, 0.8],
    [0.8, 1],
  ],
  6
);
const URN = lathed(
  [
    [0.55, 0],
    [0.55, 0.08],
    [0.2, 0.18],
    [0.36, 0.28],
    [0.9, 0.5],
    [1, 0.64],
    [0.66, 0.72],
    [0.78, 0.78],
    [0.46, 0.88],
    [0.16, 0.95],
    [0.01, 1],
  ],
  8
);

export function balustrade(
  kit: StreetKit,
  { stone, trim, snow }: Dressing,
  [from, to]: readonly [number, number],
  y: number,
  high: number,
  posts: readonly number[],
  z = 0
): void {
  const [w, middle] = [to - from, (from + to) / 2];
  const deep = high * 0.42;
  kit.box('trim', stone, [middle, y, z], [w, high * 0.2, deep]);
  block(kit, 'trim', trim, [middle, y + high * 0.84, z], [w, high * 0.16, deep]);
  if (snow !== undefined) kit.box('trim', snow, [middle, y + high, z], [w, 0.06, deep * 0.92]);
  for (const x of posts) {
    block(kit, 'trim', trim, [x, y, z], [high * 0.6, high * 1.04, deep * 1.24]);
    if (snow !== undefined) kit.box('trim', snow, [x, y + high * 1.04, z], [high * 0.62, 0.08, deep * 1.26]);
  }
  const stops = [...posts].sort((a, b) => a - b);
  stops.slice(1).forEach((next, i) => {
    const [a, b] = [stops[i] + high * 0.3, next - high * 0.3];
    const count = Math.max(1, Math.round((b - a) / (high * (kit.fine ? 0.4 : 0.9))));
    for (let k = 0; k < count; k++) {
      const x = a + ((k + 0.5) / count) * (b - a);
      if (kit.fine) kit.shape(BALUSTER, 'trim', trim, [x, y + high * 0.2, z], [high * 0.12, high * 0.64, high * 0.12]);
      else kit.box('trim', trim, [x, y + high * 0.2, z], [high * 0.16, high * 0.64, high * 0.16]);
    }
  });
}

export function urn(kit: StreetKit, stone: Shade, at: Point, high: number): void {
  if (kit.fine) kit.shape(URN, 'trim', stone, at, [high * 0.32, high, high * 0.32]);
}
