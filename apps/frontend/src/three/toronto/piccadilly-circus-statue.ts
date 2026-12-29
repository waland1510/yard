import * as THREE from 'three';
import { type Point, type Shade, type StreetKit, tinted } from '../street-kit';
import { STANDING, standingBandit } from './bandit';

const SIDES = [-1, 1] as const;
const TAIL: readonly Point[] = [
  [0.14, 0.12, -0.16],
  [0.27, 0.1, -0.2],
  [0.39, 0.15, -0.21],
  [0.47, 0.25, -0.2],
  [0.5, 0.37, -0.19],
  [0.48, 0.49, -0.18],
  [0.43, 0.59, -0.17],
];

interface Coat {
  fur: Shade;
  dark: Shade;
  pale: Shade;
  dye?: THREE.Color;
}

interface Stance {
  size: number;
  coat: Coat;
  yaw?: number;
  look?: number;
  /** Where the paws are, as parts of the size: his right one first. */
  paws: readonly [Point, Point];
}

export const FURRY: Coat = { fur: 0x7c7a78, dark: 0x1d1b1d, pale: 0xe7e2da };
export const GILT: Coat = { fur: 0xe0a64a, dark: 0x33200c, pale: 0xffe6ae, dye: tinted(0xe9ae4c, 3.1) };

/** A raccoon on his hind legs, facing +z, `size` metres tall. */
export function uprightRaccoon(kit: StreetKit, at: Point, { size: s, coat, yaw = 0, look, paws }: Stance) {
  const [x, y, z] = at;
  const { fur, dark, pale, dye } = coat;
  if (kit.fine) {
    const by = s / STANDING;
    const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
    const [right, left] = paws.map((paw) => paw.map((part) => part * STANDING) as [number, number, number]);
    kit.within(place.scale(new THREE.Vector3(by, by, by)), () =>
      standingBandit(kit, { look, paws: [right, left], dye, eyes: 'solid', glint: 'solid' })
    );
    return;
  }
  const ball = (tone: Shade, [bx, by, bz]: Point, [w, h, d]: Point) => {
    kit.ball('solid', tone, [bx * s, by * s, bz * s], [w * s, h * s, d * s]);
  };
  kit.at(x, y, z, yaw, () => {
    ball(fur, [0, 0.36, 0], [0.21, 0.28, 0.17]);
    ball(pale, [0, 0.34, 0.05], [0.15, 0.21, 0.14]);
    ball(fur, [0, 0.76, 0.02], [0.2, 0.155, 0.16]);
    ball(pale, [0, 0.705, 0.16], [0.065, 0.05, 0.085]);
    ball(dark, [0, 0.725, 0.245], [0.028, 0.022, 0.022]);
    for (const side of SIDES) {
      ball(fur, [side * 0.11, 0.12, 0], [0.09, 0.13, 0.1]);
      ball(dark, [side * 0.12, 0.035, 0.07], [0.075, 0.04, 0.12]);
      ball(pale, [side * 0.13, 0.7, 0.075], [0.07, 0.06, 0.07]);
      ball(dark, [side * 0.095, 0.765, 0.125], [0.085, 0.05, 0.055]);
      ball(0xffffff, [side * 0.075, 0.772, 0.176], [0.02, 0.022, 0.012]);
      ball(pale, [side * 0.1, 0.835, 0.1], [0.075, 0.018, 0.045]);
      ball(dark, [side * 0.14, 0.92, 0], [0.055, 0.075, 0.03]);
      ball(pale, [side * 0.14, 0.91, 0.02], [0.03, 0.045, 0.018]);
      const [px, py, pz] = paws[side < 0 ? 0 : 1];
      kit.rod('solid', fur, [side * 0.16 * s, 0.53 * s, 0.03 * s], [px * s, py * s, pz * s], 0.05 * s);
      ball(dark, [px, py, pz], [0.05, 0.05, 0.05]);
    }
    TAIL.forEach((spot, i) => {
      const r = i === TAIL.length - 1 ? 0.06 : 0.08;
      ball(i % 2 ? dark : fur, spot, [r, r, r]);
    });
  });
}

/** Point down, crust up, in the plane of x and y. */
export function pizzaSlice(kit: StreetKit, [x, y, z]: Point, size: number) {
  kit.at(x, y, z, 0, () => {
    kit.slab('solid', 0xa8652a, [0, size, 0], [size * 0.92, size * 0.16, size * 0.16]);
    kit.outline('solid', 0xffcf4a, [
      [-size * 0.42, size],
      [0, 0],
      [size * 0.42, size],
    ]);
    for (const [px, py] of [
      [-0.16, 0.76],
      [0.17, 0.7],
      [0, 0.38],
    ])
      kit.ball('solid', 0xb3262a, [px * size, py * size, 0], [size * 0.09, size * 0.09, size * 0.03]);
  });
}
