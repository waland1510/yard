import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { clay, type Limb, type Lump, sculpt } from '../sculpture';

const COAT = new THREE.Color(0xfffaf6);
const HOLLOWS = new THREE.Color(0xcfa8c4);
const MANE = 0xff8fc4;
const DEEP = 0xf2509c;
const GOLD = 0xf6c65a;

const BODY: (Lump | Limb)[] = [
  { at: [0, 1.24, -0.05], size: [0.32, 0.35, 0.74] },
  { at: [0, 1.3, 0.48], size: [0.27, 0.35, 0.34] },
  { at: [0, 1.33, -0.62], size: [0.33, 0.35, 0.4] },
  { from: [0, 1.42, 0.6], to: [0, 1.98, 0.9], thick: [0.25, 0.14] },
  { at: [0, 2.08, 1.0], size: [0.105, 0.13, 0.17] },
  { from: [0, 2.08, 1.04], to: [0, 1.82, 1.34], thick: [0.115, 0.075] },
  { from: [0.16, 1.12, 0.54], to: [0.15, 0.62, 0.55], thick: [0.12, 0.07] },
  { from: [0.15, 0.62, 0.55], to: [0.15, 0.18, 0.52], thick: [0.068, 0.045] },
  { from: [-0.16, 1.12, 0.56], to: [-0.15, 0.92, 1.0], thick: [0.12, 0.072] },
  { from: [-0.15, 0.92, 1.0], to: [-0.15, 0.55, 0.88], thick: [0.068, 0.045] },
  { from: [0.18, 1.14, -0.7], to: [0.17, 0.7, -0.84], thick: [0.18, 0.085] },
  { from: [0.17, 0.7, -0.84], to: [0.16, 0.18, -0.74], thick: [0.072, 0.045] },
  { from: [-0.18, 1.14, -0.68], to: [-0.17, 0.7, -0.72], thick: [0.18, 0.085] },
  { from: [-0.17, 0.7, -0.72], to: [-0.16, 0.18, -0.6], thick: [0.072, 0.045] },
];

const field = clay(BODY, 0.1);

/** A white pony in harness, stepping towards z. */
export const pony = (fine: boolean) =>
  modelled((kit) => {
    const cast = sculpt(field, {
      low: [-0.5, 0.06, -1.15],
      high: [0.5, 2.34, 1.5],
      cell: fine ? 0.05 : 0.1,
      colour: COAT,
      patina: HOLLOWS,
    });
    kit.shape(cast, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    if (!fine)
      for (const part of BODY) {
        if ('from' in part && part.thick[1] < 0.05) kit.rod('solid', COAT, part.from, part.to, 0.055);
      }
    for (const [x, y, z] of [
      [0.15, 0.1, 0.53],
      [-0.15, 0.48, 0.86],
      [0.16, 0.1, -0.73],
      [-0.16, 0.1, -0.59],
    ])
      kit.post('solid', GOLD, [x, y - 0.1, z], 0.068, 0.14);
    const locks = fine ? 13 : 6;
    for (let i = 0; i < locks; i++) {
      const s = i / (locks - 1);
      const colour = i % 2 ? MANE : DEEP;
      const size = 1.15 - 0.35 * s;
      kit.clump('solid', colour, [0.07, 2.22 - s * 0.72, 0.94 - s * 0.52], [0.1 * size, 0.15 * size, 0.13 * size], i);
      kit.clump('solid', colour, [0.13, 2.06 - s * 0.7, 0.88 - s * 0.46], [0.07, 0.18 * size, 0.1 * size], i * 2);
      const fall = Math.sin(s * 2.1);
      kit.clump(
        'solid',
        colour,
        [0.02 * Math.sin(i * 2), 1.5 + 0.12 * fall - s ** 1.6 * 1.05, -1 - 0.34 * fall],
        [0.1 + 0.05 * fall, 0.17, 0.11 + 0.05 * fall],
        i
      );
    }
    for (const side of [-1, 1]) {
      kit.shape(CONE, 'solid', COAT, [side * 0.065, 2.16, 0.94], [0.04, 0.15, 0.03], [-0.15, 0, -side * 0.2]);
      kit.ball('solid', 0x2a1a30, [side * 0.1, 2.08, 1.1], [0.018, 0.027, 0.03]);
      kit.ball('solid', 0xd89ab8, [side * 0.045, 1.8, 1.4], [0.016, 0.02, 0.012]);
      kit.rod('solid', DEEP, [side * 0.115, 2.14, 1.0], [side * 0.085, 1.88, 1.27], 0.012);
      kit.rod('solid', DEEP, [side * 0.29, 1.38, 0.62], [side * 0.36, 1.2, -1.5], 0.02);
    }
    kit.rod('solid', DEEP, [-0.09, 1.9, 1.26], [0.09, 1.9, 1.26], 0.016);
    kit.shape(new THREE.TorusGeometry(1, 0.13, 6, 16), 'solid', GOLD, [0, 1.38, 0.5], [0.3, 0.4, 0.4], [0.5, 0, 0]);
    kit.ball('solid', DEEP, [0, 1.35, -0.1], [0.335, 0.28, 0.26]);
    kit.ball('solid', GOLD, [0, 1.6, -0.1], [0.08, 0.06, 0.12]);
    for (const [turn, tall] of [
      [-0.35, 0.42],
      [0, 0.55],
      [0.35, 0.42],
    ])
      kit.shape(CONE, 'solid', turn ? MANE : 0xfff2f8, [0, 2.2 + tall, 0.98], [0.1, tall, 0.05], [Math.PI, 0, turn]);
    kit.ball('solid', GOLD, [0, 2.22, 0.99], [0.05, 0.05, 0.05]);
  });
