import type * as THREE from 'three';
import { around, type Grain, Sculpt, type Spot, type Station, smooth, station, type Tone } from './figure-sculpt';

const [SHELL, SEAM, GLASS]: readonly Tone[] = [
  [0.88, 0.887, 0.863],
  [0.2, 0.215, 0.23],
  [0.008, 0.009, 0.012],
];
const [LEATHER, BADGE]: readonly Tone[] = [
  [0.022, 0.02, 0.02],
  [0.66, 0.37, 0.05],
];

const HELMET: readonly Station[] = [
  [-0.088, 0.07, 0.088, 0.078],
  [-0.06, 0.086, 0.112, 0.094],
  [-0.02, 0.098, 0.124, 0.108],
  [0.03, 0.105, 0.127, 0.119],
  [0.08, 0.107, 0.127, 0.124],
  [0.13, 0.102, 0.118, 0.119],
  [0.165, 0.092, 0.106, 0.109],
  [0.193, 0.074, 0.086, 0.089],
  [0.211, 0.052, 0.061, 0.063],
  [0.22, 0.03, 0.035, 0.036],
  [0.223, 0.002, 0.002, 0.002],
];
const JACKET: readonly Station[] = [
  [0.9, 0.172, 0.13, 0.14],
  [1.04, 0.153, 0.118, 0.112],
  [1.16, 0.169, 0.128, 0.116],
  [1.25, 0.182, 0.135, 0.123],
  [1.3, 0.182, 0.124, 0.124],
  [1.36, 0.178, 0.112, 0.122],
  [1.42, 0.15, 0.082, 0.1],
];
const LEG: readonly Station[] = [
  [0.1, 0.05, 0.052, 0.055],
  [0.34, 0.058, 0.055, 0.066],
  [0.5, 0.062, 0.062, 0.062],
  [0.62, 0.074, 0.074, 0.07],
  [0.9, 0.088, 0.09, 0.09],
];

/** In step with the hips and feet of `AT_EASE` in panem-regalia.ts. */
const legAt = (side: number, y: number) => side * (0.09 + (0.93 - y) * 0.066);
const jaw = (angle: number, y: number) => 0.015 * smooth(0.45, 0.95, Math.cos(angle)) * smooth(0.034, 0.018, y);

interface Cover {
  form: readonly Station[];
  from: number;
  to: number;
  facing?: number;
  half: number;
  out: number;
  tone: Tone;
  middle?: (y: number) => number;
  extra?: (angle: number, y: number) => number;
  rim?: boolean;
}

function cover(
  sculpt: Sculpt,
  [rows, columns]: readonly [number, number],
  { form, from, to, facing = 0, half, out, tone, middle = () => 0, extra = () => 0, rim = true }: Cover
) {
  sculpt.sheet(
    rows,
    columns,
    (r, c) => {
      const [up, along] = [r / (rows - 1), (c / (columns - 1)) * 2 - 1];
      const round = 1 - 0.16 * along ** 6;
      const y = from + (to - from) * (0.5 + (up - 0.5) * round);
      const angle = facing + along * half * (1 - 0.1 * (2 * up - 1) ** 6);
      const [x, z] = around(station(form, y), angle);
      const size = Math.hypot(x, z) || 1;
      const edge = rim ? smooth(0, 0.16, Math.min(up, 1 - up, (1 + along) / 2, (1 - along) / 2)) : 1;
      const grow = 1 + (out * edge + extra(angle, y)) / size;
      return { x: middle(y) + x * grow, y, z: z * grow, tone };
    },
    false
  );
}

function lame(sculpt: Sculpt, columns: number, side: number, [x, y, z]: Spot, [w, h, d]: Spot, rise: number) {
  const [out, up] = [side * Math.cos(rise), Math.sin(rise)];
  const rings = [0, 0.32, 0.62, 0.84, 1, 1.03];
  sculpt.sheet(rings.length, columns, (r, c) => {
    const [open, turn] = [Math.min(1, rings[r]) * 1.35, (c / columns) * Math.PI * 2];
    const size = rings[r] > 1 ? 0.86 : 1;
    const [along, across, ahead] = [Math.cos(open), Math.sin(open) * Math.sin(turn), Math.sin(open) * Math.cos(turn)];
    return {
      x: x + (along * out - across * up * side) * w * size,
      y: y + (along * up + across * Math.abs(out)) * h * size,
      z: z + ahead * d * size,
      tone: rings[r] > 1 ? SEAM : SHELL,
    };
  });
}

export function peacekeeperHelmet(grain: Grain): THREE.BufferGeometry {
  const near = grain === 'near';
  const sculpt = new Sculpt();
  const rows = near
    ? [-0.088, -0.074, -0.046, -0.012, 0.018, 0.034, 0.07, 0.105, 0.138, 0.166, 0.188, 0.205, 0.217, 0.223]
    : [-0.088, -0.03, 0.03, 0.1, 0.16, 0.2, 0.223];
  const columns = near ? 26 : 12;
  sculpt.sheet(rows.length, columns, (r, c) => {
    const [y, angle] = [rows[r], (c / columns) * Math.PI * 2];
    const [x, z] = around(station(HELMET, y), angle, 0.94);
    const grow = 1 + jaw(angle, y) / (Math.hypot(x, z) || 1);
    return { x: x * grow, y, z: z * grow, tone: SHELL };
  });
  const pane = { form: HELMET, rim: false, extra: jaw };
  if (near) cover(sculpt, [5, 15], { ...pane, from: 0.03, to: 0.126, half: 1.24, out: 0.0016, tone: SEAM });
  cover(sculpt, near ? [5, 15] : [3, 7], { ...pane, from: 0.037, to: 0.119, half: 1.16, out: 0.0036, tone: GLASS });
  if (!near) return sculpt.finish();
  for (const y of [-0.052, -0.034])
    cover(sculpt, [2, 5], { ...pane, from: y - 0.0035, to: y + 0.0035, half: 0.24, out: 0.0016, tone: GLASS });
  const ridge = [
    [-0.014, -0.002],
    [-0.009, 0.006],
    [0, 0.009],
    [0.009, 0.006],
    [0.014, -0.002],
  ];
  sculpt.sheet(
    13,
    ridge.length,
    (r, c) => {
      const angle = 0.42 + (r / 12) * (Math.PI - 0.7);
      const [x, lift] = ridge[c];
      const thin = smooth(0, 0.12, Math.min(r / 12, 1 - r / 12));
      const [reach, tall] = [0.1245 + lift * thin, 0.1525 + lift * thin];
      return { x, y: 0.0705 + Math.sin(angle) * tall, z: Math.cos(angle) * reach, tone: SHELL };
    },
    false
  );
  for (const side of [-1, 1])
    sculpt
      .ball(side * 0.104, 0.05, -0.014, 0.014, 0.036, 0.036, 14, 4, SEAM)
      .ball(side * 0.113, 0.05, -0.014, 0.01, 0.021, 0.021, 12, 4, SHELL);
  return sculpt.finish();
}

export function peacekeeperPlates(grain: Grain): THREE.BufferGeometry {
  const near = grain === 'near';
  const sculpt = new Sculpt();
  const [broad, slim]: readonly (readonly [number, number])[] = near
    ? [
        [7, 11],
        [6, 9],
      ]
    : [
        [4, 5],
        [3, 5],
      ];
  cover(sculpt, broad, { form: JACKET, from: 1.19, to: 1.42, half: 1.16, out: 0.019, tone: SHELL });
  cover(sculpt, slim, { form: JACKET, from: 1.035, to: 1.17, half: 0.98, out: 0.015, tone: SHELL });
  cover(sculpt, broad, { form: JACKET, from: 1.12, to: 1.41, facing: Math.PI, half: 1.05, out: 0.02, tone: SHELL });
  for (const side of [-1, 1]) {
    const leg = { form: LEG, tone: SHELL, middle: (y: number) => legAt(side, y) };
    cover(sculpt, slim, { ...leg, from: 0.57, to: 0.82, half: 1.25, out: 0.016 });
    cover(sculpt, slim, { ...leg, from: 0.13, to: 0.45, half: 1.5, out: 0.016 });
    const [round, tall] = near ? [12, 6] : [6, 4];
    sculpt.ball(legAt(side, 0.505), 0.505, 0.048, 0.05, 0.056, 0.034, round, tall, SHELL);
    lame(sculpt, round, side, [side * 0.168, 1.315, -0.012], [0.082, 0.082, 0.084], 0.25);
    lame(sculpt, round, side, [side * 0.146, 1.352, -0.008], [0.1, 0.1, 0.098], 0.75);
    if (near)
      sculpt.block([side * 0.128, 0.9, 0.105], [0.066, 0.085, 0.045], { tone: LEATHER, foot: 0.8, belly: 0.04 });
  }
  cover(sculpt, [4, near ? 25 : 11], { form: JACKET, from: 0.95, to: 1.0, half: Math.PI, out: 0.024, tone: LEATHER });
  if (near)
    sculpt
      .block([0, 0.973, 0.131], [0.062, 0.05, 0.026], { tone: BADGE, foot: 0.9, belly: 0.02 })
      .ball(0.082, 1.305, 0.138, 0.021, 0.021, 0.009, 14, 4, BADGE);
  return sculpt.finish();
}
