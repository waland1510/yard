import * as THREE from 'three';
import type { PaintPlan } from '../vehicle-paint';
import { Shell } from '../vehicle-shell';

const { clamp } = THREE.MathUtils;

export const ROADSTER_WHEEL = { radius: 0.35, width: 0.2, x: 0.79 };
export const ROADSTER_ARCHES = [1.45, -1.35].map((z) => ({ z, y: ROADSTER_WHEEL.radius, radius: 0.42 }));
export const ROADSTER_SILL = 0.23;
export const COCKPIT = { half: 0.68, rear: -1.12, front: 0.6 };
export const ROADSTER_DOOR = { rear: -0.5, front: 0.58, low: 0.34 };
export const [ROADSTER_FLOOR, ROADSTER_SEAT] = [0.34, 0.18];
export const ROADSTER_STEERING = { at: [-0.34, 0.9, 0.27], radius: 0.165, thick: 0.016, tilt: 0.5 } as const;

export const ROADSTER = new Shell({
  width: 1.86,
  bottom: ROADSTER_SILL,
  top: 0.94,
  rear: -2.28,
  front: 2.32,
  round: [0.12, 0.09, 0.2],
  shape: (p) => {
    const up = (p.y - ROADSTER_SILL) / 0.71;
    const nose = clamp((p.z - 0.6) / 1.72, 0, 1);
    const tail = clamp((-p.z - 1) / 1.28, 0, 1);
    p.x *= 1 - 0.05 * ((up - 0.62) / 0.62) ** 2 - 0.12 * nose ** 2 - 0.1 * tail ** 2;
    const across = (p.x / 0.9) ** 2;
    p.z -= Math.sign(p.z) * 0.16 * across * clamp((Math.abs(p.z) - 1.5) / 0.75, 0, 1);
    p.z -= 0.14 * clamp((up - 0.4) / 0.6, 0, 1) ** 2 * clamp((p.z - 1.9) / 0.4, 0, 1);
    const high = clamp(up, 0, 1) ** 3;
    p.y += high * (0.13 * tail ** 2 * clamp((across - 0.45) / 0.4, 0, 1) - 0.12 * nose ** 1.6 - 0.05 * tail);
    p.y += high * 0.05 * (1 - across) * nose ** 0.6;
  },
});

export const ROADSTER_PLAN: PaintPlan = {
  key: 'roadster',
  width: 1.86,
  height: 1.05,
  rear: -2.3,
  front: 2.35,
  sill: ROADSTER_SILL,
  wheels: ROADSTER_ARCHES,
  seams: {
    left: [
      [
        [0.62, 0.95],
        [0.6, 0.34],
        [-0.48, 0.34],
        [-0.52, 0.95],
      ],
    ],
    rear: [
      [
        [-0.56, 0.95],
        [-0.5, 0.62],
        [0.5, 0.62],
        [0.56, 0.95],
      ],
    ],
    top: [
      [
        [-0.62, 0.72],
        [-0.5, 2.1],
      ],
      [
        [0.62, 0.72],
        [0.5, 2.1],
      ],
      [
        [-0.56, -1.3],
        [0.56, -1.3],
      ],
    ],
  },
  grime: 0.25,
};
