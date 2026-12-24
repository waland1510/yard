import * as THREE from 'three';
import { heart } from '../confections';
import { clay, type Limb, type Lump, sculpt, span } from '../sculpture';
import type { Point, StreetKit } from '../street-kit';

const UPPER: readonly (Lump | Limb)[] = [
  { at: [0, 0.13, 0.74], size: [0.2, 0.13, 0.36] },
  { from: [0, 0.14, 0.6], to: [0, 0.5, -0.02], thick: [0.17, 0.13] },
  { from: [0, 0.5, -0.02], to: [0, 0.68, -0.42], thick: [0.13, 0.15] },
  { at: [0, 0.78, -0.48], size: [0.17, 0.22, 0.17] },
];
const HEEL: readonly Limb[] = [
  { from: [0, 0.64, -0.54], to: [0, 0.3, -0.5], thick: [0.12, 0.06] },
  { from: [0, 0.3, -0.5], to: [0, 0.02, -0.52], thick: [0.06, 0.055] },
];
const upper = clay(UPPER, 0.16);
const heel = clay(HEEL, 0.06);

const shoe = (x: number, y: number, z: number) => {
  const inside = span(x / 0.115, (y - (0.36 - z * 0.62) - 0.3) / 0.24, (z - 0.02) / 0.56) - 1;
  return Math.min(Math.max(upper(x, y, z), -inside * 0.115), heel(x, y, z));
};

/** One shoe, toe towards z, standing on y = 0. */
export function pinkShoe(kit: StreetKit, [x, y, z]: Point, yaw: number, size: number) {
  const cast = {
    low: [-0.26, -0.08, -0.72],
    high: [0.26, 1.06, 1.16],
    cell: kit.fine ? 0.034 : 0.06,
    colour: new THREE.Color(0xf0207f),
    patina: new THREE.Color(0x9c0f50),
  } as const;
  kit.at(x, y, z, yaw, () => {
    kit.shape(sculpt(shoe, cast), 'solid', 0xffffff, [0, 0, 0], [size, size, size]);
    heart(kit, [0, 0.2 * size, 0.98 * size], 0.26 * size, 0xffe08a);
  });
}
