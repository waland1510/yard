import * as THREE from 'three';
import type { Treat } from './dream-art';
import { CONE, DISC, DRUM } from './front-shapes';
import { BALL, DOLLOP, HOOP, PEA, RING, SHOE, TURNED_STEM, VASE, WEDGE, WIRE } from './goods-shapes';
import { cakes } from './goods-to-eat';
import { flowers, records } from './goods-to-keep';
import { lathed } from './lathe';
import { pickFrom } from './rng';
import { along, type Stand, shelf, steppedStand, tag } from './shop-stand';
import { DOME, type Point, type Shade, type StreetKit, shade } from './street-kit';

const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

const SWEET = [0xf08aa4, 0xf6c667, 0x8ed0c4, 0xc9a0dc, 0xf7a07a, 0x8bbbe6];
const [CREAM, GOLD, WAFER] = [0xfff2dc, 0xd8ae62, 0xd99a52];

function cone(kit: StreetKit, [x, y, z]: Point, size: number, scoops: readonly Shade[]) {
  kit.shape(CONE, 'ware', WAFER, [x, y + size, z], [size * 0.36, size, size * 0.36], [Math.PI, 0, 0]);
  for (const h of [0.35, 0.6, 0.85])
    kit.shape(
      WIRE,
      'ware',
      darker(WAFER, 0.72),
      [x, y + size * h, z],
      [size * 0.36 * h, size * 0.36 * h, 0.06],
      [Math.PI / 2 + 0.2, 0, 0]
    );
  for (const [i, colour] of scoops.entries()) {
    const [r, h] = [size * (0.4 - i * 0.055), y + size * (1.14 + i * 0.48)];
    kit.shape(BALL, 'ware', colour, [x, h, z], [r, r * 0.92, r]);
    for (let k = 0; k < 7; k++)
      kit.shape(
        PEA,
        'ware',
        darker(colour, 1.05),
        [x + Math.cos(k * 0.9) * r * 0.86, h - r * 0.55, z + Math.sin(k * 0.9) * r * 0.86],
        [r * 0.24, r * 0.2, r * 0.24]
      );
  }
  const top = y + size * (1.14 + (scoops.length - 1) * 0.48 + 0.42);
  kit.shape(PEA, 'ware', 0xd8344a, [x, top, z], [size * 0.1, size * 0.1, size * 0.1]);
}

function gelato(stand: Stand) {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0xf6d3d8);
  for (const [x, i] of along(stand, 0.36, 0.16)) {
    const z = depth * 0.3;
    kit.shape(TURNED_STEM, 'ware', GOLD, [x, 0.343, z], [0.07, 0.1, 0.07]);
    kit.shape(HOOP, 'ware', GOLD, [x, 0.52, z], [0.055, 0.055, 0.06], [Math.PI / 2, 0, 0]);
    kit.rod('ware', GOLD, [x, 0.43, z - 0.02], [x, 0.52, z - 0.055], 0.005);
    const scoops = [0, 1, 2].slice(0, 1 + (i % 3)).map((k) => SWEET[(i * 2 + k * 3 + 1) % 6]);
    cone(kit, [x, 0.45, z], 0.17, scoops);
  }
  for (const [x, i] of along(stand, 0.3, 0.14)) {
    const z = depth * 0.74;
    if (i % 3 === 2) {
      kit.shape(VASE, 'ware', 0xf4f7f8, [x, 0, z], [0.06, 0.12, 0.06]);
      for (let k = 0; k < 3; k++)
        kit.shape(
          BALL,
          'ware',
          SWEET[(i + k * 2) % 6],
          [x + (k - 1) * 0.042, 0.145 + (k % 2) * 0.03, z],
          [0.044, 0.042, 0.044]
        );
      kit.shape(DOLLOP, 'ware', CREAM, [x, 0.195, z], [0.04, 0.055, 0.04]);
      kit.shape(PEA, 'ware', 0xd8344a, [x, 0.255, z], [0.015, 0.015, 0.015]);
      kit.shape(WEDGE, 'ware', WAFER, [x + 0.05, 0.17, z - 0.02], [0.05, 0.09, 0.02], [0, 0, -0.4]);
      continue;
    }
    const colour = SWEET[(i * 5) % 6];
    kit.box('ware', 0xd9dee0, [x, 0, z], [0.25, 0.09, 0.26]);
    kit.box('ware', darker(colour, 0.9), [x, 0.07, z], [0.23, 0.025, 0.24]);
    for (let k = 0; k < 9; k++)
      kit.shape(
        BALL,
        'ware',
        darker(colour, 0.92 + (k % 3) * 0.07),
        [x + ((k % 3) - 1) * 0.068, 0.105 + rng() * 0.014, z + (Math.floor(k / 3) - 1) * 0.072],
        [0.05, 0.034, 0.05]
      );
    kit.rod('ware', 0xb9c2c6, [x + 0.05, 0.12, z], [x + 0.13, 0.24, z - 0.04], 0.007);
  }
}

const WHELK = lathed(
  [
    [0.001, 0],
    [0.2, 0.06],
    [0.42, 0.2],
    [0.34, 0.27],
    [0.38, 0.33],
    [0.24, 0.46],
    [0.28, 0.51],
    [0.16, 0.64],
    [0.19, 0.68],
    [0.08, 0.82],
    [0.001, 1],
  ],
  14
);

function scallop(kit: StreetKit, [x, y, z]: Point, size: number, colour: Shade, turn: number) {
  kit.at(x, y, z, turn, () => {
    for (let k = 0; k < 9; k++) {
      const lean = ((k - 4) / 4) * 1.15;
      kit.shape(
        PEA,
        'ware',
        darker(colour, k % 2 ? 1.12 : 0.88),
        [Math.sin(lean) * size * 0.52, size * 0.1 + Math.cos(lean) * size * 0.52, 0],
        [size * 0.13, size * 0.52, size * 0.12],
        [0, 0, -lean]
      );
    }
    kit.shape(PEA, 'ware', darker(colour, 0.8), [0, size * 0.09, 0], [size * 0.24, size * 0.1, size * 0.1]);
  });
}

function shells(stand: Stand) {
  const { kit, rng, depth } = stand;
  const hues = [0xf6b7a4, 0xf3a7bc, 0xf4dcb8, 0xb9d9e0, 0xd3b6e6, 0xf7c98a];
  steppedStand(stand, 0xbfe0dc);
  kit.box('ware', 0xf0ddb4, [0, 0, depth * 0.78], [stand.width - 0.08, 0.02, depth * 0.36]);
  for (const [x, i] of along(stand, 0.44, 0.2)) {
    const z = depth * 0.28;
    kit.shape(TURNED_STEM, 'ware', GOLD, [x, 0.343, z], [0.055, 0.09, 0.055]);
    if (i % 2) scallop(kit, [x, 0.42, z], 0.23, hues[i % 6], (rng() - 0.5) * 0.7);
    else kit.shape(WHELK, 'ware', hues[(i + 2) % 6], [x - 0.1, 0.5, z], [0.17, 0.32, 0.17], [0, 0, -1.1]);
  }
  for (const [x, i] of along(stand, 0.21, 0.12)) {
    const z = depth * (0.7 + (i % 2) * 0.16);
    const hue = hues[(i * 5 + 1) % 6];
    if (i % 4 === 0) scallop(kit, [x, 0.02, z], 0.11, hue, rng() - 0.5);
    else if (i % 4 === 1) kit.shape(WHELK, 'ware', hue, [x, 0.05, z], [0.075, 0.14, 0.075], [0.3, 0, 1.3]);
    else if (i % 4 === 2) {
      for (let k = 0; k < 5; k++) {
        const turn = (k / 5) * Math.PI * 2 + i;
        kit.shape(
          PEA,
          'ware',
          0xf08a5a,
          [x + Math.cos(turn) * 0.035, 0.032, z + Math.sin(turn) * 0.035],
          [0.045, 0.013, 0.017],
          [0, -turn, 0]
        );
      }
    } else {
      kit.shape(DOME, 'ware', 0xf6efe4, [x, 0.02, z], [0.06, 0.03, 0.055]);
      kit.shape(BALL, 'ware', 0xfffaf2, [x, 0.055, z + 0.01], [0.021, 0.021, 0.021]);
    }
    if (i % 5 === 2) tag(kit, [x + 0.1, 0.02, z + 0.07]);
  }
  for (const [x] of along(stand, 0.9, 0.4)) {
    for (let k = 0; k < 13; k++) {
      const t = k / 12;
      kit.shape(
        PEA,
        'ware',
        k % 3 ? 0xfff6ec : 0xf3a7bc,
        [x - 0.26 + t * 0.52, 0.31 - Math.sin(t * Math.PI) * 0.11, depth * 0.57],
        [0.014, 0.014, 0.014]
      );
    }
  }
}

function skate(kit: StreetKit, [x, y, z]: Point, boot: Shade, wheel: Shade, turn: number) {
  kit.at(x, y, z, turn, () => {
    const lift = 0.075;
    kit.shape(SHOE.upper, 'ware', boot, [0, lift, 0], [1, 1, 1]);
    kit.shape(SHOE.sole, 'ware', CREAM, [0, lift, 0], [1, 1, 1]);
    kit.shape(DRUM, 'ware', boot, [0, lift + 0.05, -0.082], [0.036, 0.12, 0.05]);
    kit.shape(HOOP, 'ware', CREAM, [0, lift + 0.168, -0.082], [0.037, 0.051, 0.09], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 6; k++)
      kit.rod(
        'ware',
        CREAM,
        [-0.021, lift + 0.07 + k * 0.018, 0.012 - k * 0.012],
        [0.021, lift + 0.074 + k * 0.018, 0.012 - k * 0.012],
        0.0035
      );
    kit.slab('ware', 0xb9c2c6, [0, lift + 0.002, 0], [0.05, 0.01, 0.25]);
    for (const at of [-0.085, 0.085]) {
      kit.rod('ware', 0x8f989c, [-0.045, 0.034, at], [0.045, 0.034, at], 0.006);
      kit.rod('ware', 0x8f989c, [0, 0.034, at], [0, lift, at], 0.01);
      for (const side of [-1, 1]) {
        kit.shape(DRUM, 'ware', wheel, [side * 0.034 - 0.014, 0.034, at], [0.034, 0.028, 0.034], [0, 0, -Math.PI / 2]);
        kit.shape(
          DISC,
          'ware',
          darker(wheel, 1.2),
          [side * 0.034 + 0.0145, 0.034, at],
          [0.034, 0.034, 1],
          [0, Math.PI / 2, 0]
        );
        kit.shape(
          DISC,
          'ware',
          darker(wheel, 1.2),
          [side * 0.034 - 0.0145, 0.034, at],
          [0.034, 0.034, 1],
          [0, -Math.PI / 2, 0]
        );
      }
    }
    kit.shape(PEA, 'ware', wheel, [0, 0.05, 0.145], [0.02, 0.018, 0.018]);
  });
}

function skates(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  steppedStand(stand, 0xd9c6ee);
  const pair = (x: number, y: number, z: number, i: number, turn: number) => {
    const [boot, wheel] = [SWEET[(i * 2) % 6], SWEET[(i * 2 + 3) % 6]];
    skate(kit, [x - 0.07, y, z], i % 3 ? boot : 0xfff6ee, wheel, turn);
    skate(kit, [x + 0.07, y, z - 0.03], i % 3 ? boot : 0xfff6ee, wheel, turn + 0.15);
  };
  for (const [x, i] of along(stand, 0.5)) {
    pair(x, 0, depth * 0.76, i, 0.9 + rng() * 0.3);
    if (i % 2 === 0) tag(kit, [x + 0.2, 0, depth * 0.88]);
  }
  for (const [x, i] of along(stand, 0.5, 0.3)) pair(x, 0.343, depth * 0.3, i + 3, -0.9 - rng() * 0.3);
  if (height < 1.3) return;
  shelf(stand, 0.98, 0.14, 0.26, CREAM);
  for (const [x, i] of along(stand, 0.44)) {
    if (i % 2) pair(x, 0.98, 0.16, i + 1, 1.3);
    else {
      kit.shape(DOME, 'ware', SWEET[(i + 2) % 6], [x, 1.0, 0.15], [0.11, 0.13, 0.13]);
      kit.shape(RING, 'ware', CREAM, [x, 1.005, 0.15], [0.11, 0.13, 0.12], [Math.PI / 2, 0, 0]);
      for (const side of [-1, 0, 1])
        kit.shape(
          PEA,
          'ware',
          CREAM,
          [x + side * 0.045, 1.105 - Math.abs(side) * 0.012, 0.2],
          [0.012, 0.008, 0.045],
          [0.5, 0, 0]
        );
    }
  }
}

const GOWN = lathed(
  [
    [0.05, 1.0],
    [0.115, 0.98],
    [0.13, 0.9],
    [0.105, 0.78],
    [0.088, 0.7],
    [0.115, 0.62],
    [0.19, 0.4],
    [0.29, 0.14],
    [0.34, 0.01],
    [0.33, 0],
    [0.001, 0.02],
  ].reverse() as [number, number][],
  22
);

function gowns(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  const tall = Math.min(0.98, height * 0.62);
  for (const [x, i] of along(stand, 0.66, 0.24)) {
    const [silk, sash] = [SWEET[(i * 5 + 1) % 6], SWEET[(i * 5 + 4) % 6]];
    const z = depth * (i % 2 ? 0.6 : 0.42);
    const foot = i % 2 ? 0.06 : 0.22;
    kit.shape(DRUM, 'ware', CREAM, [x, 0, z], [0.24, foot, 0.24]);
    kit.shape(DISC, 'ware', darker(CREAM, 1.04), [x, foot, z], [0.24, 0.24, 1], [-Math.PI / 2, 0, 0]);
    kit.rod('ware', GOLD, [x, foot, z], [x, foot + 0.2, z], 0.012);
    const hem = foot + 0.05;
    const [wide, deep] = [0.72, 0.62];
    kit.shape(GOWN, 'ware', silk, [x, hem, z], [wide, tall, deep]);
    const ring = (h: number, r: number, colour: Shade, thick: number) =>
      kit.shape(HOOP, 'ware', colour, [x, hem + tall * h, z], [r * wide, r * deep, thick], [Math.PI / 2, 0, 0]);
    ring(0.012, 0.335, darker(silk, 1.2), 0.16);
    if (i % 3 === 0) for (const h of [0.14, 0.28, 0.42]) ring(h, 0.295 - (h - 0.14) * 0.36, darker(silk, 1.15), 0.2);
    if (i % 3 === 1)
      for (let k = 0; k < 16; k++) {
        const [turn, h] = [k * 2.4, 0.08 + (k % 5) * 0.09];
        const r = 0.315 - h * 0.31;
        kit.shape(
          PEA,
          'ware',
          CREAM,
          [x + Math.cos(turn) * r * wide, hem + tall * h, z + Math.sin(turn) * r * deep],
          [0.013, 0.013, 0.013]
        );
      }
    ring(0.7, 0.092, sash, 0.36);
    for (const side of [-1, 1])
      kit.shape(
        PEA,
        'ware',
        sash,
        [x + side * 0.045, hem + tall * 0.7, z + 0.062],
        [0.042, 0.026, 0.014],
        [0, 0, side * 0.35]
      );
    for (const side of [-1, 1]) {
      if (i % 2)
        kit.shape(BALL, 'ware', darker(silk, 1.1), [x + side * 0.092, hem + tall * 0.94, z], [0.046, 0.05, 0.05]);
      else
        kit.rod(
          'ware',
          darker(silk, 1.1),
          [x + side * 0.055, hem + tall * 0.97, z + 0.03],
          [x + side * 0.028, hem + tall * 1.07, z],
          0.006
        );
    }
    kit.rod('ware', GOLD, [x, hem + tall * 0.98, z], [x, hem + tall * 1.1, z], 0.022);
    kit.shape(BALL, 'ware', GOLD, [x, hem + tall * 1.12, z], [0.026, 0.02, 0.026]);
    if (rng() < 0.6)
      for (let k = 0; k < 9; k++) {
        const turn = (k / 8) * Math.PI;
        kit.shape(
          PEA,
          'ware',
          0xfffaf2,
          [x + Math.cos(turn) * 0.05, hem + tall * 0.99 - Math.sin(turn) * 0.045, z + 0.03 + Math.sin(turn) * 0.022],
          [0.008, 0.008, 0.008]
        );
      }
  }
}

const tipped = (x: number, y: number, z: number, tip: number, turn: number) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, turn, 0)).setPosition(x, y, z);

const SUN_HAT = lathed(
  [
    [1.02, 0.02],
    [1, 0],
    [0.6, 0.05],
    [0.46, 0.09],
    [0.44, 0.34],
    [0.34, 0.45],
    [0.001, 0.48],
  ],
  24
);

function hats(stand: Stand) {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0xcfe4ee);
  const straws = [0xf2dcae, 0xf7eeda, 0xf4b9c8, 0xbfe0dc, 0xe9c98a];
  for (const row of [0, 1])
    for (const [x, i] of along(stand, 0.54)) {
      const [foot, z] = [row ? 0.343 : 0, depth * (row ? 0.28 : 0.72)];
      const [stem, straw, ribbon] = [
        0.12 + ((i + row) % 3) * 0.11,
        straws[(i * 2 + row) % 5],
        SWEET[(i * 3 + row) % 6],
      ];
      const at = x + row * 0.22 * (x > 0 ? -1 : 1);
      kit.shape(TURNED_STEM, 'ware', GOLD, [at, foot, z], [0.065, stem, 0.065]);
      kit.within(tipped(at, foot + stem, z, 0.24, (rng() - 0.5) * 1.2), () => {
        const size = 0.18 + rng() * 0.02;
        kit.shape(SUN_HAT, 'ware', straw, [0, 0, 0], [size, size, size]);
        for (const r of [0.72, 0.86, 1])
          kit.shape(
            WIRE,
            'ware',
            darker(straw, 0.85),
            [0, size * (0.036 - (r - 0.72) * 0.09), 0],
            [r * size, r * size, 0.05],
            [Math.PI / 2, 0, 0]
          );
        kit.shape(DRUM, 'ware', ribbon, [0, size * 0.09, 0], [size * 0.472, size * 0.12, size * 0.472]);
        for (const side of [-1, 1])
          kit.shape(
            PEA,
            'ware',
            ribbon,
            [side * size * 0.14, size * 0.16, size * 0.49],
            [size * 0.15, size * 0.09, size * 0.05],
            [0, 0, side * 0.4]
          );
        if (i % 2)
          for (let k = 0; k < 5; k++)
            kit.shape(
              BALL,
              'ware',
              pickFrom(rng, SWEET),
              [Math.cos(k * 0.6 + 0.3) * size * 0.52, size * 0.17, Math.sin(k * 0.6 + 0.3) * size * 0.52],
              [size * 0.09, size * 0.08, size * 0.09]
            );
      });
      if (!row && i % 2) tag(kit, [at + 0.2, 0, z + 0.1]);
    }
}

const TREATS: Record<Treat, (stand: Stand) => void> = { gelato, flowers, cakes, shells, skates, gowns, records, hats };

export const adored = (treat: Treat) => TREATS[treat];
