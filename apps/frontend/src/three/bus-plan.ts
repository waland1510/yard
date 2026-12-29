import { block } from './vehicle-kit';
import { every } from './vehicle-shell';

/** In the bus's own frame: +z is ahead and +x is its left. */
export const STOREY = 1.56;
export const SILL = 0.36;
export const REAR = -3.98;
export const FRONT = 4.06;

export const DOORWAY = { inner: 0.16, front: -2.98, step: 0.42, head: 2.14 };

export const STAIR = { count: 6, rise: 0.27, run: 0.165, z: -3.435, wide: 0.8, well: -0.1, top: 3.86 };
const WALL_FACE = -1.08;
export const TREADS = Array.from({ length: STAIR.count }, (_, i) => {
  const x = DOORWAY.inner - 0.02 - i * STAIR.run;
  return { x, y: DOORWAY.step + (i + 1) * STAIR.rise, deep: i < STAIR.count - 1 ? STAIR.run : x - WALL_FACE };
});

export const POLES = [
  [1.02, -3.8],
  [0.25, DOORWAY.front - 0.09],
] as const;
const ROOF = DOORWAY.head + 0.08;
export const PLATFORM_SOLIDS = [
  ...POLES.map(([x, z]) => block(x - 0.02, DOORWAY.step, z - 0.02, x + 0.02, ROOF, z + 0.02)),
  block(STAIR.well, ROOF - 0.1, REAR, STAIR.well + 0.04, ROOF, DOORWAY.front),
  block(DOORWAY.inner, ROOF - 0.105, DOORWAY.front - 0.045, 1.16, ROOF, DOORWAY.front + 0.015),
];

const PANE = { pitch: 1.06, wide: 0.96 };
const row = (from: number, to: number) => every(from, to, PANE.pitch).map((z) => [z, z + PANE.wide] as const);

export const LOWER_PANES = row(-2.74, 1.5);
export const UPPER_PANES = row(-3.58, 2.78);
export const CAB_PANE = [2.62, 3.5] as const;
export const LOWER_LIGHT = [1.36, 2.04] as const;
export const UPPER_LIGHT = [2.92, 3.56] as const;
export const END_PANES = [
  [-0.86, -0.035],
  [0.035, 0.86],
] as const;
