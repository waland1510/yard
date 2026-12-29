import * as THREE from 'three';
import { CHEST, DYES, FOOT, FORE, RIGHT, SHOULDER_X } from '../figure-bones';
import { onLeg, onSleeve, type Pattern } from '../figure-pattern';
import { around, mix, type Station, smooth, station, type Tone } from '../figure-sculpt';
import { shaft, shoe } from '../figure-shoes';
import { Tailor } from '../figure-tailor';

/** Any longer, it fills the view of whoever looks down at it. */
export const TRUNK = 0.42;
/** Must be none of `DYES`, or `sewn` would colour over the tones. */
const PAINTED = 7;
const [COAT, CORDUROY, LEATHER] = [0x35604f, 0x34363f, 0x6a4124];

type Wool = readonly [number, number, number];
const wool = (hex: number): Wool => {
  const { r, g, b } = new THREE.Color(hex);
  return [r, g, b];
};
const lit = ([r, g, b]: Wool, light: number): Tone => [r * light, g * light, b * light];
const [CREAM, MUSTARD, RUST] = [wool(0xf3e8cf), wool(0xd9992a), wool(0xa8481f)];
const MITTENS = [wool(0xb3202a), wool(0x2a6f95)] as const;

const PUFFER: Pattern = {
  body: [
    [0.86, 0.172, 0.13, 0.142],
    [0.95, 0.186, 0.148, 0.152],
    [1.08, 0.181, 0.143, 0.141],
    [1.2, 0.188, 0.144, 0.14],
    [1.3, 0.19, 0.138, 0.142],
    [1.36, 0.183, 0.124, 0.136],
    [1.402, 0.165, 0.104, 0.12],
    [1.437, 0.126, 0.084, 0.1],
    [1.478, 0.08, 0.07, 0.08],
  ],
  pleats: [0.015, 5],
  sleeve: 0.07,
  cuff: 0.05,
  leg: 'trousers',
  neckline: null,
  collar: 'stand',
};

const BAFFLE = 0.062;
const SIDES = [
  [0, 1],
  [1, -1],
] as const;
const TURN = Math.PI * 2;

function sleeves({ sculpt, near }: Tailor) {
  const [rows, columns] = near ? [45, 14] : [8, 7];
  const [top, end] = [1.415, 0.885];
  for (const [i, side] of SIDES)
    sculpt.sheet(rows + 1, columns, (r, c) => {
      const lip = r === rows;
      const y = lip ? end + 0.02 : mix(top, end, r / (rows - 1));
      const puff = Math.abs(Math.sin(((y - end) / BAFFLE) * Math.PI)) ** 0.55;
      const shoulder = smooth(top + 0.004, 1.36, y);
      const wide =
        mix(0.05, 0.071, smooth(end, 1.2, y)) * (near ? 0.86 + 0.17 * puff : 0.98) * (0.12 + 0.88 * shoulder);
      const angle = (c / columns) * TURN;
      const inner = Math.max(0, -side * Math.sin(angle)) * smooth(0.95, 1.25, y);
      return {
        x: side * (SHOULDER_X - 0.03 * (1 - shoulder)) + Math.sin(angle) * wide * (lip ? 0.75 : 1),
        y,
        z: -0.005 + Math.cos(angle) * wide * (lip ? 0.75 : 1.03),
        tone: lip ? 0.2 : (near ? 0.62 + 0.42 * puff : 0.94) - 0.25 * inner,
        dye: DYES.coat,
        ...onSleeve(y, i * RIGHT),
      };
    });
}

function cuffs({ sculpt, near }: Tailor) {
  const rings: readonly (readonly [y: number, wide: number])[] = near
    ? [
        [0.918, 0.046],
        [0.92, 0.055],
        [0.905, 0.0575],
        [0.892, 0.0565],
        [0.878, 0.052],
        [0.864, 0.046],
        [0.85, 0.042],
      ]
    : [
        [0.92, 0.057],
        [0.86, 0.044],
      ];
  const columns = near ? 28 : 7;
  for (const [i, side] of SIDES)
    sculpt.sheet(rings.length, columns, (r, c) => {
      const [y, wide] = rings[r];
      const angle = (c / columns) * TURN;
      const reach = wide * (near ? 1 + 0.022 * (c % 2 ? 1 : -1) : 1);
      return {
        x: side * SHOULDER_X + Math.sin(angle) * reach,
        y,
        z: -0.004 + Math.cos(angle) * reach,
        tone: lit(r === 2 || r === 3 ? MITTENS[i] : CREAM, near ? (c % 2 ? 1.02 : 0.74) : 0.9),
        dye: PAINTED,
        pulls: [[FORE + i * RIGHT, 1]],
      };
    });
}

const FIST: readonly (readonly [inward: number, y: number, wide: number, thick: number])[] = [
  [0, 0.878, 0.036, 0.03],
  [0, 0.842, 0.045, 0.03],
  [0.002, 0.806, 0.052, 0.03],
  [0.011, 0.772, 0.053, 0.029],
  [0.034, 0.744, 0.052, 0.026],
  [0.062, 0.737, 0.05, 0.024],
  [0.086, 0.752, 0.047, 0.023],
  [0.096, 0.779, 0.042, 0.021],
  [0.095, 0.8, 0.028, 0.013],
  [0.094, 0.807, 0, 0],
];
const THUMB: readonly (readonly [inward: number, y: number, z: number, round: number])[] = [
  [0.004, 0.856, 0.026, 0.014],
  [0.012, 0.836, 0.043, 0.0185],
  [0.034, 0.812, 0.058, 0.019],
  [0.06, 0.794, 0.06, 0.0175],
  [0.08, 0.784, 0.053, 0.014],
  [0.088, 0.78, 0.048, 0],
];
/** Where the bar lies in `FIST`, measured from the wrist: the two have to change together. */
export const GRASP = { inward: 0.052, on: 0.078 } as const;

type Stop = readonly [number, number, number, number];

function along(stops: readonly Stop[], share: number): Stop {
  const at = Math.min(share * (stops.length - 1), stops.length - 1.0001);
  const k = Math.floor(at);
  const [a, b, c, d] = [k - 1, k, k + 1, k + 2].map((n) => stops[THREE.MathUtils.clamp(n, 0, stops.length - 1)]);
  const t = at - k;
  const curve = (n: 0 | 1 | 2 | 3) => {
    const [from, to] = [(c[n] - a[n]) / 2, (d[n] - b[n]) / 2];
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * b[n] + (t3 - 2 * t2 + t) * from + (3 * t2 - 2 * t3) * c[n] + (t3 - t2) * to;
  };
  return [curve(0), curve(1), curve(2), curve(3)];
}

function mittens({ sculpt, near }: Tailor) {
  const [rows, columns] = near ? [31, 16] : [10, 7];
  const [thumbRows, thumbColumns] = near ? [9, 8] : [4, 5];
  const knit = (r: number, c: number) => (near ? 0.86 + 0.16 * ((r + c) % 2) : 0.94);
  for (const [i, side] of SIDES) {
    const held = { dye: PAINTED, pulls: [[FORE + i * RIGHT, 1]] } as const;
    sculpt.sheet(rows, columns, (r, c) => {
      const share = r / (rows - 1);
      const [inward, y, wide, thick] = along(FIST, share);
      const [before, after] = [along(FIST, Math.max(0, share - 0.02)), along(FIST, Math.min(1, share + 0.02))];
      const [run, fall] = [after[0] - before[0], after[1] - before[1]];
      const long = Math.hypot(run, fall) || 1;
      const angle = (c / columns) * TURN;
      const [out, broad] = [Math.sin(angle) * Math.max(0, thick), Math.cos(angle) * Math.max(0, wide)];
      const patterned = near && (r === 9 || r === 13 || (r === 11 && c % 4 < 2));
      return {
        x: side * (SHOULDER_X - inward - (fall / long) * out),
        y: y + (run / long) * out,
        z: 0.002 + broad,
        tone: lit(patterned ? CREAM : MITTENS[i], knit(r, c)),
        ...held,
      };
    });
    sculpt.sheet(thumbRows, thumbColumns, (r, c) => {
      const [inward, y, z, round] = along(THUMB, r / (thumbRows - 1));
      const angle = (c / thumbColumns) * TURN;
      const out = Math.sin(angle) * Math.max(0, round) * 0.7;
      return {
        x: side * (SHOULDER_X - inward) + out,
        y: y + out,
        z: z + Math.cos(angle) * Math.max(0, round),
        tone: lit(MITTENS[i], knit(r, c)),
        ...held,
      };
    });
  }
}

const TROUSERS: readonly Station[] = [
  [0.05, 0.056, 0.064, 0.064],
  [0.17, 0.056, 0.054, 0.068],
  [0.32, 0.061, 0.058, 0.077],
  [0.44, 0.064, 0.066, 0.07],
  [0.505, 0.067, 0.078, 0.064],
  [0.58, 0.072, 0.079, 0.075],
  [0.7, 0.081, 0.086, 0.089],
  [0.84, 0.083, 0.088, 0.098],
  [0.95, 0.07, 0.08, 0.092],
];
const LACES = [
  [0.086, 0.046],
  [0.07, 0.071],
  [0.054, 0.095],
] as const;

function legs({ sculpt, near }: Tailor) {
  const [rows, columns] = near ? [19, 24] : [6, 7];
  for (const [i, side] of SIDES) {
    sculpt.sheet(rows, columns, (r, c) => {
      const y = mix(0.95, 0.22, r / (rows - 1));
      const angle = (c / columns) * TURN;
      const crease = near ? 1 + 0.022 * Math.sin(y * 74 + Math.sin(angle) * 2) * smooth(0.7, 0.5, y) : 1;
      const [x, z] = around(station(TROUSERS, y), angle, 1);
      const inner = Math.max(0, -side * Math.sin(angle)) * smooth(0.45, 0.8, y);
      return {
        x: side * 0.09 + x * crease,
        y,
        z: z * crease - 0.004,
        tone: (near ? (c % 2 ? 1.12 : 0.74) : 0.95) - 0.3 * inner,
        dye: DYES.legs,
        ...onLeg(y, i * RIGHT),
      };
    });
    const pulls = [[FOOT + i * RIGHT, 1]] as const;
    shoe(sculpt, near, [side * 0.09, 0, 0], side, { dye: DYES.shoes, pulls });
    shaft(sculpt, near, [side * 0.09, 0, -0.004], (y) => ({ dye: DYES.shoes, ...onLeg(y, i * RIGHT) }));
    if (!near) continue;
    for (const [y, z] of LACES)
      sculpt.tube(
        [-0.024, 0.024].map((x) => ({
          at: [side * (0.09 + 0.05 * z) + x, y, z] as const,
          rx: 0.0052,
          ry: 0.0052,
          tone: CREAM,
        })),
        5,
        'x',
        { dye: PAINTED, pulls }
      );
  }
}

function scarf({ sculpt, near }: Tailor) {
  const [stripes, columns, inner] = near ? [18, 10, 14] : [6, 5, 7];
  const onChest = { dye: PAINTED, pulls: [[CHEST, 1]] } as const;
  const colours = [MUSTARD, RUST, MUSTARD, CREAM];
  const rib = (c: number) => (near ? (c % 2 ? 1.04 : 0.78) : 0.92);
  /** Two rows lie on each seam between stripes, or their vertex colours would blend. */
  const stripedAt = (r: number, count: number) => {
    const which = Math.floor(r / 3);
    return { share: (which + (r % 3) / 2) / count, colour: colours[which % 4] };
  };
  sculpt.sheet(stripes * 3, columns, (r, c) => {
    const { share, colour } = stripedAt(r, stripes);
    const turn = -0.5 + share * 1.5 * TURN;
    const end = Math.min(1, share * 14, (1 - share) * 14) ** 0.5;
    const thick = 0.026 * end * (1 + 0.1 * Math.sin(turn * 5));
    const wide = 0.074 + 0.011 * Math.sin(turn * 2 + 1) + 0.012 * share;
    const section = (c / columns) * TURN;
    const away = wide + Math.cos(section) * thick;
    return {
      x: Math.sin(turn) * away,
      y: 1.462 + (0.028 * share + 0.01 * Math.sin(turn * 3) + Math.sin(section) * thick * 0.95) / TRUNK,
      z: Math.cos(turn) * away - 0.012,
      tone: lit(colour, rib(c)),
      ...onChest,
    };
  });
  sculpt.sheet(4, inner, (r, c) => {
    const [angle, wide] = [(c / inner) * TURN, [0.07, 0.055, 0.028, 0][r]];
    return {
      x: Math.sin(angle) * wide,
      y: 1.468 + [0, 0.006, 0.01, 0.011][r],
      z: Math.cos(angle) * wide - 0.012,
      tone: lit(RUST, 0.5),
      ...onChest,
    };
  });
  for (const [x, low, lean] of [
    [0.045, 1.0, 0.05],
    [-0.04, 1.14, -0.04],
  ]) {
    const long = near ? 7 : 4;
    sculpt.sheet(long * 3, columns, (r, c) => {
      const { share, colour } = stripedAt(r, long);
      const y = mix(1.47, low, share);
      const angle = (c / columns) * TURN;
      return {
        x: x + lean * (1.47 - y) + Math.sin(angle) * (0.036 + 0.004 * share),
        y,
        z:
          mix(0.086, 0.158, smooth(1.47, 1.3, y)) -
          0.016 * smooth(1.2, 1.02, y) +
          Math.cos(angle) * (share === 1 ? 0.002 : 0.0125),
        tone: lit(colour, rib(c)),
        ...onChest,
      };
    });
  }
}

function sewn(fine: boolean): THREE.BufferGeometry {
  const tailor = new Tailor(PUFFER, fine ? 'near' : 'far').trunk().front();
  for (const piece of [sleeves, cuffs, mittens, legs, scarf]) piece(tailor);
  const body = tailor.sculpt.finish(true);
  const { dye, bones, pulls, color } = body.attributes;
  const hues = new Map<number, THREE.Color>([
    [DYES.coat, new THREE.Color(COAT)],
    [DYES.legs, new THREE.Color(CORDUROY)],
    [DYES.shoes, new THREE.Color(LEATHER)],
  ]);
  for (let i = 0; i < color.count; i++) {
    const hue = hues.get(dye.getX(i));
    if (hue) color.setXYZ(i, color.getX(i) * hue.r, color.getY(i) * hue.g, color.getZ(i) * hue.b);
  }
  const share = (_: unknown, i: number) => pulls.getComponent(Math.floor(i / 4), i % 4);
  body.setAttribute('skinIndex', new THREE.BufferAttribute(Uint8Array.from(bones.array), 4));
  body.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from({ length: color.count * 4 }, share), 4));
  for (const spent of ['dye', 'bones', 'pulls']) body.deleteAttribute(spent);
  return body;
}

const worn = new Map<boolean, THREE.BufferGeometry>();

export function ridersClothes(fine: boolean): THREE.BufferGeometry {
  const known = worn.get(fine) ?? sewn(fine);
  worn.set(fine, known);
  return known.clone();
}
