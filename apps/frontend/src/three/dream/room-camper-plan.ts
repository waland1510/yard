import * as THREE from 'three';
import { Shell } from '../vehicle-shell';
import type { Opening } from './room-bodywork';

const { clamp } = THREE.MathUtils;

export const CAMPER_SILL = 0.32;

export const CAMPER_BODY = new Shell({
  width: 2.4,
  bottom: CAMPER_SILL,
  top: 3.2,
  rear: -3.6,
  front: 3.5,
  round: [0.2, 0.22, 0.2],
  shape: (p) => {
    const up = clamp((p.y - 1.2) / 2, 0, 1);
    const fore = clamp((p.z - 2.2) / 1.3, 0, 1);
    p.x *= 1 - 0.03 * up ** 2;
    p.z -= fore * 0.55 * Math.max(0, 1 - Math.abs(p.y - 2.1) / 0.75) ** 0.8;
    p.y += 0.05 * (1 - (p.x / 1.2) ** 2) * clamp((p.y - 2.8) / 0.4, 0, 1);
  },
});

export const CAMPER = {
  floor: 0.5,
  ceiling: 2.92,
  door: { rear: -1.1, front: -0.1, head: 2.36 },
  light: [1.4, 2.28],
  step: { reach: 1.4, top: 0.3 },
} as const;

const { light } = CAMPER;
const CAB: Opening[] = (['left', 'right'] as const).map((face) => ({ face, along: [1.86, 2.7], up: [light[0], 2.1] }));
const LOUNGE: Opening[] = (['left', 'right'] as const).flatMap((face) => [
  { face, along: [-3.25, -2.68], up: light },
  { face, along: [0.05, 1.55], up: light },
]);

export const CAMPER_PANES: readonly Opening[] = [
  ...LOUNGE,
  ...CAB,
  { face: 'right', along: [-1.75, -0.3], up: light },
  { face: 'front', along: [-0.92, 0.92], up: [light[0], 2.1] },
  { face: 'front', along: [-0.7, 0.7], up: [2.5, 2.84] },
  { face: 'rear', along: [-0.72, 0.72], up: light },
];
