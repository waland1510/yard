export type Vec = readonly [number, number, number];

/** The vectors need not be unit length: each carries the bone's stretch along it. */
export type Bearing = readonly [left: Vec, up: Vec, front: Vec];

export const LEFT: Vec = [1, 0, 0];

export function bearing(pitch: number, turn: number, roll = 0): Bearing {
  const [sy, cy] = [Math.sin(turn), Math.cos(turn)];
  const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
  const [sr, cr] = [Math.sin(roll), Math.cos(roll)];
  return [
    [cy * cr + sy * sp * sr, cp * sr, -sy * cr + cy * sp * sr],
    [-cy * sr + sy * sp * cr, cp * cr, sy * sr + cy * sp * cr],
    [sy * cp, -sp, cy * cp],
  ];
}

export const stretched = ([left, up, front]: Bearing, w: number, h: number, d: number): Bearing => [
  [left[0] * w, left[1] * w, left[2] * w],
  [up[0] * h, up[1] * h, up[2] * h],
  [front[0] * d, front[1] * d, front[2] * d],
];

export function turned([left, up, front]: Bearing, angle: number): Bearing {
  if (angle === 0) return [left, up, front];
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return [
    [left[0] * c - front[0] * s, left[1] * c - front[1] * s, left[2] * c - front[2] * s],
    up,
    [front[0] * c + left[0] * s, front[1] * c + left[1] * s, front[2] * c + left[2] * s],
  ];
}

export const carried = ([left, up, front]: Bearing, [ox, oy, oz]: Vec, x: number, y: number, z: number): Vec => [
  ox + left[0] * x + up[0] * y + front[0] * z,
  oy + left[1] * x + up[1] * y + front[1] * z,
  oz + left[2] * x + up[2] * y + front[2] * z,
];

export function across(up: Vec, hint: Vec): [left: Vec, front: Vec] {
  let lean = hint[0] * up[0] + hint[1] * up[1] + hint[2] * up[2];
  let [x, y, z] = [hint[0] - up[0] * lean, hint[1] - up[1] * lean, hint[2] - up[2] * lean];
  let size = Math.hypot(x, y, z);
  if (size < 0.05) {
    lean = up[2];
    [x, y, z] = [-up[0] * lean, -up[1] * lean, 1 - up[2] * lean];
    size = Math.hypot(x, y, z);
  }
  const left: Vec = [x / size, y / size, z / size];
  return [
    left,
    [left[1] * up[2] - left[2] * up[1], left[2] * up[0] - left[0] * up[2], left[0] * up[1] - left[1] * up[0]],
  ];
}

export function hanging(from: Vec, to: Vec, hint: Vec): Bearing {
  const [dx, dy, dz] = [from[0] - to[0], from[1] - to[1], from[2] - to[2]];
  const length = Math.hypot(dx, dy, dz) || 1e-4;
  const up: Vec = [dx / length, dy / length, dz / length];
  const [left, front] = across(up, hint);
  return [left, up, front];
}

/** `pole` is a direction, not a point. */
export function bend(a: Vec, b: Vec, upper: number, lower: number, pole: Vec): Vec {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const reach = Math.max(1e-4, Math.hypot(dx, dy, dz));
  const span = Math.min(reach, upper + lower - 1e-3);
  const along = (upper * upper - lower * lower + span * span) / (2 * span);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  const [ux, uy, uz] = [dx / reach, dy / reach, dz / reach];
  const lean = pole[0] * ux + pole[1] * uy + pole[2] * uz;
  const [px, py, pz] = [pole[0] - ux * lean, pole[1] - uy * lean, pole[2] - uz * lean];
  const size = Math.hypot(px, py, pz) || 1;
  return [
    a[0] + ux * along + (px / size) * out,
    a[1] + uy * along + (py / size) * out,
    a[2] + uz * along + (pz / size) * out,
  ];
}

export function within(a: Vec, b: Vec, length: number): Vec {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const reach = Math.hypot(dx, dy, dz);
  if (reach <= length) return b;
  const k = length / reach;
  return [a[0] + dx * k, a[1] + dy * k, a[2] + dz * k];
}
