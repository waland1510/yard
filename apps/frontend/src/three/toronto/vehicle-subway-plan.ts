import { STATION_FOOTPRINT } from '../station-house';

export type Span = readonly [from: number, to: number];
export const middle = ([from, to]: Span) => (from + to) / 2;
export const long = ([from, to]: Span) => to - from;

export const { width: W, depth: D } = STATION_FOOTPRINT;
export const FLOOR = 0.17;
export const DOOR = { half: 1.7, head: 2.78 };
export const ROOF = 3.46;
export const APRON = 0.85;

export const HALL = { half: 2.95, front: -0.2, back: -4.3, ceiling: 2.94 } as const;
export const MOUTH: { x: Span; y: Span } = { x: [-1.3, 0.9], y: [FLOOR, 2.32] };
export const FLIGHTS: { stairs: Span; escalator: Span } = { stairs: [-1.3, -0.24], escalator: [0.06, 0.78] };

export const BOOTH: { x: Span; z: Span; sill: number; head: number } = {
  x: [-2.95, -1.41],
  z: [-4.3, -2.61],
  sill: 1.16,
  head: 2.3,
};

export const GATES: {
  z: Span;
  hinge: number;
  high: number;
  posts: readonly Span[];
  open: readonly Span[];
  shut: Span;
} = {
  z: [-2.99, -2.21],
  hinge: -2.6,
  high: 0.98,
  posts: [
    [-0.39, -0.21],
    [0.81, 0.99],
    [1.61, 1.79],
  ],
  open: [
    [-1.41, -0.39],
    [-0.21, 0.81],
  ],
  shut: [0.99, 1.61],
};
export const FENCE: Span = [1.79, HALL.half];
export const LIFT: Span = [1.32, 2.28];
export const BARRIER: { x: Span; z: number } = { x: [0.01, 0.89], z: -4.12 };

export const TRANSFERS = { z: -1.72, wide: 0.42, deep: 0.3, foot: 0.5, top: 1.62 };
export const TOP_UP = { z: -0.98, wide: 0.6, deep: 0.33, top: 1.78 };
export const BINS = { x: [-2.86, -1.96] as Span, deep: 0.32, top: 0.92 };
export const BENCH = { z: [-2.21, -0.71] as Span, deep: 0.45, high: 0.45 };
export const MAP = { z: -1.46, y: 1.92 };
export const PAPERS = { x: 2.3, wide: 0.44, deep: 0.38, top: 1.16 };
export const CAUTION = { x: 1.3, z: -1.62, half: 0.17 };
