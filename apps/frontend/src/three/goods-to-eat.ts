import * as THREE from 'three';
import { DISC, DRUM } from './front-shapes';
import {
  BALL,
  BOTTLE,
  BUN,
  CAKE,
  CHEESE,
  CROISSANT,
  CUP,
  DOLLOP,
  HOOP,
  JAR,
  LEAF,
  LOAF,
  PEA,
  SAUCER,
  TURNED_STEM,
  URN,
  VASE,
  WEDGE,
  WIRE,
} from './goods-shapes';
import { pickFrom } from './rng';
import { along, BRASS, CLOTH, DARK, PALE, type Stand, shelf, steppedStand, tag } from './shop-stand';
import { DOME, type Point, type Shade, type StreetKit, shade } from './street-kit';

const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

const ICING = [0xe3b3bc, 0xefe0c4, 0x7a4630, 0xc5cfa4, 0xf3ebdc];
const CRUST = [0xb87a3e, 0xc88f4f, 0xa5672f];
const CHERRY = 0xa3242c;

function cake(kit: StreetKit, [x, y, z]: Point, icing: Shade, tall: number, kind: number) {
  const wide = 0.122;
  kit.shape(CAKE, 'ware', icing, [x, y, z], [wide, tall, wide], [0, kind, 0]);
  const cream = kind % 2 ? 0xf7efdf : darker(icing, 0.82);
  const count = 10;
  for (let k = 0; k < count; k++) {
    const turn = (k / count) * Math.PI * 2;
    const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
    kit.shape(DOLLOP, 'ware', cream, [x + dx * wide * 0.8, y + tall, z + dz * wide * 0.8], [0.019, 0.026, 0.019]);
    kit.shape(PEA, 'ware', cream, [x + dx * wide, y + 0.008, z + dz * wide], [0.017, 0.012, 0.017]);
    if (k % 2 === 0)
      kit.shape(
        PEA,
        'ware',
        CHERRY,
        [x + dx * wide * 0.8, y + tall + 0.03, z + dz * wide * 0.8],
        [0.0115, 0.0115, 0.0115]
      );
  }
  if (kind % 3 !== 1) return;
  for (let k = 0; k < 7; k++) {
    const turn = -0.6 + (k / 6) * 4.3;
    const drip = 0.02 + ((k * 5) % 4) * 0.011;
    kit.shape(
      PEA,
      'ware',
      cream,
      [x + Math.sin(turn) * wide * 0.985, y + tall - drip * 0.7, z + Math.cos(turn) * wide * 0.985],
      [0.012, drip, 0.009],
      [0, turn, 0]
    );
  }
}

function tartlet(kit: StreetKit, [x, y, z]: Point, fill: Shade) {
  kit.shape(CUP, 'ware', CRUST[1], [x, y - 0.012, z], [0.046, 0.036, 0.046]);
  kit.shape(DISC, 'ware', fill, [x, y + 0.021, z], [0.041, 0.041, 1], [-Math.PI / 2, 0, 0]);
  for (let k = 0; k < 4; k++) {
    const turn = k * 1.57 + x * 9;
    const out = k ? 0.02 : 0;
    kit.shape(
      PEA,
      'ware',
      darker(fill, 0.8 + k * 0.12),
      [x + Math.cos(turn) * out, y + 0.026, z + Math.sin(turn) * out],
      [0.0135, 0.0125, 0.0135]
    );
  }
}

function eclair(kit: StreetKit, [x, y, z]: Point, way: number) {
  kit.shape(LOAF, 'ware', CRUST[1], [x, y, z], [0.055, 0.075, 0.068], [0, way, 0]);
  kit.shape(LOAF, 'ware', 0x41241a, [x, y + 0.012, z], [0.047, 0.066, 0.06], [0, way, 0]);
  kit.at(x, y + 0.04, z, way, () => {
    for (let k = -2; k <= 2; k++)
      kit.rod('ware', 0xf0e2c4, [-0.012, 0, k * 0.018], [0.012, 0, k * 0.018 + 0.009], 0.002);
  });
}

function bun(kit: StreetKit, [x, y, z]: Point, i: number) {
  kit.shape(BUN, 'ware', CRUST[i % 3], [x, y, z], [0.046, 0.05, 0.046], [0, i, 0]);
  if (i % 2) {
    kit.shape(BUN, 'ware', 0xf4ead6, [x, y + 0.024, z], [0.036, 0.03, 0.036], [0, i * 2, 0]);
    kit.shape(PEA, 'ware', CHERRY, [x, y + 0.057, z], [0.0105, 0.0105, 0.0105]);
  } else
    for (const turn of [0.4, 0.4 + Math.PI / 2])
      kit.slab('ware', 0xf4ead6, [x, y + 0.046, z], [0.066, 0.006, 0.009], [0, turn, 0]);
}

function tray(kit: StreetKit, [x, y, z]: Point, [wide, deep]: readonly [number, number]) {
  kit.slab('ware', 0xb9b7ae, [x, y + 0.006, z], [wide, 0.008, deep]);
  for (const side of [-1, 1]) {
    kit.slab('ware', 0xd5d2c6, [x, y + 0.012, z + (side * deep) / 2], [wide, 0.018, 0.006]);
    kit.slab('ware', 0xd5d2c6, [x + (side * wide) / 2, y + 0.012, z], [0.006, 0.018, deep]);
  }
  kit.slab('ware', 0xf6f2e8, [x, y + 0.0112, z], [wide - 0.03, 0.003, deep - 0.03], [0, 0.02, 0]);
}

export function cakes(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  steppedStand(stand, PALE);
  for (const [x, i] of along(stand, 0.42)) {
    const tall = 0.075 + rng() * 0.05;
    const stem = 0.34 + 0.1 + (i % 3) * 0.1;
    kit.shape(TURNED_STEM, 'ware', PALE, [x, 0.34, depth * 0.3], [0.075, stem - 0.34, 0.075]);
    kit.shape(SAUCER, 'ware', 0xf4efe2, [x, stem - 0.006, depth * 0.3], [0.168, 0.02, 0.168]);
    kit.shape(WIRE, 'ware', BRASS, [x, stem + 0.013, depth * 0.3], [0.168, 0.168, 0.06], [Math.PI / 2, 0, 0]);
    cake(kit, [x, stem + 0.004, depth * 0.3], ICING[(i * 2 + 1) % ICING.length], tall, i);
  }
  for (const [x, i] of along(stand, 0.37)) {
    const z = depth * 0.78;
    tray(kit, [x, 0, z], [0.31, 0.23]);
    for (let k = 0; k < 6; k++) {
      const at: Point = [x + ((k % 3) - 1) * 0.096, 0.013, z + (k > 2 ? 0.055 : -0.055)];
      if (i % 4 === 0)
        kit.shape(CROISSANT, 'ware', CRUST[k % 2], at, [0.062, 0.062, 0.062], [0, 0.4 + (rng() - 0.5) * 0.5, 0]);
      else if (i % 4 === 1) tartlet(kit, [at[0], at[1] + 0.012, at[2]], [CHERRY, 0xe0a63a, 0x4d2b56][k % 3]);
      else if (i % 4 === 2) eclair(kit, at, (rng() - 0.5) * 0.2);
      else bun(kit, at, k);
    }
    tag(kit, [x + 0.1, 0, z + 0.14], 0);
  }
  if (height < 1.7) return;
  shelf(stand, 1.28, 0.12, 0.26);
  for (const [x, i] of along(stand, 0.24, 0.12)) {
    if (i % 3 === 2) {
      kit.shape(JAR, 'ware', 0xd9c79c, [x, 1.28, 0.13], [0.056, 0.17, 0.056]);
      kit.shape(CAKE, 'ware', BRASS, [x, 1.428, 0.13], [0.049, 0.022, 0.049]);
      kit.slab('ware', 0xf6f0de, [x, 1.348, 0.187], [0.062, 0.045, 0.003]);
      kit.slab('ware', 0x7d2a30, [x, 1.356, 0.189], [0.042, 0.01, 0.002]);
    } else kit.shape(LOAF, 'ware', CRUST[i % 3], [x, 1.285, 0.14], [0.2, 0.22, 0.12], [0, 0.2 + rng() * 0.4, 0]);
  }
}

function wedge(kit: StreetKit, [x, y, z]: Point, [rind, paste]: readonly [Shade, Shade], size: number, way: number) {
  const tall = size * 0.62;
  kit.shape(WEDGE, 'ware', rind, [x, y, z], [size * 1.01, tall, size * 1.02], [0, way, 0]);
  kit.shape(WEDGE, 'ware', paste, [x, y + 0.004, z], [size * 0.955, tall, size * 1.04], [0, way, 0]);
}

export function cheese(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0xcfc9bc);
  const kinds = [
    [0xc99a3a, 0xf0d98c],
    [0xe7ddc2, 0xf5ecd0],
    [0xa8432e, 0xf2cf74],
    [0x7d6a4c, 0xe9d9a6],
    [0xd2ad55, 0xf3e0a2],
  ] as const;
  for (const row of [0, 1]) {
    for (const [x, i] of along(stand, 0.42)) {
      const [y, z] = [row ? 0.34 : 0, row ? depth * 0.3 : depth * 0.74];
      const kind = kinds[(i * 2 + row) % kinds.length];
      kit.shape(CAKE, 'ware', 0x8b6238, [x, y, z], [0.18, 0.016, 0.15]);
      const foot = y + 0.016;
      if ((i + row) % 3 === 2) {
        wedge(kit, [x - 0.1, foot, z + 0.02], kind, 0.19, 0.25);
        wedge(kit, [x - 0.06, foot, z - 0.07], kinds[(i + 3) % kinds.length], 0.17, -0.15);
        for (let k = 0; k < 7; k++)
          kit.shape(
            PEA,
            'ware',
            0x5b2748,
            [x + 0.08 + (k % 3) * 0.02, foot + 0.012 + (k > 3 ? 0.02 : 0), z + 0.09 + (k % 2) * 0.022],
            [0.0135, 0.0135, 0.0135]
          );
      } else {
        const size = 0.115 + rng() * 0.035;
        const tall = 0.075 + rng() * 0.05;
        kit.shape(CHEESE, 'ware', kind[0], [x, foot, z], [size, tall, size]);
        kit.shape(
          DISC,
          'ware',
          [0xc8403a, 0x355f6b, 0x6f8052][i % 3],
          [x, foot + tall + 0.002, z],
          [size * 0.55, size * 0.55, 1],
          [-Math.PI / 2, 0, 0]
        );
        kit.shape(
          DISC,
          'ware',
          0xf4eedd,
          [x, foot + tall + 0.003, z],
          [size * 0.4, size * 0.4, 1],
          [-Math.PI / 2, 0, 0]
        );
        if (i % 2) {
          const above = foot + tall + 0.004;
          kit.shape(CHEESE, 'ware', kind[1], [x + 0.012, above, z], [size * 0.68, 0.055, size * 0.68]);
        }
      }
      tag(kit, [x + 0.14, y, z + 0.13], 0.1);
    }
  }
  for (const [x, i] of along(stand, 0.5, 0.4)) {
    const hook = Math.min(stand.height, 1.9);
    kit.rod('ware', 0xbfae8c, [x, stand.height, 0.2], [x, hook - 0.2, 0.2], 0.004);
    const top = hook - 0.24 - (i % 2) * 0.12;
    if (i % 3 === 2) {
      kit.shape(BALL, 'ware', 0x7a3328, [x, top - 0.14, 0.2], [0.04, 0.17, 0.04], [0, 0, 0.05]);
      for (const y of [0.03, 0.14, 0.25])
        kit.shape(HOOP, 'ware', 0xd8c9a4, [x, top - y, 0.2], [0.042, 0.042, 0.03], [Math.PI / 2, 0, 0]);
    } else {
      kit.shape(BALL, 'ware', 0xdfc27c, [x, top - 0.12, 0.2], [0.08, 0.1, 0.08]);
      kit.shape(BALL, 'ware', 0xdfc27c, [x, top - 0.015, 0.2], [0.036, 0.04, 0.036]);
      kit.shape(HOOP, 'ware', 0xa88f5a, [x, top - 0.045, 0.2], [0.034, 0.034, 0.05], [Math.PI / 2, 0, 0]);
      for (const turn of [0, Math.PI / 2])
        kit.shape(WIRE, 'ware', 0xa88f5a, [x, top - 0.12, 0.2], [0.081, 0.101, 0.05], [0, turn, 0]);
    }
  }
}

function teapot(kit: StreetKit, [x, y, z]: Point, colour: Shade, way: number, size = 1) {
  kit.at(x, y, z, way, () => {
    const s = 0.092 * size;
    kit.shape(BALL, 'ware', colour, [0, s * 0.86, 0], [s, s * 0.82, s]);
    kit.shape(DRUM, 'ware', darker(colour, 0.85), [0, 0, 0], [s * 0.6, s * 0.14, s * 0.6]);
    kit.shape(DOLLOP, 'ware', darker(colour, 1.12), [0, s * 1.58, 0], [s * 0.5, s * 0.26, s * 0.5]);
    kit.shape(PEA, 'ware', BRASS, [0, s * 1.9, 0], [s * 0.13, s * 0.13, s * 0.13]);
    kit.rod('ware', colour, [s * 0.8, s * 0.66, 0], [s * 1.35, s * 1.06, 0], s * 0.17);
    kit.rod('ware', colour, [s * 1.33, s * 1.04, 0], [s * 1.6, s * 1.5, 0], s * 0.11);
    kit.shape(HOOP, 'ware', colour, [-s * 1.16, s * 0.96, 0], [s * 0.42, s * 0.5, s * 0.9]);
    kit.shape(HOOP, 'ware', 0xf2ead8, [0, s * 1.02, 0], [s * 0.985, s * 0.985, s * 0.24], [Math.PI / 2, 0, 0]);
  });
}

function cupOf(kit: StreetKit, [x, y, z]: Point, size: number, china: Shade, drink: Shade | null = 0x6b4022) {
  kit.shape(SAUCER, 'ware', china, [x, y, z], [size * 1.75, size * 0.34, size * 1.75]);
  const foot = y + size * 0.14;
  kit.shape(CUP, 'ware', china, [x, foot, z], [size, size * 1.25, size]);
  kit.shape(HOOP, 'ware', china, [x + size * 1.14, foot + size * 0.72, z], [size * 0.34, size * 0.4, size * 0.7]);
  if (drink)
    kit.shape(DISC, 'ware', drink, [x, foot + size * 1.06, z], [size * 0.93, size * 0.93, 1], [-Math.PI / 2, 0, 0]);
}

export function tea(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  for (const y of [0.72, 1.12, 1.52, 1.92]) {
    if (y + 0.3 > height) break;
    shelf(stand, y, 0.13);
    for (const [x, i] of along(stand, 0.22, 0.08)) {
      const [colour, tall] = [pickFrom(rng, CLOTH), 0.18 + (i % 3) * 0.03];
      const z = 0.145;
      if (i % 2) {
        kit.shape(CAKE, 'ware', colour, [x, y, z], [0.07, tall, 0.07]);
        kit.shape(CAKE, 'ware', darker(colour, 0.72), [x, y + tall * 0.93, z], [0.073, 0.034, 0.073]);
        kit.shape(PEA, 'ware', BRASS, [x, y + tall + 0.024, z], [0.013, 0.013, 0.013]);
        for (const at of [0.12, 0.84])
          kit.shape(HOOP, 'ware', BRASS, [x, y + tall * at, z], [0.0705, 0.0705, 0.03], [Math.PI / 2, 0, 0]);
      } else {
        kit.box('ware', colour, [x, y, z], [0.142, tall, 0.12]);
        kit.box('ware', darker(colour, 0.72), [x, y + tall - 0.004, z], [0.148, 0.028, 0.126]);
        kit.box('ware', BRASS, [x, y + tall * 0.1, z], [0.1445, 0.008, 0.1225]);
      }
      const front = i % 2 ? z + 0.0705 : z + 0.0612;
      const label = tall * 0.44;
      kit.slab('ware', 0xf1e7cc, [x, y + tall * 0.47, front], [0.08, label, 0.003]);
      kit.shape(DISC, 'ware', darker(colour, 0.8), [x, y + tall * 0.53, front + 0.002], [0.021, 0.021, 1]);
      kit.slab('ware', 0x3a2c1e, [x, y + tall * 0.33, front + 0.0015], [0.056, 0.007, 0.002]);
    }
  }
  const glaze = [0x3b5d6b, 0xd8cdb6, 0x7d2f34, 0x4c6b4a, 0x2f3d5e];
  for (const [x, i] of along(stand, 0.46)) {
    const z = depth * 0.58;
    if (i % 3 === 1) {
      const wood = 0x94714a;
      kit.box('ware', wood, [x, 0, z], [0.32, 0.2, 0.24]);
      for (const y of [0.02, 0.1, 0.18]) kit.slab('ware', darker(wood, 1.25), [x, y, z + 0.121], [0.33, 0.026, 0.008]);
      for (const side of [-1, 1])
        kit.slab('ware', darker(wood, 0.72), [x + side * 0.15, 0.1, z + 0.124], [0.028, 0.2, 0.01]);
      kit.slab('ware', 0xefe5cc, [x, 0.1, z + 0.127], [0.17, 0.09, 0.003]);
      kit.slab('ware', 0x8d2320, [x, 0.12, z + 0.129], [0.13, 0.02, 0.002]);
      kit.slab('ware', 0x4a3a28, [x, 0.088, z + 0.129], [0.1, 0.009, 0.002]);
      teapot(kit, [x, 0.2, z], glaze[(i * 3 + 1) % 5], -0.5, 0.9);
    } else {
      const colour = glaze[(i * 2) % 5];
      kit.shape(CAKE, 'ware', 0x6b4a30, [x, 0, z], [0.2, 0.03, 0.16]);
      teapot(kit, [x - 0.03, 0.03, z - 0.03], colour, 0.5 - (i % 2));
      for (const side of [0, 1])
        cupOf(kit, [x - 0.08 + side * 0.17, 0.03, z + 0.12 - side * 0.02], 0.032, side ? colour : 0xf2ead8);
    }
  }
}

function bottles(stand: Stand, y: number, z: number, every: number) {
  const { kit, rng } = stand;
  for (const [x, i] of along(stand, every, 0.1)) {
    const [glass, tall] = [pickFrom(rng, [0x2a3a26, 0x5c3216, 0x7c5a1e, 0x31403f, 0x5e1f22]), 0.23 + rng() * 0.07];
    const wide = i % 4 === 3 ? 0.046 : 0.036;
    kit.shape(BOTTLE, 'ware', glass, [x, y, z], [wide, tall, wide], [0, i, 0]);
    kit.shape(
      DRUM,
      'ware',
      [BRASS, 0x7d2a30, 0x1c191b][i % 3],
      [x, y + tall * 0.9, z],
      [wide * 0.4, tall * 0.115, wide * 0.4]
    );
    const paper = [0xf0e6cd, 0xe2cf9c, 0xf6f1e4][i % 3];
    kit.shape(DRUM, 'ware', paper, [x, y + tall * 0.18, z], [wide * 1.02, tall * 0.28, wide * 1.02]);
    kit.slab('ware', 0x7d2a30, [x, y + tall * 0.36, z + wide * 1.02], [wide * 1.1, tall * 0.05, 0.003]);
    kit.slab('ware', 0x3a2c1e, [x, y + tall * 0.27, z + wide * 1.02], [wide * 0.9, tall * 0.02, 0.003]);
  }
}

function tankard(kit: StreetKit, [x, y, z]: Point, turn: number) {
  kit.at(x, y, z, turn, () => {
    kit.shape(CAKE, 'ware', 0xb06a1c, [0, 0, 0], [0.037, 0.092, 0.037]);
    kit.shape(DOLLOP, 'ware', 0xf7f0dc, [0, 0.086, 0], [0.041, 0.032, 0.041]);
    kit.shape(HOOP, 'ware', 0xcfc3a4, [0.05, 0.05, 0], [0.024, 0.032, 0.05]);
    kit.shape(HOOP, 'ware', 0xcfc3a4, [0, 0.008, 0], [0.037, 0.037, 0.05], [Math.PI / 2, 0, 0]);
  });
}

export function pub(stand: Stand): void {
  const { kit, depth, height } = stand;
  kit.box('ware', 0x3f2616, [0, -0.01, depth * 0.5], [stand.width - 0.04, 0.03, depth]);
  bottles(stand, 0.02, depth * 0.6, 0.28);
  for (const y of [1.72, 2.02]) {
    if (y + 0.3 > height) break;
    shelf(stand, y, 0.16, 0.14, 0x3f2616);
    bottles(stand, y, 0.16, 0.13);
  }
  for (const [x, i] of along(stand, 0.7, 0.3)) {
    if (i % 2) {
      for (const [dx, turn] of [
        [-0.07, 0.5],
        [0.06, 2.4],
      ])
        tankard(kit, [x + dx, 0.02, depth * 0.84], turn);
      continue;
    }
    const z = depth * 0.32;
    kit.shape(VASE, 'ware', 0x8d5637, [x, 0.02, z], [0.13, 0.2, 0.13]);
    kit.shape(DISC, 'ware', 0x2c1d14, [x, 0.205, z], [0.12, 0.12, 1], [-Math.PI / 2, 0, 0]);
    for (let k = 0; k < 15; k++) {
      const turn = k * 2.4;
      const rise = 0.35 + (k % 4) * 0.22;
      kit.shape(
        LEAF,
        'ware',
        [0x3d5a34, 0x4d6e3e, 0x2f4a2c][k % 3],
        [x, 0.2 + (k % 3) * 0.02, z],
        [0.24, 0.3, 0.27 + (k % 3) * 0.05],
        [-rise, turn, 0]
      );
    }
  }
}

/** The end of a wide café window belongs to the cabinet with the urn, and a table with its two chairs is as wide as `TABLE`. */
const [CABINET, TABLE] = [0.56, 1.36];

export function cafe(stand: Stand): void {
  const { kit, rng, depth, height } = stand;
  const kept = stand.width > 2.2 ? CABINET : 0;
  const room = stand.width - kept - 0.2;
  const tables = Math.max(1, Math.floor(room / TABLE));
  for (let i = 0; i < tables; i++) {
    const x = ((i + 0.5) / tables - 0.5) * room - kept / 2 + (rng() - 0.5) * 0.04;
    const z = depth * 0.45;
    const top = 0.2;
    kit.shape(CAKE, 'ware', 0x6e4a30, [x, top - 0.028, z], [0.3, 0.028, 0.27]);
    kit.shape(HOOP, 'ware', BRASS, [x, top - 0.014, z], [0.3, 0.27, 0.05], [Math.PI / 2, 0, 0]);
    kit.shape(TURNED_STEM, 'ware', DARK, [x, 0, z], [0.13, top - 0.03, 0.13]);
    for (const side of [-1, 1]) {
      const at = x + side * 0.5;
      kit.shape(CAKE, 'ware', 0x7d2f34, [at, 0.1, z], [0.14, 0.035, 0.14]);
      for (const dz of [-0.1, 0.1]) {
        kit.rod('ware', 0x3f2c22, [at + side * 0.1, 0, z + dz], [at + side * 0.16, 0.5, z + dz * 1.1], 0.011);
        kit.rod('ware', 0x3f2c22, [at - side * 0.1, 0, z + dz], [at - side * 0.09, 0.1, z + dz], 0.011);
      }
      for (const y of [0.28, 0.38, 0.48])
        kit.rod('ware', 0x5a3f2e, [at + side * 0.14, y, z - 0.11], [at + side * 0.14, y, z + 0.11], 0.012);
      cupOf(kit, [x + side * 0.15, top, z + 0.06], 0.034, 0xf4efe4);
      kit.rod(
        'ware',
        0xc9c4b6,
        [x + side * 0.15 - 0.03, top + 0.014, z + 0.105],
        [x + side * 0.15 + 0.03, top + 0.014, z + 0.112],
        0.0035
      );
    }
    if (i % 2) {
      kit.shape(VASE, 'ware', 0x5c93a0, [x, top, z - 0.1], [0.03, 0.1, 0.03]);
      for (let k = 0; k < 5; k++) {
        const turn = k * 1.257;
        const head: Point = [x + Math.cos(turn) * 0.045, top + 0.18 + (k % 2) * 0.03, z - 0.1 + Math.sin(turn) * 0.04];
        kit.rod('ware', 0x4d6e3e, [x, top + 0.09, z - 0.1], head, 0.0028);
        kit.shape(PEA, 'ware', [0xe9d27a, 0xd2607a, 0xf1ede0][k % 3], head, [0.017, 0.013, 0.017]);
      }
    } else teapot(kit, [x, top, z - 0.09], 0xc09a34, 0.4, 0.62);
    if (rng() < 0.75) {
      kit.shape(SAUCER, 'ware', 0xf4efe4, [x, top, z + 0.15], [0.085, 0.012, 0.085]);
      for (let k = 0; k < 3; k++)
        kit.shape(
          CROISSANT,
          'ware',
          CRUST[k],
          [x - 0.045 + k * 0.044, top + 0.008 + (k === 1 ? 0.022 : 0), z + 0.15],
          [0.044, 0.044, 0.044],
          [0, k * 1.1, 0]
        );
    }
    const drop = Math.min(height - 0.02, 2.1);
    kit.rod('ware', DARK, [x, drop, z], [x, 1.52, z], 0.006);
    kit.shape(DOME, 'ware', 0x3b4a44, [x, 1.36, z], [0.17, 0.17, 0.17]);
    kit.shape(HOOP, 'ware', BRASS, [x, 1.36, z], [0.17, 0.17, 0.06], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'glow', new THREE.Color(1.5, 1.1, 0.66), [x, 1.365, z], [0.14, 0.14, 1], [Math.PI / 2, 0, 0]);
  }
  const urn: Point = [stand.width / 2 - 0.3, 0, 0.16];
  if (kept) {
    kit.box('ware', 0x5a3f2e, urn, [0.36, 0.5, 0.26]);
    kit.shape(URN, 'ware', 0xb9924a, [urn[0], 0.5, urn[2]], [0.12, 0.32, 0.12]);
    kit.rod('ware', 0x8a6a30, [urn[0], 0.6, urn[2] + 0.1], [urn[0], 0.6, urn[2] + 0.18], 0.01);
    kit.rod('ware', 0x8a6a30, [urn[0], 0.6, urn[2] + 0.17], [urn[0], 0.56, urn[2] + 0.175], 0.008);
  }
}
