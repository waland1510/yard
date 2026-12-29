import * as THREE from 'three';
import { every, rectangle, rounded, Shell } from '../vehicle-shell';

export const REAR = -2.35;
export const FRONT = 4.05;
export const [DECK, FLOOR] = [0.98, 0.62];
export const HULL_TOP = 3.05;

const { clamp, smoothstep } = THREE.MathUtils;

export const HULL = new Shell({
  width: 2.36,
  bottom: 0.82,
  top: HULL_TOP,
  rear: REAR,
  front: FRONT,
  round: [0.5, 0.42, 0.6],
  shape: (p) => {
    const fore = clamp((p.z - 1.2) / 2.85, 0, 1);
    const up = clamp((p.y - 1.6) / 1.45, 0, 1);
    p.x *= (1 - 0.34 * fore ** 2.2) * (1 - 0.1 * up ** 2);
    p.z -= 0.95 * up ** 1.5 * fore ** 1.5;
    p.y -= 0.2 * smoothstep(p.z, 2.4, 4.1) * up;
  },
});

const SIDE_LIGHT = [1.6, 2.54] as const;
export const SIDE_PANES = every(-1.9, 1.3, 0.8).map((z) => [z, z + 0.66] as const);
const NOSE_PANE = [2.1, 1.64, 3.0, 2.46] as const;
const SCREEN_PANES = [
  [-0.9, 1.72, -0.03, 2.6],
  [0.03, 1.72, 0.9, 2.6],
] as const;

const paned = ([a0, b0, a1, b1]: readonly [number, number, number, number], curve: number) =>
  rounded(rectangle(a0, b0, a1, b1), 0.2, curve, 0.5);

export const windowsOf = (curve: number) => ({
  sides: SIDE_PANES.map(([from, to]) => paned([from, SIDE_LIGHT[0], to, SIDE_LIGHT[1]], curve)),
  nose: paned(NOSE_PANE, curve),
  screens: SCREEN_PANES.map((pane) => paned(pane, curve)),
});

export const DOOR = { from: -0.7, to: 0.2, head: 2.76 };
export const AWNING = { y: 2.88, sag: 0.09, lamps: 2.7 };

export const STERN = { edge: -4.06, half: 1.2, gap: 0.56, gate: -3.84, rail: 1.62 };
export const STEPS = [
  { y: 0.74, z0: -4.08, z1: STERN.gate },
  { y: 0.5, z0: -4.32, z1: -4.08 },
  { y: 0.26, z0: -4.57, z1: -4.32 },
] as const;
