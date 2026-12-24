import type * as THREE from 'three';
import { fieldUnder, flatUv, made, type Quad, spansOf, TRIANGLE } from './front-shapes';
import type { Layer, Point, Shade, StreetKit } from './street-kit';

export function block(kit: StreetKit, layer: Layer, stone: Shade, [x, y, z]: Point, [w, h, d]: Point): void {
  kit.box(layer, stone, [x, y, z], [w, h, d]);
  kit.sheet(layer, stone, [x - w / 2, y, z - d / 2], [w, 0, 0], [0, 0, d]);
}

export function course(
  kit: StreetKit,
  stone: Shade,
  [from, to]: readonly [number, number],
  y: number,
  high: number,
  out: number,
  z = 0,
  layer: Layer = 'trim'
): void {
  const w = to - from;
  const front = high * (kit.fine ? 0.62 : 1);
  kit.sheet(layer, stone, [from, y, z + out], [w, 0, 0], [0, front, 0]);
  kit.sheet(layer, stone, [from, y + front, z + out], [w, 0, 0], [0, high - front, -out]);
  kit.sheet(layer, stone, [from, y, z], [w, 0, 0], [0, 0, out]);
  if (out < 0.15 || !kit.fine) return;
  kit.sheet(layer, stone, [from, y, z], [0, 0, out], [0, front, 0]);
  kit.sheet(layer, stone, [to, y, z + out], [0, 0, -out], [0, front, 0]);
}

export function teeth(
  kit: StreetKit,
  stone: Shade,
  [from, to]: readonly [number, number],
  count: number,
  y: number,
  [share, h, d]: Point,
  z = 0
): void {
  const step = (to - from) / count;
  for (let i = 0; i < count; i++) block(kit, 'trim', stone, [from + (i + 0.5) * step, y, z], [step * share, h, d]);
}

const ring = (sides: number, radius: number, y: number) =>
  Array.from({ length: sides + 1 }, (_, i): Point => {
    const angle = ((i + 0.5) / sides) * Math.PI * 2;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  });

export function between(low: readonly Point[], high: readonly Point[]): Quad[] {
  return low.slice(1).map((to, i): Quad => [low[i], to, high[i + 1], high[i]]);
}

const sideUv = ([x, y, z]: Point) => [Math.atan2(x, z) / (Math.PI * 2) + 0.5, y] as const;

export const OCTAGON = made(between(ring(8, 1, 0), ring(8, 1, 1)), sideUv);
export const OCTAGON_LID = made(between(ring(8, 1, 0), ring(8, 0.001, 0)), sideUv);
export const OCTAGON_SPIRE = made(between(ring(8, 1, 0), ring(8, 0.02, 1)), sideUv);
export const OGEE = made(
  [
    [1, 0],
    [1.06, 0.12],
    [0.86, 0.3],
    [0.46, 0.45],
    [0.2, 0.62],
    [0.02, 1],
  ].flatMap(([radius, y], i, profile) =>
    i === 0 ? [] : between(ring(8, profile[i - 1][0], profile[i - 1][1]), ring(8, radius, y))
  ),
  sideUv
);
export const PYRAMID = made(between(ring(4, Math.SQRT2, 0), ring(4, 0.01, 1)), sideUv);
export const HIPPED = made(between(ring(4, Math.SQRT2, 0), ring(4, Math.SQRT2 * 0.42, 1)), sideUv);

const LANCET = Array.from({ length: 9 }, (_, i) => {
  const x = (i - 4) / 8;
  return [x, (Math.sqrt(1 - (Math.abs(x) + 0.5) ** 2) / Math.sqrt(0.75)) * 0.88] as const;
});

export const OGIVE = made(
  spansOf(LANCET).flatMap(([[x0, y0], [x1, y1]]): Quad[] => [
    [
      [x0, y0, 0],
      [x1, y1, 0],
      [x1, 1, 0],
      [x0, 1, 0],
    ],
    [
      [x0, y0, -1],
      [x1, y1, -1],
      [x1, y1, 0],
      [x0, y0, 0],
    ],
  ]),
  flatUv
);

export const LANCET_PANE = made(fieldUnder(LANCET), flatUv);

/** Anticlockwise from above, around an origin that sees every corner. */
export function prism(outline: readonly (readonly [x: number, z: number])[]): THREE.BufferGeometry {
  const at = (y: number) => [...outline, outline[0]].map(([x, z]): Point => [x, y, z]);
  const [low, high] = [at(0), at(1)];
  const lid = high.slice(1).map((to, i): Quad => [[0, 1, 0], high[i], to, [0, 1, 0]]);
  return made([...between(low, high), ...lid], ([x, y, z]) => [x + z, y]);
}

export function flutedShaft(flutes: number, facets: number): THREE.BufferGeometry {
  const profile = [
    [1, 0],
    [0.985, 0.35],
    [0.93, 0.7],
    [0.85, 1],
  ] as const;
  const outline = Array.from({ length: flutes * facets + 1 }, (_, i) => {
    const across = (i % facets) / facets;
    return [1 - 0.075 * Math.sin(Math.PI * across), (i / (flutes * facets)) * Math.PI * 2] as const;
  });
  const level = ([radius, y]: readonly [number, number]) =>
    outline.map(([r, angle]): Point => [Math.sin(angle) * r * radius, y, Math.cos(angle) * r * radius]);
  return made(
    profile.slice(1).flatMap((next, i) => between(level(profile[i]), level(next))),
    sideUv
  );
}

interface PinnacleShape {
  r: number;
  shaft: number;
  spire: number;
}

export function pinnacle(
  kit: StreetKit,
  { stone, tip }: { stone: Shade; tip: Shade },
  [x, y, z]: Point,
  { r, shaft, spire }: PinnacleShape
): void {
  kit.at(x, y, z, 0, () => {
    kit.box('trim', stone, [0, 0, 0], [r * 1.7, shaft, r * 1.7]);
    block(kit, 'trim', stone, [0, shaft, 0], [r * 2.1, r * 0.3, r * 2.1]);
    const foot = shaft + r * 0.3;
    kit.shape(kit.fine ? OCTAGON_SPIRE : PYRAMID, 'trim', stone, [0, foot, 0], [r * 0.8, spire, r * 0.8]);
    if (!kit.fine) return;
    for (const side of [0, 1, 2, 3]) {
      kit.at(0, foot, 0, (side * Math.PI) / 2, () => {
        kit.shape(OGIVE, 'trim', stone, [0, -shaft * 0.3, r * 0.93], [r * 1.5, shaft * 0.3, r * 0.1]);
        kit.shape(TRIANGLE, 'trim', stone, [0, 0, r * 0.86], [r * 1.9, r * 1.4, 1]);
        for (let i = 1; i < 4; i++) {
          const up = i / 4;
          kit.bud('trim', stone, [r * 0.82 * (1 - up), spire * up, 0], r * 0.16, i);
        }
      });
    }
    kit.rod('solid', tip, [0, foot + spire * 0.94, 0], [0, foot + spire * 1.12, 0], 0.025);
    kit.bud('solid', tip, [0, foot + spire * 1.02, 0], r * 0.2, 0.4);
  });
}

export function turretShaft(
  kit: StreetKit,
  stone: Shade,
  [x, y, z]: Point,
  radius: number,
  top: number,
  rings: readonly number[] = []
): void {
  kit.shape(OCTAGON, 'trim', stone, [x, y, z], [radius, top - y, radius]);
  for (const at of rings) {
    const [wide, high] = [radius * 1.16, Math.min(0.32, radius * 0.4)];
    kit.shape(OCTAGON, 'trim', stone, [x, at, z], [wide, high, wide]);
    kit.shape(OCTAGON_LID, 'trim', stone, [x, at + high, z], [wide, 1, wide]);
    if (kit.fine) kit.shape(OCTAGON_LID, 'trim', stone, [x, at, z], [wide, 1, wide], [Math.PI, 0, 0]);
  }
}
