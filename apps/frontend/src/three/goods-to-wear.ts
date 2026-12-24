import * as THREE from 'three';
import { DRUM } from './front-shapes';
import { pickFrom } from './rng';
import { along, BRASS, DARK, disc, HOOP, type Stand, shelf, steppedStand } from './shop-stand';
import { BULB, DOME, type Point, type Shade, type StreetKit } from './street-kit';

const RIM = new THREE.RingGeometry(0.84, 1.08, 10, 1);
const LEATHER = [0x1d191a, 0x5a3220, 0x74252b, 0x2c3a50, 0x8a5a34];

export function hats(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x6b5a48);
  for (const row of [0, 1]) {
    for (const [x, i] of along(stand, 0.7)) {
      const [colour, bowler] = [pickFrom(rng, [0x211c20, 0x4b382c, 0x63303a, 0x2f3c4c, 0x8b8272]), (i + row) % 2];
      const foot = row ? 0.34 : 0;
      const [z, stem] = [row ? depth * 0.3 : depth * 0.75, 0.2 + ((i * 7) % 3) * 0.12 + row * 0.12];
      const at = x + row * 0.3 * (x > 0 ? -1 : 1);
      disc(kit, BRASS, [at, foot, z], 0.07, 0.015);
      kit.rod('ware', BRASS, [at, foot, z], [at, foot + stem, z], 0.011);
      const y = foot + stem;
      disc(kit, colour, [at, y, z], bowler ? 0.15 : 0.18, 0.012);
      if (bowler) kit.shape(DOME, 'ware', colour, [at, y + 0.01, z], [0.105, 0.13, 0.115]);
      else {
        kit.shape(DRUM, 'ware', colour, [at, y + 0.01, z], [0.1, 0.13, 0.11]);
        kit.shape(DOME, 'ware', colour, [at, y + 0.13, z], [0.1, 0.03, 0.11]);
      }
      kit.shape(DRUM, 'ware', 0x8a6f4a, [at, y + 0.012, z], [0.107, 0.028, 0.117]);
    }
  }
}

function shoe(kit: StreetKit, colour: Shade, [x, y, z]: Point, way: number) {
  kit.at(x, y, z, way, () => {
    kit.slab('ware', 0x1a1412, [0, 0.012, 0.02], [0.088, 0.02, 0.27]);
    kit.shape(BULB, 'ware', colour, [0, 0.04, 0.09], [0.058, 0.055, 0.12]);
    kit.slab('ware', colour, [0, 0.07, -0.03], [0.074, 0.09, 0.16], [0.18, 0, 0]);
    kit.box('ware', 0x1a1412, [0, 0, -0.09], [0.07, 0.03, 0.06]);
  });
}

export function shoes(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x7a6248);
  for (const [y, z] of [
    [0, depth * 0.75],
    [0.34, depth * 0.3],
    [0.95, 0.12],
    [1.35, 0.12],
  ]) {
    if (y > 0.5) shelf(stand, y, 0.12);
    for (const [x] of along(stand, 0.42)) {
      const [colour, way] = [pickFrom(rng, LEATHER), 0.5 + rng() * 0.5];
      for (const side of [-1, 1]) shoe(kit, colour, [x + side * 0.055, y, z], way);
    }
  }
}

export function spectacles(stand: Stand): void {
  const { kit, rng, depth } = stand;
  const pair = (x: number, y: number, z: number, size: number, rim: Shade) => {
    for (const side of [-1, 1]) {
      const shape = size > 0.1 ? HOOP : RIM;
      kit.shape(shape, 'ware', rim, [x + side * size * 1.15, y, z], [size, size * 0.86, size]);
      kit.rod(
        'ware',
        rim,
        [x + side * size * 2.1, y + size * 0.3, z],
        [x + side * size * 1.9, y + size * 0.3, z - size * 3.4],
        size * 0.07
      );
    }
    kit.rod('ware', rim, [x - size * 0.2, y + size * 0.12, z], [x + size * 0.2, y + size * 0.12, z], size * 0.1);
  };
  steppedStand(stand, 0x8a8f90);
  for (const [y, z] of [
    [0.05, depth * 0.8],
    [0.4, depth * 0.42],
    [0.98, 0.16],
    [1.32, 0.16],
  ]) {
    if (y > 0.6) shelf(stand, y - 0.05, 0.12, 0.2, 0xb8bcbc);
    for (const [x] of along(stand, 0.4))
      pair(x, y + 0.03, z, 0.038, pickFrom(rng, [DARK, 0x6d3322, BRASS, 0x35506a, 0xb0a894]));
  }
  pair(0.1, 1.85, 0.3, 0.24, 0xb08a3e);
  const [x, wide] = [-stand.width / 2 + 0.55, 0.62];
  kit.slab('ware', 0xf4f1e6, [x, 1.75, 0.06], [wide, 0.85, 0.02]);
  for (let i = 0; i < 6; i++)
    for (let k = 0; k <= i; k++)
      kit.slab(
        'ware',
        DARK,
        [x + (k - i / 2) * (0.28 - i * 0.032), 2.06 - i * 0.125, 0.075],
        [0.15 - i * 0.021, 0.11 - i * 0.014, 0.004]
      );
}
