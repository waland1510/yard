import * as THREE from 'three';
import { hullShell } from '../vehicle-boats';
import { Shell } from '../vehicle-shell';
import type { Opening } from './room-bodywork';

const { clamp } = THREE.MathUtils;

export const YACHT_HULL = hullShell({ width: 2.9, top: 0.98, stern: -3.95, bow: 4.2, sheer: 0.4 });

export const YACHT = {
  deck: 0.95,
  /** Must stay above the water. */
  floor: 0.12,
  ceiling: 2.0,
  sundeck: 2.1,
  aft: -1.65,
  fore: 1.4,
  /** Must be beside the gap in the railing of the pier, `GATE` in river-pier.ts. */
  gate: [-3.72, -2.65],
  stairs: { x: [-1.2, -0.52], from: -2.53, tread: 0.22, steps: 4 },
  hatch: { x: [-0.44, 0.42], from: -2.5, tread: 0.28, steps: 2 },
  rail: 1,
} as const;

export const stepsBetween = (from: number, to: number, steps: number) =>
  Array.from({ length: steps }, (_, i) => from + ((to - from) * (i + 1)) / (steps + 1));

export const YACHT_CABIN = new Shell({
  width: 2.3,
  bottom: 0.88,
  top: 2.06,
  rear: YACHT.aft,
  front: 1.65,
  round: [0.2, 0.1, 0.22],
  shape: (p) => {
    const up = clamp((p.y - 0.95) / 1.1, 0, 1);
    p.x *= 1 - 0.05 * up ** 1.5;
    p.z -= 0.3 * up * clamp((p.z + 0.2) / 1.85, 0, 1) ** 1.4;
  },
});

const LIGHT = [1.24, 1.84] as const;

export const YACHT_PANES: readonly Opening[] = [
  ...(['left', 'right'] as const).flatMap((face): Opening[] => [
    { face, along: [-1.4, -0.3], up: LIGHT },
    { face, along: [-0.12, 1.05], up: LIGHT },
  ]),
  { face: 'front', along: [-0.82, 0.82], up: LIGHT },
];
