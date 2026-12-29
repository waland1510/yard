import * as THREE from 'three';
import { bushInStreet } from './foliage';
import { KNOB } from './goods-shapes';
import type { Profile } from './lathe';
import { turned } from './street-furniture';
import { type Point, type StreetKit, tinted } from './street-kit';

export function produceCrate(kit: StreetKit, x: number, z: number, crop: number, y = 0) {
  const wood = 0x8f6c42;
  if (!kit.fine) {
    kit.box('solid', wood, [x, y, z], [0.62, 0.34, 0.4], crop);
    return;
  }
  for (const rail of [0.03, 0.14, 0.25]) {
    for (const dz of [-0.19, 0.19]) kit.box('trim', wood, [x, y + rail, z + dz], [0.62, 0.085, 0.018]);
    for (const dx of [-0.3, 0.3]) kit.box('trim', tinted(wood, 0.8), [x + dx, y + rail, z], [0.018, 0.085, 0.38]);
  }
  for (const dx of [-0.28, 0.28]) kit.box('trim', wood, [x + dx, y + 0.01, z + 0.17], [0.05, 0.35, 0.03]);
  kit.box('solid', tinted(crop, 0.4), [x, y + 0.04, z], [0.58, 0.2, 0.36]);
  for (let i = 0; i < 24; i++) {
    const [across, along] = [i % 6, Math.floor(i / 6)];
    const at: Point = [
      x - 0.245 + across * 0.098 + (along % 2) * 0.01,
      y + 0.265 + kit.extra() * 0.045,
      z - 0.138 + along * 0.092,
    ];
    kit.shape(KNOB, 'solid', tinted(crop, 0.7 + kit.extra() * 0.5), at, [0.054, 0.05, 0.052], [0, i, 0]);
  }
}

const ZINC = 0x7d8486;
const PAIL = new THREE.CylinderGeometry(1, 0.72, 1, 12, 1, true).translate(0, 0.5, 0);
const FOLIAGE = [0x4f6f3a, 0x64803f, 0x3f5c33];
const ROSE: Profile = [
  [0.3, -0.7],
  [0.86, -0.1],
  [1, 0.42],
  [0.66, 0.2],
  [0.56, 0.62],
  [0.001, 0.36],
];

export interface Bunch {
  colours: readonly number[];
  roses?: boolean;
}

export function flowerBucket(kit: StreetKit, [x, y, z]: Point, { colours, roses = false }: Bunch, size = 1) {
  const high = 0.27 * size;
  if (!kit.fine) {
    kit.box('solid', ZINC, [x, y, z], [0.3 * size, high, 0.3 * size]);
    kit.bud('solid', FOLIAGE[0], [x, y + high + 0.09 * size, z], 0.23 * size, 1);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      const at: Point = [
        x + Math.cos(a) * 0.15 * size,
        y + high + (0.18 + (i % 2) * 0.09) * size,
        z + Math.sin(a) * 0.12 * size,
      ];
      kit.bud('solid', colours[i % colours.length], at, 0.085 * size, i);
    }
    return;
  }
  kit.shape(PAIL, 'iron', ZINC, [x, y, z], [0.145 * size, high, 0.145 * size]);
  kit.shape(PAIL, 'iron', ZINC, [x, y + high - 0.025, z], [0.156 * size, 0.03, 0.156 * size]);
  bushInStreet(
    kit,
    kit.extra,
    { size: [0.22 * size, 0.2 * size, 0.2 * size], colours: FOLIAGE, cards: 18, leaf: 0.24 * size },
    [x, y + high + 0.13 * size, z]
  );
  if (!roses) {
    bushInStreet(
      kit,
      kit.extra,
      { size: [0.21 * size, 0.13 * size, 0.18 * size], colours, spray: 'blossom', cards: 26, leaf: 0.17 * size },
      [x, y + high + 0.28 * size, z]
    );
    return;
  }
  for (let i = 0; i < 15; i++) {
    const [a, r] = [i * 2.39996, Math.sqrt(i / 15) * 0.19 * size];
    const at: Point = [
      x + Math.cos(a) * r,
      y + high + (0.34 - r * 0.8 + kit.extra() * 0.05) * size,
      z + Math.sin(a) * r * 0.9,
    ];
    const tone = tinted(colours[i % colours.length], 0.75 + kit.extra() * 0.4);
    const lean: Point = [Math.sin(a) * r * 1.6, i, -Math.cos(a) * r * 1.6];
    kit.shape(turned('rose', ROSE, 7), 'solid', tone, at, [0.046 * size, 0.044 * size, 0.046 * size], lean);
  }
}
