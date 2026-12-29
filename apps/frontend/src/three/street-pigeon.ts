import type * as THREE from 'three';
import { type Grain, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';

const PINK: Tone = [1.5, 0.52, 0.5];

type Ring = readonly [z: number, y: number, rx: number, ry: number, tone: Tone];

const BODY: readonly Ring[] = [
  [-0.262, 0.082, 0, 0, 0.26],
  [-0.258, 0.083, 0.038, 0.005, 0.26],
  [-0.212, 0.093, 0.038, 0.009, 0.3],
  [-0.205, 0.095, 0.037, 0.01, 0.82],
  [-0.15, 0.108, 0.034, 0.024, 0.9],
  [-0.085, 0.124, 0.056, 0.05, 1],
  [-0.015, 0.134, 0.068, 0.064, 1],
  [0.045, 0.145, 0.066, 0.068, 0.94],
  [0.082, 0.174, 0.048, 0.056, [0.56, 0.5, 0.74]],
  [0.098, 0.207, 0.034, 0.038, [0.36, 0.66, 0.5]],
  [0.108, 0.236, 0.027, 0.029, [0.5, 0.54, 0.7]],
  [0.118, 0.256, 0.018, 0.018, [0.55, 0.59, 0.7]],
];
const FROM_AFAR = [0, 1, 4, 6, 8, 11];

const FOLDED: readonly (readonly [z: number, y: number, rx: number, ry: number, light: number])[] = [
  [0.078, 0.158, 0.055, 0.05, 1.06],
  [0.055, 0.15, 0.073, 0.066, 1.06],
  [-0.03, 0.137, 0.076, 0.068, 1],
  [-0.075, 0.13, 0.068, 0.058, 0.3],
  [-0.1, 0.126, 0.06, 0.049, 0.98],
  [-0.14, 0.119, 0.046, 0.034, 0.28],
  [-0.165, 0.115, 0.038, 0.027, 0.9],
  [-0.235, 0.104, 0.012, 0.01, 0.26],
];
const FOLDED_AFAR = [0, 2, 5, 7];

const EYE: readonly (readonly [size: number, out: number, tone: Tone])[] = [
  [0.0056, 0.0185, [1.7, 0.42, 0.1]],
  [0.0034, 0.0222, [1.7, 0.42, 0.1]],
  [0.0033, 0.0223, 0.03],
  [0, 0.0232, 0.03],
];

function wings(sculpt: Sculpt, near: boolean) {
  const rows = near ? FOLDED : FOLDED.filter((_, i) => FOLDED_AFAR.includes(i));
  const columns = near ? 4 : 3;
  for (const side of [-1, 1]) {
    sculpt.sheet(
      rows.length,
      columns,
      (r, c) => {
        const [z, y, rx, ry, light] = rows[r];
        const k = r / (rows.length - 1);
        const down = side > 0 ? c / (columns - 1) : 1 - c / (columns - 1);
        const angle = mix(0.3, mix(2, 1.5, k), down);
        const lifted = down === 0 || down === 1 ? 0.86 : 1;
        return {
          x: side * Math.sin(angle) * rx * lifted,
          y: y + Math.cos(angle) * ry * lifted,
          z,
          tone: down === 0 ? 0.9 : light,
        };
      },
      false
    );
  }
}

function legs(sculpt: Sculpt, near: boolean) {
  for (const side of [-1, 1]) {
    sculpt.bar([side * 0.026, 0.09, -0.005], [side * 0.03, 0.006, 0.012], 0.01, 0.0045, near ? 5 : 3, PINK);
    for (const turn of near ? [-0.6, 0, 0.6] : [0]) {
      const toe = [side * 0.03 + Math.sin(turn) * 0.04, 0.003, 0.012 + Math.cos(turn) * 0.04] as const;
      sculpt.bar([side * 0.03, 0.007, 0.012], toe, 0.005, 0.002, 3, PINK);
    }
  }
}

export function pigeon(grain: Grain): THREE.BufferGeometry {
  const near = grain === 'near';
  const rings = near ? BODY : BODY.filter((_, i) => FROM_AFAR.includes(i));
  const sculpt = new Sculpt()
    .tube(
      rings.map(([z, y, rx, ry, tone]) => ({ at: [0, y, z] as const, rx, ry, tone })),
      near ? 8 : 6,
      'z'
    )
    .ball(0, 0.256, 0.12, 0.0225, 0.0235, 0.03, near ? 8 : 5, near ? 6 : 4, [0.56, 0.6, 0.7]);
  wings(sculpt, near);
  legs(sculpt, near);
  if (!near) return sculpt.bar([0, 0.255, 0.138], [0, 0.246, 0.171], 0.009, 0, 3, 0.28).finish();
  sculpt.tube(
    [
      { at: [0, 0.255, 0.136], rx: 0.01, ry: 0.0095, tone: 1.4 },
      { at: [0, 0.2535, 0.15], rx: 0.0065, ry: 0.0065, tone: 0.5 },
      { at: [0, 0.246, 0.168], rx: 0.003, ry: 0.003, tone: 0.22 },
      { at: [0, 0.243, 0.17], rx: 0, ry: 0, tone: 0.2 },
    ],
    5,
    'z'
  );
  for (const side of [-1, 1]) {
    const ring = (r: number, c: number) => {
      const angle = (c / 6) * Math.PI * 2 * side;
      const [size, out, tone] = EYE[r];
      return { x: side * out, y: 0.261 + Math.cos(angle) * size, z: 0.127 + Math.sin(angle) * size, tone };
    };
    sculpt.sheet(EYE.length, 7, ring, false);
  }
  return sculpt.finish();
}

export function wing(grain: Grain): THREE.BufferGeometry {
  const [rows, columns] = grain === 'near' ? [5, 3] : [4, 3];
  return new Sculpt()
    .sheet(
      rows,
      columns,
      (r, c) => {
        const [along, back] = [r / (rows - 1), c / (columns - 1)];
        const chord = mix(0.15, 0.06, along ** 1.6);
        const lead = 0.075 - 0.06 * along ** 2;
        return {
          x: along * 0.24,
          y: 0.012 * Math.sin(Math.PI * back) * (1 - along * 0.6),
          z: lead - back * chord,
          tone: 0.95 - 0.5 * hill(back, 0.7, 0.2) * smooth(1, 0.75, along) - 0.5 * smooth(0.72, 1, along),
        };
      },
      false
    )
    .finish();
}
