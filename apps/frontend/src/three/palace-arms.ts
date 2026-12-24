import * as THREE from 'three';
import { DRESSED, LEAF, PORTLAND, VOLUTE } from './giant-order';
import { type StreetKit, tinted } from './street-kit';

const LUMP = new THREE.SphereGeometry(1, 12, 8);

function supporter(kit: StreetKit, way: number, x: number, y: number, z: number) {
  const tone = tinted(DRESSED, 1.04);
  const lump = (dx: number, dy: number, w: number, h: number, lean: number, d = 0.16) =>
    kit.shape(LUMP, 'solid', tone, [x + way * dx, y + dy, z], [w, h, d], [0, 0, -way * lean]);
  lump(0.1, 0.72, 0.3, 0.62, -0.5);
  lump(-0.14, 1.12, 0.29, 0.38, -0.35, 0.2);
  lump(-0.24, 1.52, 0.2, 0.2, 0, 0.22);
  lump(-0.4, 1.46, 0.11, 0.08, 0.2, 0.2);
  for (const [dx, dy, long, lean] of [
    [0.36, 0.36, 0.42, 0.35],
    [0.58, 0.14, 0.3, 1.4],
    [-0.42, 1.2, 0.34, -1.35],
    [-0.4, 0.86, 0.32, -1.1],
  ])
    lump(dx, dy, 0.085, long, lean);
  for (let i = 0; i < 7; i++) {
    const turn = i * 0.42;
    lump(0.66 + Math.sin(turn) * 0.24, 0.42 + i * 0.13, 0.05, 0.13, Math.cos(turn) * 0.8);
  }
}

export function royalArms(kit: StreetKit, y: number, z: number) {
  const tone = tinted(DRESSED, 1.06);
  const low = tinted(PORTLAND, 0.74);
  kit.shape(LUMP, 'solid', tone, [0, y + 0.95, z], [0.66, 0.84, 0.16]);
  kit.shape(LUMP, 'solid', low, [0, y + 0.95, z + 0.04], [0.55, 0.72, 0.15]);
  for (const [w, h] of [
    [0.09, 1.36],
    [1.02, 0.09],
  ])
    kit.slab('solid', tone, [0, y + 0.95, z + 0.17], [w, h, 0.06]);
  for (const [sx, sy] of [
    [-1, 1],
    [1, -1],
  ])
    kit.shape(LUMP, 'solid', tone, [sx * 0.22, y + 0.95 + sy * 0.3, z + 0.15], [0.13, 0.18, 0.08]);
  kit.slab('solid', tone, [0, y + 1.9, z], [0.92, 0.13, 0.3]);
  for (let i = -2; i <= 2; i++) kit.shape(LUMP, 'solid', tone, [i * 0.21, y + 2.06, z], [0.075, 0.14, 0.12]);
  kit.shape(LUMP, 'solid', tone, [0, y + 2.16, z], [0.3, 0.26, 0.16]);
  kit.shape(LUMP, 'solid', tone, [0, y + 2.46, z], [0.08, 0.12, 0.1]);
  kit.slab('solid', tone, [0, y + 0.08, z], [3.2, 0.16, 0.24]);
  for (const side of [-1, 1]) {
    supporter(kit, side, side * 1.32, y + 0.1, z);
    for (let i = 0; i < 9; i++) {
      const far = i / 8;
      const [x, size] = [side * (2.5 + i * 0.52), 0.34 * (1 - far * 0.62)];
      kit.shape(VOLUTE, 'solid', tone, [x, y + 0.34 * (1 - far * 0.55), z], [size, size, size * 0.6], [0, 0, i * 1.9]);
      kit.shape(
        LEAF,
        'solid',
        tone,
        [x + side * 0.22, y + size * 1.7, z],
        [size * 0.3, size * 0.7, 0.1],
        [0, 0, -side * (0.7 + (i % 2) * 0.7)]
      );
    }
  }
}
