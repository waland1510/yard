import * as THREE from 'three';
import { DISC, DRUM } from './front-shapes';
import { pickFrom } from './rng';
import { along, BRASS, CLOTH, DARK, disc, HOOP, PALE, type Stand, shelf, steppedStand } from './shop-stand';
import { BULB, DOME } from './street-kit';

const ICING = [0xe3b3bc, 0xefe0c4, 0x8c5438, 0xc5cfa4, 0xf3ebdc];

export function cakes(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, PALE);
  for (const [x, i] of along(stand, 0.44)) {
    const [icing, tall] = [ICING[(i * 2 + 1) % ICING.length], 0.09 + rng() * 0.06];
    const stem = 0.34 + 0.12 + (i % 3) * 0.1;
    kit.rod('ware', PALE, [x, 0.34, depth * 0.3], [x, stem, depth * 0.3], 0.018);
    disc(kit, PALE, [x, stem, depth * 0.3], 0.16, 0.012);
    disc(kit, icing, [x, stem + 0.012, depth * 0.3], 0.125, tall);
    for (let k = 0; k < 5; k++) {
      const turn = k * 1.257 + i;
      kit.shape(
        BULB,
        'ware',
        k % 2 ? 0xa3242c : 0xf3ebdc,
        [x + Math.cos(turn) * 0.085, stem + tall + 0.025, depth * 0.3 + Math.sin(turn) * 0.085],
        [0.022, 0.022, 0.022]
      );
    }
  }
  for (const [x, i] of along(stand, 0.36)) {
    kit.slab('ware', 0x9c8a6c, [x, 0.015, depth * 0.78], [0.3, 0.02, 0.24]);
    for (let k = 0; k < 6; k++)
      kit.shape(
        BULB,
        'ware',
        i % 3 === 1 ? pickFrom(rng, ICING) : [0xb0743c, 0xc48a4e][k % 2],
        [x + ((k % 3) - 1) * 0.09, 0.05, depth * 0.78 + (k > 2 ? 0.055 : -0.055)],
        [0.05, 0.045, 0.05],
        [0, k, 0]
      );
  }
}

export function cheese(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0xcfc9bc);
  const rinds = [0xc99a3a, 0xd8c48a, 0xa8602e, 0xe6dcbd, 0x7d6a4c];
  for (const row of [0, 1]) {
    for (const [x, i] of along(stand, 0.44)) {
      const [y, z] = [row ? 0.34 : 0, row ? depth * 0.3 : depth * 0.74];
      const [rind, size] = [rinds[(i * 2 + row) % rinds.length], 0.12 + rng() * 0.07];
      if ((i + row) % 3 === 2) {
        for (const side of [-1, 1])
          kit.slab('ware', rind, [x + side * 0.07, y + 0.05, z], [0.05, 0.1, 0.22], [0, side * 0.3, 0]);
        continue;
      }
      disc(kit, rind, [x, y, z], size, 0.09 + rng() * 0.05);
      if (i % 2) disc(kit, 0xe3d3a0, [x + 0.02, y + 0.15, z], size * 0.72, 0.08);
    }
  }
  for (const [x, i] of along(stand, 0.7, 0.4)) {
    if (i % 2) continue;
    kit.rod('ware', 0xbfae8c, [x, stand.height, 0.2], [x, 1.72, 0.2], 0.006);
    kit.ball('ware', 0xd6bd7c, [x, 1.6, 0.2], [0.09, 0.13, 0.09]);
  }
}

export function tea(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const y of [0.72, 1.12, 1.52, 1.92]) {
    if (y + 0.3 > height) break;
    shelf(stand, y, 0.13);
    for (const [x, i] of along(stand, 0.23, 0.08)) {
      const [colour, tall] = [pickFrom(rng, CLOTH), 0.19 + (i % 3) * 0.035];
      kit.box('ware', colour, [x, y, 0.14], [0.15, tall, 0.13]);
      kit.box('ware', BRASS, [x, y + tall, 0.14], [0.12, 0.025, 0.1]);
      kit.sheet('ware', PALE, [x - 0.045, y + tall * 0.28, 0.207], [0.09, 0, 0], [0, tall * 0.4, 0]);
    }
  }
  for (const [x, i] of along(stand, 0.5)) {
    const [colour, z] = [pickFrom(rng, [0x3b5d6b, 0xd8cdb6, 0x7d2f34, 0x4c6b4a]), depth * 0.6];
    if (i % 2) {
      kit.ball('ware', colour, [x, 0.1, z], [0.11, 0.09, 0.11]);
      disc(kit, colour, [x, 0.17, z], 0.05, 0.02);
      kit.rod('ware', colour, [x + 0.09, 0.09, z], [x + 0.19, 0.17, z], 0.016);
      kit.shape(HOOP, 'ware', colour, [x - 0.13, 0.11, z], [0.045, 0.055, 0.06]);
    } else {
      kit.box('ware', 0x8a6844, [x, 0, z], [0.3, 0.2, 0.24]);
      kit.sheet('ware', PALE, [x - 0.09, 0.05, z + 0.122], [0.18, 0, 0], [0, 0.1, 0]);
    }
  }
}

function bottles(stand: Stand, y: number, z: number, every: number) {
  const { kit, rng } = stand;
  for (const [x] of along(stand, every, 0.1)) {
    const [glass, tall] = [pickFrom(rng, [0x2a3a26, 0x5c3216, 0x7c5a1e, 0x31403f, 0x5e1f22]), 0.2 + rng() * 0.08];
    kit.rod('ware', glass, [x, y, z], [x, y + tall * 0.68, z], 0.037);
    kit.shape(BULB, 'ware', glass, [x, y + tall * 0.68, z], [0.037, tall * 0.12, 0.037]);
    kit.rod('ware', glass, [x, y + tall * 0.7, z], [x, y + tall, z], 0.012);
    kit.sheet('ware', PALE, [x - 0.024, y + tall * 0.2, z + 0.037], [0.048, 0, 0], [0, tall * 0.28, 0]);
  }
}

export function pub(stand: Stand): void {
  const { kit, depth, height } = stand;
  shelf(stand, 0.02, depth * 0.5, depth, 0x3f2616);
  bottles(stand, 0.02, depth * 0.72, 0.26);
  for (const y of [1.72, 2.02]) {
    if (y + 0.3 > height) break;
    shelf(stand, y, 0.16, 0.14, 0x3f2616);
    bottles(stand, y, 0.16, 0.12);
  }
  for (const [x, i] of along(stand, 1.5, 0.5)) {
    if (i % 2) continue;
    kit.shape(DRUM, 'ware', 0x6b4a30, [x, 0.02, depth * 0.35], [0.15, 0.24, 0.15]);
    for (let k = 0; k < 7; k++) {
      const turn = k * 2.4;
      kit.rod(
        'ware',
        0x3d5a34,
        [x, 0.24, depth * 0.35],
        [x + Math.cos(turn) * 0.24, 0.5 + (k % 3) * 0.12, depth * 0.35 + Math.sin(turn) * 0.16],
        0.03
      );
    }
  }
}

export function cafe(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const [x, i] of along(stand, 1.35, 0.35)) {
    const z = depth * 0.45;
    disc(kit, 0x6e4a30, [x, 0.17, z], 0.3, 0.03);
    kit.rod('ware', DARK, [x, 0, z], [x, 0.17, z], 0.03);
    for (const side of [-1, 1]) {
      const at = x + side * 0.48;
      kit.slab('ware', 0x3f2c22, [at + side * 0.13, 0.22, z], [0.03, 0.44, 0.32], [0, 0, -side * 0.08]);
      disc(kit, 0xf0ece1, [x + side * 0.13, 0.2, z + 0.05], 0.06, 0.008);
      disc(kit, 0xf0ece1, [x + side * 0.13, 0.208, z + 0.05], 0.034, 0.05);
    }
    kit.shape(DRUM, 'ware', i % 2 ? 0xa33b31 : 0xc09a34, [x, 0.2, z - 0.1], [0.028, 0.13, 0.028]);
    if (rng() < 0.7)
      for (let k = 0; k < 3; k++)
        kit.shape(BULB, 'ware', 0xb57b42, [x - 0.08 + k * 0.07, 0.225, z + 0.17], [0.052, 0.036, 0.04]);
    const drop = Math.min(height - 0.02, 2.1);
    kit.rod('ware', DARK, [x, drop, z], [x, 1.52, z], 0.006);
    kit.shape(DOME, 'ware', 0x3b4a44, [x, 1.36, z], [0.17, 0.17, 0.17]);
    kit.shape(DISC, 'glow', new THREE.Color(1.5, 1.1, 0.66), [x, 1.365, z], [0.14, 0.14, 1], [Math.PI / 2, 0, 0]);
  }
}
