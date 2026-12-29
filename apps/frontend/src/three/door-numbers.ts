import type * as THREE from 'three';
import { flatUv, made, type Quad } from './front-shapes';
import type { StreetKit } from './street-kit';

type Spot = readonly [x: number, y: number];

const BRASS = 0xb58d3f;
const SHADE = 0x241a0c;
const WIDE = 0.62;
const STROKE = 0.075;

function bow([x, y]: Spot, [across, up]: Spot, from: number, to: number, steps: number): Spot[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.cos(angle) * across, y + Math.sin(angle) * up];
  });
}

const SIX: readonly Spot[][] = [
  [
    [0.47, 0.92],
    [0.3, 0.82],
    [0.16, 0.6],
    [0.09, 0.33],
  ],
  bow([0.31, 0.31], [0.22, 0.23], 180, -180, 10),
];

const LINES: Readonly<Record<string, readonly (readonly Spot[])[]>> = {
  0: [bow([0.31, 0.5], [0.22, 0.42], 90, 450, 12)],
  1: [
    [
      [0.13, 0.76],
      [0.34, 0.92],
      [0.34, 0.08],
    ],
    [
      [0.16, 0.08],
      [0.52, 0.08],
    ],
  ],
  2: [[...bow([0.31, 0.68], [0.22, 0.24], 165, -35, 7), [0.1, 0.08], [0.54, 0.08]]],
  3: [bow([0.29, 0.71], [0.2, 0.21], 150, -85, 7), bow([0.29, 0.3], [0.23, 0.22], 85, -150, 7)],
  4: [
    [
      [0.42, 0.06],
      [0.42, 0.9],
      [0.09, 0.32],
      [0.57, 0.32],
    ],
  ],
  5: [[[0.51, 0.92], [0.17, 0.92], [0.13, 0.52], ...bow([0.3, 0.33], [0.23, 0.25], 118, -150, 8)]],
  6: SIX,
  7: [
    [
      [0.08, 0.92],
      [0.54, 0.92],
      [0.25, 0.06],
    ],
  ],
  8: [bow([0.31, 0.71], [0.18, 0.21], -90, 270, 10), bow([0.31, 0.29], [0.22, 0.21], 90, 450, 10)],
  9: SIX.map((line) => line.map(([x, y]): Spot => [WIDE - x, 1 - y])),
};

function ribbon(line: readonly Spot[]): Quad[] {
  const closed = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < 0.01;
  const heading = (i: number) => {
    const last = line.length - 1;
    const [a, b] = closed && (i < 0 || i >= last) ? [line[last - 1], line[last]] : [line[i], line[i + 1]];
    return a && b ? Math.atan2(b[1] - a[1], b[0] - a[0]) : null;
  };
  const edges = line.map(([x, y], i) => {
    const before = heading(i - 1) ?? heading(i) ?? 0;
    const after = (closed && i === line.length - 1 ? heading(0) : heading(i)) ?? before;
    const half = Math.atan2(Math.sin(after - before), Math.cos(after - before)) / 2;
    const [turn, reach] = [before + half + Math.PI / 2, STROKE / Math.max(0.55, Math.cos(half))];
    const [dx, dy] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
    return { left: [x + dx, y + dy, 0] as const, right: [x - dx, y - dy, 0] as const };
  });
  return edges.slice(1).map((to, i): Quad => [edges[i].right, to.right, to.left, edges[i].left]);
}

const cast = new Map<string, THREE.BufferGeometry>();

function numeral(digit: string): THREE.BufferGeometry {
  const known = cast.get(digit) ?? made((LINES[digit] ?? []).flatMap(ribbon), flatUv);
  cast.set(digit, known);
  return known;
}

export function brassNumber(
  kit: StreetKit,
  number: string,
  [x, y, z]: readonly [number, number, number],
  high: number
) {
  const step = (WIDE + 0.06) * high;
  const from = x - (number.length * step) / 2 + 0.03 * high;
  [...number].forEach((digit, i) => {
    const at = from + i * step;
    const size = [high, high, 1] as const;
    kit.shape(numeral(digit), 'iron', SHADE, [at + 0.0035, y - 0.0045, z + 0.002], size);
    kit.shape(numeral(digit), 'iron', BRASS, [at, y, z + 0.009], size);
  });
}
