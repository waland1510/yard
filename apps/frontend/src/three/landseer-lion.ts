import * as THREE from 'three';
import { type Cast, clay, type Field, type Limb, type Lump, melt, sculpt, sculptAhead, span } from './sculpture';

const BODY: (Lump | Limb)[] = [
  { at: [0, 0.8, -0.5], size: [0.76, 0.74, 1.7] },
  { at: [0, 0.94, 0.72], size: [0.78, 0.86, 0.8] },
  { at: [0, 0.78, -1.75], size: [0.8, 0.74, 0.78] },
  { at: [0.6, 0.62, -1.5], size: [0.4, 0.66, 0.78] },
  { from: [0.84, 0.2, -1.6], to: [0.9, 0.17, -0.42], thick: [0.21, 0.16] },
  { at: [0.9, 0.15, -0.2], size: [0.19, 0.15, 0.34] },
  { at: [0.58, 0.76, 0.72], size: [0.34, 0.7, 0.54] },
  { from: [0.56, 0.36, 0.85], to: [0.54, 0.24, 2.3], thick: [0.26, 0.19] },
  { at: [0.54, 0.19, 2.56], size: [0.26, 0.2, 0.38] },
];

const HEAD: (Lump | Limb)[] = [
  { at: [0, 2.14, 1.42], size: [0.45, 0.47, 0.44] },
  { from: [0, 2.27, 1.66], to: [0, 2.06, 1.96], thick: [0.17, 0.13] },
  { at: [0, 1.93, 1.82], size: [0.31, 0.21, 0.25] },
  { at: [0.14, 1.89, 1.94], size: [0.16, 0.14, 0.16] },
  { at: [0, 2.03, 2.05], size: [0.14, 0.08, 0.07] },
  { at: [0, 1.68, 1.82], size: [0.22, 0.13, 0.22] },
  { at: [0.31, 1.98, 1.56], size: [0.18, 0.26, 0.24] },
  { at: [0.21, 2.35, 1.72], size: [0.18, 0.07, 0.11] },
];

const RUFF: (Lump | Limb)[] = [
  { at: [0, 2.02, 1.02], size: [0.86, 0.94, 0.5], nod: -0.12 },
  { at: [0, 1.42, 1.12], size: [0.66, 0.92, 0.52] },
  { at: [0, 1.62, 0.55], size: [0.68, 0.8, 0.72] },
  { at: [0.48, 2.62, 1.28], size: [0.14, 0.17, 0.09] },
];

const TAIL: Limb[] = [
  { from: [0.35, 0.3, -2.42], to: [0.98, 0.14, -2.2], thick: [0.13, 0.11] },
  { from: [0.98, 0.14, -2.2], to: [1.16, 0.12, -1.2], thick: [0.11, 0.1] },
  { from: [1.16, 0.12, -1.2], to: [1.12, 0.14, -0.86], thick: [0.12, 0.17] },
];

function locks(x: number, y: number, z: number): number {
  const angle = Math.atan2(x, y - 1.9);
  const fall = span(x, y - 1.9, 0);
  const wave = angle * 9 + Math.sin(fall * 5.2 + angle * 2) * 0.9 + z * 2.4;
  return 0.055 * Math.abs(Math.sin(wave)) ** 0.7 + 0.022 * Math.sin(wave * 2.7 + fall * 9);
}

function lionField(): Field {
  const [body, head, ruff, tail] = [clay(BODY, 0.24), clay(HEAD, 0.1), clay(RUFF, 0.22), clay(TAIL, 0.06)];
  return (x, y, z) => {
    const side = Math.abs(x);
    let near = body(side, y, z);
    if (z > 1.9 && y < 0.7) {
      const toe = Math.abs(((side - 0.54) / 0.13 + 8.5) % 1) - 0.5;
      near += 0.05 * Math.max(0, 1 - Math.abs(toe) * 5) * Math.min(1, (z - 2.45) * 4) * Number(z > 2.45);
    }
    if (y > 0.3 && z > -0.4) {
      const mane = ruff(side, y, z);
      near = melt(near, mane < 0.3 ? mane + locks(side, y, z) - 0.03 : mane, 0.1);
      let face = head(side, y, z);
      const mouth = span(y - 1.775 - side * 0.1, Math.max(0, 1.72 - z), Math.max(0, side - 0.24));
      face += 0.032 * Math.max(0, 1 - mouth / 0.045);
      const eye = span(side - 0.2, (y - 2.21) * 1.5, z - 1.76);
      face += 0.05 * Math.max(0, 1 - eye / 0.1);
      near = melt(near, face, 0.07);
    }
    return z < -0.6 && y < 0.6 ? Math.min(near, tail(x, y, z)) : near;
  };
}

const field = lionField();
const BRONZE = new THREE.Color(0x5f503d);
const SOOT = new THREE.Color(0x14140f);

const castAt = (cell: number): Cast => ({
  low: [-1.36, -0.04, -2.72],
  high: [1.36, 3.04, 3.06],
  cell,
  colour: BRONZE,
  patina: SOOT,
});

export const landseerLion = (cell: number): THREE.BufferGeometry => sculpt(field, castAt(cell));

export const lionAhead = (cell: number) => sculptAhead(field, castAt(cell));
