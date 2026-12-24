import * as THREE from 'three';
import { HEART } from '../confections';
import { DISC } from '../front-shapes';
import { gunwale, type Hull, hull } from '../river-craft';
import type { StreetKit } from '../street-kit';
import { anyDoll, doll } from './tower-bridge-dolls';

const YACHT: Hull = { beam: 1.75, stern: -5.6, bow: 7, keel: -0.4, deck: 1.35, sheer: 0.8 };
const MAST = 15.2;

/** A sail with its luff on the mast: `foot` is how far it runs back, or forward when negative. */
function canvas(
  kit: StreetKit,
  foot: number,
  [low, high]: readonly [number, number],
  mast: number,
  tones: readonly number[]
) {
  const stripes = tones.length * 2;
  for (let i = 0; i < stripes; i++) {
    const strip = new THREE.PlaneGeometry(1, 1, kit.fine ? 8 : 4, 1);
    const { position, uv } = strip.attributes;
    for (let k = 0; k < position.count; k++) {
      const [u, v] = [uv.getX(k), (i + uv.getY(k)) / stripes];
      const run = foot * u * (1 - v ** 1.25);
      position.setXYZ(
        k,
        Math.sin(u * Math.PI * 0.8) * Math.abs(foot) * 0.13 * (1 - v * 0.7),
        low + (high - low) * v,
        mast - run
      );
    }
    strip.computeVertexNormals();
    kit.shape(strip, 'solid', tones[i % tones.length], [0, 0, 0], [1, 1, 1]);
    strip.dispose();
  }
}

/** It lies along z with its bow at +z and its waterline at y = 0. */
export function pinkYacht(kit: StreetKit) {
  hull(
    kit,
    YACHT,
    [
      { to: 0.34, paint: 0xe8488f },
      { to: 0.42, paint: 0xffd9e8 },
      { to: 0.88, paint: 0xffffff },
      { to: 1, paint: 0xff7cb6 },
    ],
    0xe9b98a
  );
  kit.slab('solid', 0xffffff, [0, 1.75, -0.2], [1.9, 0.8, 4.2]);
  kit.slab('solid', 0xff9cc8, [0, 2.2, -0.2], [2.05, 0.12, 4.4]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      kit.shape(
        DISC,
        'solid',
        0x7ad4dc,
        [side * 0.97, 1.78, -1.6 + i * 0.95],
        [0.2, 0.2, 1],
        [0, (side * Math.PI) / 2, 0]
      );
    const rail = gunwale(YACHT, side);
    rail.forEach(([x, y, z], i) => {
      kit.rod('solid', 0xf6c667, [x, y, z], [x, y + 0.5, z], 0.025);
      const next = rail[i + 1];
      if (next) kit.rod('solid', 0xf6c667, [x, y + 0.5, z], [next[0], next[1] + 0.5, next[2]], 0.025);
    });
  }
  kit.rod('solid', 0xfff3e6, [0, 1.2, 1.4], [0, MAST, 1.4], 0.11);
  kit.rod('solid', 0xfff3e6, [0, 3, 1.4], [0, 3, -4.9], 0.09);
  canvas(kit, 6, [3.1, MAST - 0.3], 1.3, [0xff77b4, 0xffa9cf]);
  canvas(kit, -5, [2.7, MAST - 2], 1.7, [0xffd1e4, 0xfff4f8]);
  for (const side of [-1, 1])
    kit.shape(HEART, 'solid', 0xffffff, [side * 0.1 + 0.62, 4.7, -0.7], [2.1, 2.1, 0.3], [0, (side * Math.PI) / 2, 0]);
  for (let i = 0; i < 4; i++)
    kit.slab('solid', 0xf0388c, [Math.sin(i) * 0.12, MAST + 0.2, 1.1 - i * 0.55], [0.05, 0.6 - i * 0.13, 0.6]);
  doll(kit, [0, 1.35, -4.2], { ...anyDoll(0), arms: [1.2, 1.2] });
  doll(kit, [0.5, 1.6, 3.7], { ...anyDoll(3), arms: [0.4, 2.8], turn: 0.4 });
  doll(kit, [-0.5, 1.55, 3.1], { ...anyDoll(2), arms: [2.6, 0.5], turn: -0.5 });
}
