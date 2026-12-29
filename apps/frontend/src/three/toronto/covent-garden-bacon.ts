import * as THREE from 'three';
import { TONGUE } from '../awnings';
import { darker, peg } from '../court-kit';
import { CONE, DISC } from '../front-shapes';
import { BOTTLE, JAR, PEA } from '../goods-shapes';
import type { UvRect } from '../mesh-batch';
import { lit, type Point, type StreetKit } from '../street-kit';
import { rocco } from './rocco';

const ROUND = new THREE.SphereGeometry(1, 18, 10);
const CAP = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const SLICES = [
  [-0.12, 0.05],
  [0.14, -0.04],
  [-0.05, 0.1],
  [0.1, 0.06],
] as const;

/** Peameal bacon on a bun, about two and a half units across when `size` is 1. */
export function baconBun(kit: StreetKit, [x, y, z]: Point, size: number) {
  const s = size;
  kit.at(x, y, z, 0, () => {
    kit.shape(ROUND, 'solid', 0xe0ab66, [0, 0.2 * s, 0], [1.08 * s, 0.24 * s, 1.02 * s]);
    SLICES.forEach(([dx, dz], i) => {
      const at = (0.42 + i * 0.13) * s;
      const tilt: Point = [0.05 * (i - 1.5), 0, 0.04 * (1.5 - i)];
      kit.shape(ROUND, 'solid', 0xf0bd3a, [dx * s, at, dz * s], [1.24 * s, 0.075 * s, 1.14 * s], tilt);
      kit.shape(ROUND, 'solid', 0xe8857c, [dx * s, at + 0.02 * s, dz * s], [1.17 * s, 0.085 * s, 1.08 * s], tilt);
    });
    kit.shape(CAP, 'solid', 0xcd8a43, [0, 0.9 * s, 0], [1.12 * s, 0.68 * s, 1.06 * s]);
  });
}

const [RED, CLARET, CREAM, WOOD] = [0xb3262a, 0x7d1f26, 0xf2e6c8, 0x8a6a48];
const SIDES = [-1, 1] as const;
const STALL = { w: 3.7, back: -1.72, front: 0.5, roof: 2.5, reach: 0.78 } as const;

function awning(kit: StreetKit) {
  const { w, front, roof, reach } = STALL;
  const [stripes, drop] = [9, 0.34];
  const each = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const [tone, x] = [i % 2 ? CREAM : RED, i * each - w / 2];
    const under = darker(tone, 0.6);
    const edge = roof - drop;
    kit.sheet('solid', tone, [x, edge, front + reach], [each, 0, 0], [0, drop + 0.06, -reach]);
    kit.sheet('solid', under, [x, roof + 0.05, front], [each, 0, 0], [0, -drop - 0.06, reach]);
    kit.at(x + each / 2, edge + 0.01, front + reach + 0.01, 0, () =>
      kit.shape(TONGUE, 'solid', tone, [0, 0, 0], [each, 0.17, 1])
    );
  }
  const bar = roof - drop - 0.01;
  peg(kit, 'solid', 0x55606a, [-w / 2, bar, front + reach - 0.02], [w / 2, bar, front + reach - 0.02], 0.02);
  for (const side of SIDES) {
    const x = side * (w / 2 - 0.08);
    peg(kit, 'solid', 0x55606a, [x, roof - 0.62, front - 0.02], [x, bar, front + reach - 0.02], 0.018);
  }
}

function griddle(kit: StreetKit, [x, y, z]: Point) {
  kit.box('solid', 0x2a2d31, [x, y, z], [1.2, 0.1, 0.62]);
  kit.box('solid', 0x4a5056, [x, y + 0.1, z], [1.12, 0.02, 0.54]);
  for (let i = 0; i < 8; i++) {
    const at: Point = [x - 0.41 + (i % 4) * 0.27, y + 0.13, z + (i < 4 ? -0.13 : 0.13)];
    kit.shape(PEA, 'solid', 0xf0bd3a, at, [0.105, 0.016, 0.095]);
    kit.shape(PEA, 'solid', 0xe8857c, [at[0], at[1] + 0.006, at[2]], [0.092, 0.018, 0.082]);
  }
  for (let i = 0; i < 3; i++) kit.shape(PEA, 'solid', RED, [x - 0.3 + i * 0.3, y + 0.05, z + 0.32], [0.03, 0.03, 0.02]);
}

function lamp(kit: StreetKit, x: number, z: number) {
  const y = STALL.roof - 0.42;
  peg(kit, 'solid', 0x2a2d31, [x, y + 0.14, z], [x, STALL.roof, z], 0.012);
  kit.shape(CONE, 'solid', CLARET, [x, y, z], [0.19, 0.16, 0.19]);
  kit.shape(DISC, 'glow', lit(0xffe2ac, 1.3), [x, y + 0.004, z], [0.18, 0.18, 1], [Math.PI / 2, 0, 0]);
  kit.shape(PEA, 'glow', lit(0xffe9c4, 2), [x, y, z], [0.07, 0.07, 0.07]);
}

export function baconStall(kit: StreetKit, sign: UvRect, [x, y, z]: Point, yaw: number) {
  const { w, back, front, roof } = STALL;
  const [middle, deep] = [(back + front) / 2, front - back];
  kit.at(x, y, z, yaw, () => {
    for (const side of SIDES) {
      for (const pz of [back + 0.05, front - 0.05])
        kit.box('solid', WOOD, [side * (w / 2 - 0.08), 0, pz], [0.1, roof, 0.1]);
      kit.box('solid', RED, [side * (w / 2 - 0.08), 0.06, middle], [0.05, 0.94, deep - 0.2]);
      kit.box('solid', CREAM, [side * (w / 2 - 0.08), 1, middle], [0.1, 0.05, deep - 0.2]);
    }
    kit.box('solid', RED, [0, 0.05, back + 0.02], [w - 0.26, roof - 0.05, 0.04]);
    kit.box('solid', 0xe9d3a6, [0, 0.05, back + 0.06], [w - 0.26, roof - 0.05, 0.04]);
    kit.at(0, 0, back, Math.PI, () => {
      for (let i = 0; i < 7; i++) kit.relief('solid', CLARET, [(i - 3) * 0.54, 0.05, 0], [0.05, roof - 0.05, 0.03]);
      kit.slab('solid', CREAM, [0, 1.62, 0.045], [w - 0.7, 0.66, 0.03]);
      kit.pane(sign, 0, 1.35, 0.064, w - 0.8, 0.54);
    });
    kit.box('solid', WOOD, [0, 2.02, back + 0.2], [w - 0.4, 0.04, 0.24]);
    for (let i = 0; i < (kit.fine ? 11 : 0); i++) {
      const at: Point = [-1.5 + i * 0.3, 2.06, back + 0.2];
      if (i % 3 === 2) kit.shape(BOTTLE, 'solid', 0xc7462e, at, [0.045, 0.24, 0.045]);
      else kit.shape(JAR, 'solid', 0xf2c33c, at, [0.075, 0.17, 0.075]);
    }

    kit.box('solid', RED, [0, 0, -0.1], [w - 0.3, 0.98, 0.9]);
    kit.box('solid', 0xf4ead6, [0, 0.98, -0.1], [w - 0.28, 0.05, 1.04]);
    kit.slab('solid', CREAM, [0, 0.55, 0.36], [w - 0.7, 0.66, 0.03]);
    kit.pane(sign, 0, 0.28, 0.38, w - 0.8, 0.54);
    griddle(kit, [-0.9, 1.03, -0.16]);
    kit.box('solid', WOOD, [0.62, 1.03, -0.02], [1.3, 0.03, 0.56]);
    for (const side of [-1, 0, 1]) baconBun(kit, [0.62 + side * 0.42, 1.06, -0.02], 0.165);
    for (const [i, tone] of [0xf2c33c, 0xc7462e].entries())
      kit.shape(BOTTLE, 'solid', tone, [1.42 + i * 0.11, 1.03, 0.08], [0.042, 0.23, 0.042]);

    for (const at of [-0.9, 0.7]) lamp(kit, at, -0.15);
    kit.box('solid', 0xd9c39a, [0, roof, middle], [w + 0.12, 0.07, deep + 0.12]);
    awning(kit);
    kit.box('solid', WOOD, [0, roof + 0.07, middle], [1.9, 0.06, 1.3]);
    baconBun(kit, [0, roof + 0.13, middle], 0.74);
  });
}

/** The bun on show, and somebody who has come about it. */
export function showpiece(kit: StreetKit, sign: UvRect, [x, y, z]: Point) {
  kit.at(x, y, z, 0, () => {
    kit.post('solid', 0x7d1f26, [0, 0, 0], 2.1, 0.12);
    kit.box('solid', 0xf2e6c8, [0, 0.12, 0], [2.7, 0.95, 1.7], 0xb3262a);
    kit.pane(sign, 0, 0.24, 0.87, 2.4, 0.72);
    baconBun(kit, [0, 1.07, 0], 1.12);
    rocco(kit, [1.75, 0.12, 0.75], { size: 1.35, yaw: -0.7 });
    kit.at(1.44, 0.6, 1.16, -0.7, () => baconBun(kit, [0, 0, 0], 0.16));
  });
}
