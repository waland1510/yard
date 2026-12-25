import type { Bearing, Vec } from './figure-maths';

export type Axis = [x: number, y: number, z: number];
export type Heading = [left: Axis, up: Axis, front: Axis];

export const newAxis = (): Axis => [0, 0, 0];
export const newHeading = (): Heading => [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const set = (out: Axis, x: number, y: number, z: number) => {
  out[0] = x;
  out[1] = y;
  out[2] = z;
};

export function aim(out: Heading, pitch: number, turn: number, roll = 0): Heading {
  const sy = Math.sin(turn);
  const cy = Math.cos(turn);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const sr = Math.sin(roll);
  const cr = Math.cos(roll);
  set(out[0], cy * cr + sy * sp * sr, cp * sr, -sy * cr + cy * sp * sr);
  set(out[1], -cy * sr + sy * sp * cr, cp * cr, sy * sr + cy * sp * cr);
  set(out[2], sy * cp, -sp, cy * cp);
  return out;
}

export function within(out: Heading, outer: Bearing, inner: Bearing): Heading {
  for (let i = 0; i < 3; i++) {
    const x = inner[i][0];
    const y = inner[i][1];
    const z = inner[i][2];
    for (let k = 0; k < 3; k++) out[i][k] = outer[0][k] * x + outer[1][k] * y + outer[2][k] * z;
  }
  return out;
}

export function reach(out: Axis, way: Bearing, from: Vec, x: number, y: number, z: number): Axis {
  const dx = way[0][0] * x + way[1][0] * y + way[2][0] * z;
  const dy = way[0][1] * x + way[1][1] * y + way[2][1] * z;
  const dz = way[0][2] * x + way[1][2] * y + way[2][2] * z;
  set(out, from[0] + dx, from[1] + dy, from[2] + dz);
  return out;
}

export const wrapped = (value: number, period: number) => ((value % period) + period) % period;

/** 0 before `from`, 1 between `up` and `down`, 0 again after `to`. */
export function spell(t: number, from: number, up: number, down: number, to: number): number {
  const rise = Math.min(1, Math.max(0, (t - from) / (up - from)));
  const fall = Math.min(1, Math.max(0, (to - t) / (to - down)));
  const k = Math.min(rise, fall);
  return k * k * (3 - 2 * k);
}
