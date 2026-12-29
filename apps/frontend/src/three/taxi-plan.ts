import * as THREE from 'three';
import { type Outline, rectangle, rounded, Shell } from './vehicle-shell';

export const TAXI_SILL = 0.25;
const { clamp } = THREE.MathUtils;

export const TAXI_BODY = new Shell({
  width: 1.86,
  bottom: TAXI_SILL,
  top: 1.04,
  rear: -2.28,
  front: 2.27,
  round: [0.09, 0.1, 0.17],
  shape: (p) => {
    const up = (p.y - TAXI_SILL) / 0.79;
    const nose = clamp((p.z - 0.9) / 1.37, 0, 1);
    const tail = clamp((-p.z - 1.3) / 0.98, 0, 1);
    p.x *= 1 - 0.045 * ((up - 0.6) / 0.6) ** 2 - 0.1 * nose ** 2 - 0.07 * tail ** 2;
    const across = (p.x / 0.9) ** 2;
    p.z -= Math.sign(p.z) * 0.1 * across * clamp((Math.abs(p.z) - 1.5) / 0.75, 0, 1);
    p.z -= 0.16 * clamp((up - 0.35) / 0.65, 0, 1) ** 2 * clamp((p.z - 1.9) / 0.35, 0, 1);
    p.z += 0.13 * clamp((up - 0.45) / 0.55, 0, 1) ** 2 * clamp((-p.z - 1.95) / 0.3, 0, 1);
    p.y -= up * (0.12 * nose ** 1.5 + 0.03 * tail ** 3);
    p.y += 0.045 * clamp(up, 0, 1) ** 4 * (1 - across) * Math.max(nose ** 0.5, tail ** 2);
  },
});

export const TAXI_CABIN = new Shell({
  width: 1.69,
  bottom: 0.94,
  top: 1.77,
  rear: -2.06,
  front: 1.02,
  round: [0.17, 0.15, 0.2],
  shape: (p) => {
    const up = (p.y - 0.94) / 0.83;
    p.x *= 1 - 0.12 * Math.max(0, up) ** 1.4;
    p.z -= 0.52 * up * clamp((p.z + 0.35) / 1.37, 0, 1);
    p.z += 0.34 * up * clamp((-p.z - 1) / 1.06, 0, 1) ** 1.3;
    p.y += up * (0.035 * (1 - (p.x / 0.72) ** 2) - 0.035 * ((p.z + 0.4) / 1.1) ** 2);
  },
});

export const TAXI_WAIST = 0.98;

export const TAXI_DOOR = { front: -0.02, rear: -1.02, foot: -0.96, low: 0.34, bend: 0.72, high: 1.62 };

const TAXI_PANES = {
  driver: rectangle(0.03, 1.07, 0.76, 1.585),
  door: rectangle(-0.96, 1.07, -0.06, 1.585),
  quarter: rectangle(-1.76, 1.07, -1.06, 1.585),
  windscreen: rectangle(-0.67, 1.07, 0.67, 1.59),
  rear: rectangle(-0.6, 1.1, 0.6, 1.55),
} satisfies Record<string, Outline>;

type TaxiPane = keyof typeof TAXI_PANES;
const ROUND: Partial<Record<TaxiPane, number>> = { quarter: 0.1, rear: 0.1 };

export const paneOf = (pane: TaxiPane, fine = true, step = 0.24): Outline =>
  rounded(TAXI_PANES[pane], ROUND[pane] ?? 0.06, fine ? 3 : 2, fine ? step : 2);
