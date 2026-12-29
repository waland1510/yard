import * as THREE from 'three';

export type Span = readonly [from: number, to: number];

export const LONG = 3.95;
const WIDE = 1.5;
export const DECK = 0.5;
export const BULWARK = 1.06;
export const HOUSE = { half: 1.12, end: 2.62, lining: 1.06 } as const;
export const UPPER = { y: 2.5, under: 2.4, half: 1.34, fore: 3.05, rail: 0.95 } as const;
export const LIGHT: Span = [1.25, 2.1];
export const LINTEL = 2.27;
const PANES: readonly Span[] = [
  [-1.41, -0.57],
  [-0.42, 0.42],
  [0.57, 1.41],
  [1.56, 2.4],
];
export const panesOn = (side: number): readonly Span[] => (side > 0 ? [[-2.4, -1.56], ...PANES] : PANES);

interface EndWall {
  end: 1 | -1;
  door: Span;
  panes: readonly Span[];
  from: number;
}

export const STAIR = { x: [-1.1, -0.5], foot: -2.7, tread: 0.2, treads: 6, top: -1.5 } as const;
export const treadAt = (i: number) => DECK + ((UPPER.y - DECK) * i) / (STAIR.treads + 1);

export const BELL = [-0.16, 1.98, HOUSE.end + 0.15] as const;

export const END_WALLS: readonly EndWall[] = [
  { end: -1, door: [-0.36, 0.4], panes: [[0.54, 1.0]], from: STAIR.x[1] },
  {
    end: 1,
    door: [-1.02, -0.42],
    panes: [
      [-0.28, 0.3],
      [0.42, 1.0],
    ],
    from: -HOUSE.half,
  },
];

export const CUPOLA = { z: 2.06, half: 0.46, deep: 0.44, sill: 3.0, head: 3.44, roof: 3.52 } as const;
export const CRATES = { half: 0.36, from: 1.72, to: 2.42, top: 1.6 } as const;
export const FUNNEL = { wide: 0.32, long: 0.4, top: 4.05 } as const;
export const DECK_BENCH: Span = [0.52, 1.52];

export const LANDING = { x: [0.72, 1.27], z: [-3.72, -2.68], y: 1.0 } as const;
export const DOWN = { x: [0.45, 0.72], z: [-3.45, -2.68], y: 0.75 } as const;
export const GAP: Span = DOWN.z;

export function halfWidth(along: number, up: number) {
  const share = Math.min(1, Math.abs(along));
  return WIDE * (0.82 + 0.18 * up) * (1 - share ** (2.6 + up * 1.4)) ** 0.62;
}

export const liftAt = (y: number) => THREE.MathUtils.clamp((y + 0.35) / 1.3, 0, 1);
export const reachAt = (up: number) => LONG * (0.95 + 0.05 * up);
export const sheer = (z: number) => 0.2 * (Math.abs(z) / LONG) ** 2.4;

export function hullAt(z: number, y: number) {
  const up = liftAt(y);
  return halfWidth(z / reachAt(up), up);
}

const SLICE = 0.16;

export const DECK_SLICES = ([-1, 1] as const).flatMap((end) =>
  Array.from({ length: Math.ceil((LONG - 0.12 - HOUSE.end) / SLICE) }, (_, i) => {
    const [near, far] = [HOUSE.end + i * SLICE, Math.min(LONG - 0.12, HOUSE.end + (i + 1) * SLICE)];
    return {
      from: Math.min(end * near, end * far),
      to: Math.max(end * near, end * far),
      half: hullAt(far, DECK + 0.3),
    };
  })
);
