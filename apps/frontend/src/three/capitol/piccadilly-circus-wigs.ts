import type * as THREE from 'three';
import { type Grain, Sculpt } from '../figure-sculpt';

type Station = readonly [y: number, radius: number, back: number];

const STYLES = {
  tower: [
    [0.02, 0.09, 0],
    [0.06, 0.118, 0],
    [0.14, 0.128, 0.01],
    [0.24, 0.142, 0.03],
    [0.36, 0.15, 0.05],
    [0.5, 0.142, 0.07],
    [0.62, 0.11, 0.08],
    [0.7, 0.06, 0.09],
    [0.73, 0.004, 0.09],
  ],
  cloud: [
    [0.0, 0.1, 0.01],
    [0.05, 0.15, 0.02],
    [0.14, 0.2, 0.03],
    [0.26, 0.22, 0.04],
    [0.37, 0.19, 0.04],
    [0.45, 0.11, 0.04],
    [0.48, 0.004, 0.04],
  ],
  horn: [
    [0.02, 0.092, 0],
    [0.08, 0.122, 0],
    [0.2, 0.13, 0],
    [0.34, 0.112, 0.06],
    [0.48, 0.09, 0.15],
    [0.58, 0.066, 0.25],
    [0.63, 0.036, 0.33],
    [0.64, 0.004, 0.38],
  ],
} as const satisfies Record<string, readonly Station[]>;

export type WigStyle = keyof typeof STYLES;

/** Hair that has had more work than its owner. Sits on a head whose neck is at 0, with the face along z. */
export function wig(style: WigStyle, grain: Grain): THREE.BufferGeometry {
  const profile = STYLES[style];
  const [each, columns] = grain === 'near' ? [3, 24] : [1, 10];
  const rows = (profile.length - 1) * each + 1;
  return new Sculpt()
    .sheet(rows, columns, (r, c) => {
      const at = r / each;
      const i = Math.min(profile.length - 2, Math.floor(at));
      const k = at - i;
      const [y, radius, back] = profile[i].map((from, n) => from + (profile[i + 1][n] - from) * k);
      const angle = (c / columns) * Math.PI * 2;
      const roll = Math.sin(angle * 5 + y * 26);
      const face = Math.max(0, Math.cos(angle)) ** 2 * Math.max(0, 1 - y / 0.1);
      const out = radius * (1 + 0.075 * roll) * (1 - 0.32 * face);
      return {
        x: Math.sin(angle) * out,
        y: y + 0.07 + 0.075 * face,
        z: Math.cos(angle) * out - back - 0.012,
        tone: 0.86 + 0.3 * roll,
      };
    })
    .finish();
}
