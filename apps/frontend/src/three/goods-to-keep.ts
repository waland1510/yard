import { CONE, DISC, DRUM } from './front-shapes';
import { pickFrom } from './rng';
import { along, BRASS, CLOTH, DARK, disc, HOOP, PALE, type Stand, shelf, steppedStand, WOOD } from './shop-stand';
import { BULB, DOME, type Point, type Shade, type StreetKit } from './street-kit';

const PETALS = [0xc9526a, 0xd9ab48, 0xe9e2ee, 0x8f68b4, 0xd67a45, 0xb23a4c];

function spines(stand: Stand, y: number, z: number, tall: number) {
  const { kit, rng, width } = stand;
  let x = -width / 2 + 0.06;
  while (x < width / 2 - 0.1) {
    if (rng() < 0.06) {
      x += 0.12 + rng() * 0.12;
      continue;
    }
    const [thick, high, colour] = [0.026 + rng() * 0.034, tall * (0.68 + rng() * 0.3), pickFrom(rng, CLOTH)];
    kit.sheet('ware', colour, [x, y, z + rng() * 0.02], [thick - 0.003, 0, 0], [0, high, 0]);
    kit.sheet('ware', PALE, [x, y + high, z], [thick - 0.003, 0, 0], [0, 0, -0.14]);
    x += thick;
  }
}

export function books(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const y of [0.78, 1.14, 1.5, 1.86]) {
    if (y + 0.3 > height) break;
    shelf(stand, y, 0.12);
    spines(stand, y, 0.18, 0.3);
  }
  for (const [x, i] of along(stand, 0.42)) {
    const [w, h] = [0.17 + rng() * 0.05, 0.25 + rng() * 0.06];
    if (i % 4 === 3) {
      for (let k = 0; k < 5; k++)
        kit.slab(
          'ware',
          pickFrom(rng, CLOTH),
          [x, 0.02 + k * 0.042, depth * 0.55],
          [0.26, 0.038, 0.19],
          [0, rng() - 0.5, 0]
        );
      continue;
    }
    const [cover, ink] = [pickFrom(rng, CLOTH), pickFrom(rng, [PALE, 0xd9b45c])];
    const lift = i % 2 ? 0.16 : 0;
    if (lift) kit.box('ware', WOOD, [x, 0, depth * 0.4], [0.24, lift, 0.2]);
    kit.at(x, lift + h / 2 + 0.01, depth * (i % 2 ? 0.42 : 0.72), (rng() - 0.5) * 0.5, () => {
      kit.slab('ware', cover, [0, 0, 0], [w, h, 0.03], [-0.22, 0, 0]);
      kit.slab('ware', ink, [0, h * 0.16, 0.012], [w * 0.66, h * 0.2, 0.026], [-0.22, 0, 0]);
    });
  }
}

export function flowers(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x59684e);
  for (const row of [0, 1]) {
    for (const [x, i] of along(stand, 0.36, 0.14)) {
      const [y, z] = [row ? 0.34 : 0, row ? depth * 0.28 : depth * 0.72];
      const [petal, tall] = [PETALS[(i * 2 + row) % PETALS.length], 0.26 + rng() * 0.1];
      kit.shape(DRUM, 'ware', i % 2 ? 0x8d9294 : 0x4e5c54, [x, y, z], [0.085, 0.17, 0.085]);
      for (let k = 0; k < 9; k++) {
        const [turn, out] = [k * 2.4 + i, 0.03 + (k % 3) * 0.045];
        const head: Point = [x + Math.cos(turn) * out, y + 0.17 + tall - out * 0.7, z + Math.sin(turn) * out];
        const size = 0.04 + rng() * 0.016;
        kit.shape(BULB, 'ware', k % 4 === 3 ? 0x44603a : petal, head, [size, size * 0.8, size], [0, k, 0.3]);
        if (k % 3 === 0) kit.rod('ware', 0x3e5a35, [x, y + 0.15, z], head, 0.012);
      }
    }
  }
}

export function records(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  const vinyl = (x: number, y: number, z: number, ink: Shade) => {
    kit.shape(DISC, 'ware', 0x141216, [x, y, z], [0.15, 0.15, 1]);
    kit.shape(DISC, 'ware', ink, [x, y, z + 0.004], [0.05, 0.05, 1]);
  };
  for (const y of [0.85, 1.3, 1.75]) {
    if (y + 0.34 > height) break;
    shelf(stand, y, 0.08, 0.1, DARK);
    for (const [x, i] of along(stand, 0.46)) {
      const [back, ink] = [pickFrom(rng, CLOTH), pickFrom(rng, [PALE, 0xd9b45c, 0xb84a3c, 0x5c93a0])];
      if (i % 2) vinyl(x + 0.13, y + 0.16, 0.085, ink);
      kit.slab('ware', back, [x, y + 0.16, 0.11], [0.32, 0.32, 0.012], [-0.08, 0, 0]);
      if (i % 3) kit.shape(DISC, 'ware', ink, [x, y + 0.17, 0.122], [0.09, 0.09, 1], [-0.08, 0, 0]);
      else kit.slab('ware', ink, [x, y + 0.2, 0.116], [0.2, 0.09, 0.008], [-0.08, 0, 0.3]);
    }
  }
  for (const [x, i] of along(stand, 0.95, 0.5)) {
    kit.box('ware', WOOD, [x, 0, depth * 0.55], [0.7, 0.3, 0.36]);
    for (let k = 0; k < 9; k++)
      kit.slab('ware', pickFrom(rng, CLOTH), [x - 0.28 + k * 0.07, 0.36, depth * 0.55], [0.01, 0.3, 0.3], [0, 0, 0.12]);
    if (i === 0) kit.shape(CONE, 'ware', BRASS, [x, 1.05, depth * 0.6], [0.24, 0.42, 0.24], [-1.9, 0, 0.2]);
  }
}

function dial(kit: StreetKit, [x, y, z]: Point, size: number, hour: number, rim: Shade = BRASS) {
  kit.shape(DISC, 'ware', rim, [x, y, z], [size * 1.14, size * 1.14, 1]);
  kit.shape(DISC, 'ware', 0xf1ead8, [x, y, z + 0.006], [size, size, 1]);
  for (const [turn, reach, thick] of [
    [hour * 0.52, 0.5, 0.09],
    [hour * 2.9, 0.8, 0.06],
  ])
    kit.rod(
      'ware',
      DARK,
      [x, y, z + 0.012],
      [x + Math.sin(turn) * size * reach, y + Math.cos(turn) * size * reach, z + 0.012],
      size * thick
    );
}

export function clocks(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const [x, i] of along(stand, 1.15, 0.3)) {
    const [body, tall] = [pickFrom(rng, [0x4c2d1b, 0x6d4425, 0x33251f]), Math.min(height - 0.1, 1.85 + (i % 2) * 0.12)];
    kit.box('ware', body, [x, 0, 0.18], [0.36, 0.3, 0.26]);
    kit.box('ware', body, [x, 0.3, 0.18], [0.27, tall - 0.75, 0.2]);
    kit.box('ware', body, [x, tall - 0.45, 0.18], [0.38, 0.42, 0.26]);
    kit.box('ware', body, [x, tall - 0.03, 0.18], [0.44, 0.05, 0.3]);
    dial(kit, [x, tall - 0.24, 0.315], 0.13, i * 1.7 + 1);
    kit.sheet('ware', 0x120e0d, [x - 0.08, 0.45, 0.283], [0.16, 0, 0], [0, tall - 1.05, 0]);
    kit.rod('ware', BRASS, [x, tall - 0.62, 0.29], [x + 0.03, 0.72, 0.29], 0.007);
    disc(kit, BRASS, [x + 0.03, 0.66, 0.29], 0.045, 0.02);
  }
  for (const [x, i] of along(stand, 0.52)) {
    if (i % 2) {
      kit.box('ware', 0x5a3a26, [x, 0, depth * 0.78], [0.3, 0.1, 0.13]);
      kit.shape(DOME, 'ware', 0x5a3a26, [x, 0.1, depth * 0.78], [0.13, 0.17, 0.065]);
      dial(kit, [x, 0.13, depth * 0.78 + 0.07], 0.075, i + rng() * 9);
    } else {
      disc(kit, 0x9d3a30, [x, 0.03, depth * 0.72], 0.012, 0.01);
      kit.shape(DRUM, 'ware', 0x87342b, [x, 0.12, depth * 0.72], [0.085, 0.07, 0.085], [Math.PI / 2, 0, 0]);
      dial(kit, [x, 0.12, depth * 0.72 + 0.072], 0.08, i + rng() * 9, 0xc9c4b8);
      for (const side of [-1, 1])
        kit.shape(BULB, 'ware', BRASS, [x + side * 0.055, 0.22, depth * 0.75], [0.04, 0.036, 0.04]);
    }
  }
}

export function washing(stand: Stand): void {
  const { kit, rng, depth } = stand;
  for (const [x, i] of along(stand, 0.68, 0.08)) {
    kit.box('ware', 0xdfe3e3, [x, 0, depth * 0.36], [0.62, 0.86, 0.5]);
    kit.box('ware', 0x9ba4a8, [x, 0.86, depth * 0.36], [0.62, 0.13, 0.46]);
    const [y, z] = [0.42, depth * 0.36 + 0.255];
    kit.shape(DISC, 'ware', 0x1c2328, [x, y, z], [0.19, 0.19, 1]);
    kit.shape(HOOP, 'ware', 0xb4babc, [x, y, z + 0.005], [0.2, 0.2, 0.2]);
    kit.shape(
      DOME,
      'ware',
      pickFrom(rng, [0x9a4a42, 0x4b6f86, 0xd6d1c4, 0x7d8c58]),
      [x, y - 0.13, z - 0.02],
      [0.14, 0.13 + rng() * 0.08, 0.04]
    );
    for (const dx of [-0.2, -0.12])
      kit.slab('ware', 0x39424a, [x + dx, 0.925, depth * 0.36 + 0.235], [0.045, 0.045, 0.02]);
    if (i % 3 === 1) {
      kit.box('ware', 0xc9b083, [x, 0.99, depth * 0.36], [0.42, 0.2, 0.3]);
      for (let k = 0; k < 4; k++)
        kit.shape(
          BULB,
          'ware',
          pickFrom(rng, CLOTH),
          [x - 0.13 + k * 0.09, 1.2, depth * 0.36],
          [0.1, 0.06, 0.14],
          [0, k, 0]
        );
    }
  }
}
