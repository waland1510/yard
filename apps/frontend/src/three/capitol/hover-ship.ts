import type * as THREE from 'three';
import { mix, Sculpt } from '../figure-sculpt';
import { DISC, RING } from '../front-shapes';
import type { Profile } from '../lathe';
import { turned } from '../street-furniture';
import { type Layer, lit, type Point, type StreetKit, tinted } from '../street-kit';

const WHOLE: Point = [1, 1, 1];
const GILT = 0xe7c15a;
const DARK = 0x33383f;

const HULL_RINGS = [
  [3.4, 0.05, 0.03],
  [3.25, 0.36, 0.17],
  [2.8, 0.78, 0.33],
  [2.1, 1.11, 0.47],
  [1.2, 1.36, 0.57],
  [0.3, 1.49, 0.62],
  [-0.7, 1.48, 0.62],
  [-1.6, 1.3, 0.56],
  [-2.4, 1.02, 0.46],
  [-3.0, 0.7, 0.34],
  [-3.36, 0.5, 0.25],
  [-3.4, 0.4, 0.18],
  [-3.1, 0.36, 0.15],
] as const;

const WINGS = [
  { x: 1.1, from: 0.75, to: -1.75, thick: 0.13 },
  { x: 2.5, from: 0.42, to: -1.62, thick: 0.1 },
  { x: 3.35, from: 0.08, to: -1.52, thick: 0.065 },
  { x: 3.85, from: -0.24, to: -1.42, thick: 0.03 },
] as const;

const DUCT: Profile = [
  [0.5, -0.16],
  [0.56, -0.23],
  [0.64, -0.2],
  [0.68, -0.02],
  [0.62, 0.17],
  [0.52, 0.2],
  [0.48, 0.13],
];

function drawnHull(columns: number) {
  const sculpt = new Sculpt().sheet(HULL_RINGS.length, columns, (r, c) => {
    const [z, wide, high] = HULL_RINGS[r];
    const turn = (c / columns) * Math.PI * 2;
    const [s, up] = [Math.sin(turn), Math.cos(turn)];
    const plate = ((r >> 1) + (c >> 1)) % 2 ? 0.95 : 1.05;
    const sunk = r > HULL_RINGS.length - 3;
    return {
      x: wide * Math.sign(s) * Math.abs(s) ** 0.82,
      y: high * Math.sign(up) * Math.abs(up) ** 0.9 * (up < 0 ? 0.84 : 1),
      z,
      tone: sunk ? 0.16 : plate * mix(0.6, 1.04, (up + 1) / 2),
    };
  });
  for (const side of [-1, 1])
    sculpt.sheet(WINGS.length, 6, (r, c) => {
      const { x, from, to, thick } = WINGS[r];
      const [along, up] = [
        [0, 0],
        [0.22, 1],
        [0.62, 0.8],
        [1, 0],
        [0.62, -0.7],
        [0.22, -0.9],
      ][c];
      return {
        x: side * x,
        y: 0.02 + r * 0.03 + up * thick,
        z: mix(from, to, along),
        tone: up < 0 ? 0.62 : 0.9 + (r % 2) * 0.08,
      };
    });
  return sculpt.finish();
}

const hulls = new Map<number, THREE.BufferGeometry>();

function hull(columns: number) {
  const known = hulls.get(columns) ?? drawnHull(columns);
  hulls.set(columns, known);
  return known;
}

export function hoverShip(kit: StreetKit, colour: number, { light = 'solid' }: { light?: Layer } = {}) {
  kit.shape(hull(kit.fine ? 18 : 12), 'solid', colour, [0, 0, 0], WHOLE);
  kit.ball('solid', 0x141b26, [0, 0.27, 1.95], [0.74, 0.34, 1.02]);
  kit.slab('solid', DARK, [0, -0.505, 0.2], [0.98, 0.03, 1.5]);
  kit.shape(RING, 'solid', GILT, [0, -0.53, 0.2], [0.3, 0.3, 0.4], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    kit.slab(light, lit(0xffe2b0, 1.8), [side * 0.53, -0.5, 0.2], [0.035, 0.035, 1.5]);
    kit.slab('solid', tinted(colour, 0.86), [side * 3.93, 0.32, -0.92], [0.06, 0.72, 1.05], [0.12, 0, side * -0.34]);
    kit.at(side * 2.42, -0.03, -0.62, 0, () => {
      kit.shape(turned('lift duct', DUCT, kit.fine ? 14 : 8), 'solid', 0x565e68, [0, 0, 0], WHOLE);
      kit.shape(DISC, light, lit(0x9fd8ff, 2.4), [0, -0.12, 0], [0.5, 0.5, 1], [Math.PI / 2, 0, 0]);
      kit.shape(DISC, 'solid', DARK, [0, 0.13, 0], [0.5, 0.5, 1], [-Math.PI / 2, 0, 0]);
      for (const turn of [0, Math.PI / 3, (Math.PI * 2) / 3])
        kit.slab('solid', 0x565e68, [0, -0.16, 0], [1.02, 0.05, 0.05], [0, turn, 0]);
    });
    kit.ball(light, lit(side < 0 ? 0xff4a3a : 0x6aff8a, 2.2), [side * 3.86, 0.03, -0.26], [0.07, 0.07, 0.07]);
    kit.ball(light, lit(0xfff2d0, 2.2), [side * 0.36, -0.42, 1.7], [0.1, 0.06, 0.1]);
  }
  kit.slab('solid', tinted(colour, 0.86), [0, 0.74, -2.55], [0.09, 0.92, 0.95], [-0.42, 0, 0]);
  kit.slab('solid', GILT, [0, 1.14, -2.76], [0.1, 0.09, 0.86], [-0.42, 0, 0]);
  kit.shape(DISC, light, lit(0x9fd8ff, 1.8), [0, 0, -3.12], [0.34, 0.14, 1], [0, Math.PI, 0]);
}
