import * as THREE from 'three';
import { flatUv, made, type Quad } from './front-shapes';
import { DRESSED, LEAF, PORTLAND } from './giant-order';
import { type Point, type StreetKit, tinted, wallUv } from './street-kit';

const STEPS = 12;
const swell = (t: number) => 0.62 * (t - 0.14 * Math.sin(Math.PI * 2 * t));

const CONSOLE = made(
  [
    ...Array.from({ length: STEPS }, (_, i): Quad[] => {
      const [z0, z1] = [i / STEPS, (i + 1) / STEPS];
      const [y0, y1] = [swell(z0), swell(z1)];
      const cheek = (x: number): Quad => [
        [x, y0, z0],
        [x, 1, z0],
        [x, 1, z1],
        [x, y1, z1],
      ];
      const [a, b, c, d] = cheek(-0.5);
      return [
        cheek(0.5),
        [d, c, b, a],
        [
          [-0.5, y0, z0],
          [0.5, y0, z0],
          [0.5, y1, z1],
          [-0.5, y1, z1],
        ],
      ];
    }).flat(),
    [
      [-0.5, swell(1), 1],
      [0.5, swell(1), 1],
      [0.5, 1, 1],
      [-0.5, 1, 1],
    ],
  ],
  ([x, y, z]: Point) => flatUv([x + z, y, 0])
);
const ROLL = new THREE.CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2);
const BRACKETS = [-8, -4.4, -1.46, 1.46, 4.4, 8] as const;

interface Balcony {
  width: number;
  deep: number;
  under: number;
}

export function balconyFoot(kit: StreetKit, { width, deep, under }: Balcony) {
  const [reach, high] = [deep - 0.5, 0.98];
  for (const x of BRACKETS) {
    kit.shape(CONSOLE, 'solid', DRESSED, [x, under - high, 0.02], [0.46, high, reach]);
    kit.shape(ROLL, 'solid', PORTLAND, [x, under - 0.24, reach - 0.16], [0.56, 0.17, 0.17]);
    kit.shape(ROLL, 'solid', PORTLAND, [x, under - high + 0.13, 0.2], [0.54, 0.13, 0.13]);
  }
  const y = under - 0.006;
  kit.sheet(
    'wall',
    PORTLAND,
    [-width / 2, y, 0],
    [width, 0, 0],
    [0, 0, deep],
    PORTLAND,
    wallUv(-width / 2, 0, width / 2, deep)
  );
  BRACKETS.slice(1).forEach((right, i) => {
    const [x0, x1] = [BRACKETS[i] + 0.44, right - 0.44];
    const [z0, z1] = [0.36, deep - 0.34];
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (const [inset, wide, thick] of [
      [0, 0.13, 0.07],
      [0.13, 0.08, 0.035],
    ]) {
      const [across, along] = [x1 - x0 - inset * 2, z1 - z0 - inset * 2];
      for (const side of [-1, 1]) {
        kit.box('solid', DRESSED, [x, y - thick, z + (side * (along - wide)) / 2], [across, thick, wide]);
        kit.box('solid', DRESSED, [x + (side * (across - wide)) / 2, y - thick, z], [wide, thick, along - wide * 2]);
      }
    }
    for (let k = 0; k < 4; k++)
      kit.shape(LEAF, 'solid', DRESSED, [x, y, z], [0.34, 0.05, 0.1], [0, (k * Math.PI) / 4, 0]);
    kit.ball('solid', tinted(DRESSED, 1.05), [x, y - 0.03, z], [0.1, 0.07, 0.1]);
  });
}
