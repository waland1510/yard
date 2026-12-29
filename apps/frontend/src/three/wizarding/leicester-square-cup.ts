import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { limb } from '../stagecraft/bank-limb';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { type Inlay, inlaid, ringed } from '../wizard-lathe';

const [GOLD, BRIGHT, DARK, WINE] = [0xd9a035, 0xf6d57c, 0x7a5320, 0x4a1c2c];
const [MARBLE, VEIN, EBONY] = [0xe9dfcc, 0xd2c4ac, 0x3a2a30];

const CUP: readonly Inlay[] = [
  [0, 0, DARK],
  [0.25, 0, DARK],
  [0.26, 0.02, BRIGHT],
  [0.24, 0.05, GOLD],
  [0.2, 0.06, DARK],
  [0.19, 0.08, BRIGHT],
  [0.08, 0.15, GOLD],
  [0.052, 0.2, DARK],
  [0.05, 0.26, GOLD],
  [0.095, 0.29, BRIGHT],
  [0.095, 0.32, GOLD],
  [0.05, 0.35, DARK],
  [0.06, 0.38, GOLD],
  [0.2, 0.45, GOLD],
  [0.29, 0.56, BRIGHT],
  [0.325, 0.68, GOLD],
  [0.335, 0.69, BRIGHT],
  [0.335, 0.72, DARK],
  [0.322, 0.73, WINE],
  [0.33, 0.84, WINE],
  [0.342, 0.85, DARK],
  [0.342, 0.875, BRIGHT],
  [0.332, 0.89, GOLD],
  [0.35, 1, GOLD],
  [0.372, 1.02, BRIGHT],
  [0.365, 1.035, BRIGHT],
  [0.34, 1.02, GOLD],
  [0.31, 0.86, DARK],
  [0.27, 0.6, DARK],
  [0, 0.5, DARK],
];

function gadrooned(shape: THREE.BufferGeometry, ribs: number) {
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (y < 0.44 || y > 0.69 || Math.hypot(x, z) < 0.1) continue;
    const swell = 1 + 0.045 * Math.cos(Math.atan2(x, z) * ribs) * Math.sin(((y - 0.38) / 0.31) * Math.PI);
    position.setXYZ(i, x * swell, y, z * swell);
  }
  shape.computeVertexNormals();
  return shape;
}

export function trophy(kit: StreetKit, [x, y, z]: Point, teams: readonly [number, number]) {
  const near = kit.fine;
  kit.at(x, y, z, 0, () => {
    kit.shape(bevelled(0.76, 0.12, 0.76, 0.02), 'trim', EBONY, [0, 0.06, 0], WHOLE);
    kit.shape(bevelled(0.62, 0.07, 0.62, 0.02), 'trim', VEIN, [0, 0.155, 0], WHOLE);
    kit.shape(bevelled(0.5, 0.62, 0.5, 0.012), 'trim', MARBLE, [0, 0.5, 0], WHOLE);
    kit.shape(bevelled(0.6, 0.06, 0.6, 0.02), 'trim', VEIN, [0, 0.84, 0], WHOLE);
    kit.shape(bevelled(0.7, 0.08, 0.7, 0.016), 'trim', EBONY, [0, 0.91, 0], WHOLE);
    if (near)
      for (let i = 0; i < 4; i++)
        kit.at(0, 0, 0, (i * Math.PI) / 2, () => {
          kit.shape(bevelled(0.36, 0.46, 0.016, 0.006), 'trim', VEIN, [0, 0.5, 0.252], WHOLE);
          kit.shape(bevelled(0.24, 0.13, 0.014, 0.005), 'trim', GOLD, [0, 0.55, 0.264], WHOLE);
          for (const up of [0.525, 0.55, 0.575])
            kit.slab('trim', DARK, [0, up, 0.272], [up === 0.55 ? 0.18 : 0.13, 0.008, 0.002]);
        });
    const cup = gadrooned(inlaid(CUP, near ? 48 : 12), near ? 12 : 4);
    kit.shape(cup, 'trim', 0xffffff, [0, 0.95, 0], WHOLE);
    cup.dispose();
    for (const [i, side] of [-1, 1].entries()) {
      const handle = limb(
        [
          [side * 0.24, 1.47, 0, 0.018],
          [side * 0.33, 1.44, 0, 0.024],
          [side * 0.47, 1.56, 0, 0.026],
          [side * 0.54, 1.76, 0, 0.026],
          [side * 0.47, 1.9, 0, 0.024],
          [side * 0.38, 1.86, 0, 0.02],
          [side * 0.4, 1.79, 0, 0.026],
        ],
        { sides: near ? 9 : 5, steps: near ? 26 : 9 }
      );
      kit.shape(handle, 'trim', GOLD, [0, 0, 0], WHOLE);
      handle.dispose();
      if (near) kit.ball('trim', BRIGHT, [side * 0.545, 1.78, 0], [0.036, 0.05, 0.036]);
      for (const [long, out] of near
        ? [
            [0.46, 0.13],
            [0.36, 0.23],
          ]
        : [[0.42, 0.16]]) {
        const ribbon = ringed(
          Array.from({ length: 7 }, (_, k) => {
            const down = k / 6;
            return [
              side * (0.03 + down * out),
              1.26 - down * long,
              0.08 + Math.sin(down * Math.PI) * 0.03 + down * 0.24 + Math.sin(down * 9) * 0.018,
              0.036,
            ] as const;
          }),
          [teams[i]],
          { rings: near ? 14 : 5, sides: 4, flat: 0.12 }
        );
        kit.shape(ribbon, 'trim', 0xffffff, [0, 0, 0], WHOLE);
        ribbon.dispose();
      }
    }
    kit.ball('trim', teams[0], [-0.035, 1.27, 0.075], [0.05, 0.032, 0.03]);
    kit.ball('trim', teams[1], [0.035, 1.27, 0.075], [0.05, 0.032, 0.03]);
  });
}

export const flagOnPole = (near: boolean) => (kit: StreetKit) => {
  const [columns, rows] = near ? [12, 4] : [6, 2];
  const [spots, tones, faces]: number[][] = [[], [], []];
  for (const side of [1, -1]) {
    const first = spots.length / 3;
    for (let c = 0; c <= columns; c++)
      for (let r = 0; r <= rows; r++) {
        const [along, up] = [c / columns, r / rows];
        const notch = 1 - 0.2 * along ** 6 * (1 - Math.abs(up - 0.5) * 2);
        const wave = Math.sin(along * 7.4 + up * 0.8);
        spots.push(
          0.02 + along * 1.36 * notch,
          2.5 + up * 0.94 - along * 0.09 + wave * 0.02,
          wave * 0.11 * Math.min(1, along * 2) + side * 0.004
        );
        const pale = up === 0.5 ? 1.75 : up === 0.25 || up === 0.75 ? 1.12 : 0.8;
        const tone = pale * (0.9 + 0.16 * Math.cos(along * 7.4 + up * 0.8) * side);
        tones.push(tone, tone, tone);
        if (c === columns || r === rows) continue;
        const i = first + c * (rows + 1) + r;
        const [j, k, l] = [i + 1, i + rows + 1, i + rows + 2];
        if (side > 0) faces.push(i, k, j, j, k, l);
        else faces.push(i, j, k, j, l, k);
      }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  cloth.setIndex(faces);
  cloth.computeVertexNormals();
  kit.shape(cloth, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  cloth.dispose();
  if (!near) {
    kit.rod('solid', 0xc8b8a8, [0, 0.9, 0], [0, 3.52, 0], 0.024);
    kit.bud('solid', 0xffffff, [0, 3.55, 0], 0.05, 0);
    return;
  }
  kit.post('solid', 0xc8b8a8, [0, 0.9, 0], 0.022, 2.62);
  kit.ball('solid', 0xffffff, [0, 3.56, 0], [0.045, 0.06, 0.045]);
  for (const y of [2.52, 3.42]) kit.slab('solid', 0xc8b8a8, [0.02, y, 0], [0.07, 0.03, 0.05]);
};
