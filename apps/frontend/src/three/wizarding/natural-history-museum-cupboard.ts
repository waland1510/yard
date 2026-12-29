import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { modelled } from '../modelled';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { inlaid } from '../wizard-lathe';
import { chain, padlock } from '../wizard-locks';

const [OAK, DEEP, PALE] = [0x9a6238, 0x6b4226, 0xb0764a];
const [BRASS, IRON, STEEL] = [0xc99542, 0x2a2830, 0x77747c];

const FOOT = inlaid(
  [
    [0, 0, DEEP],
    [0.05, 0, DEEP],
    [0.08, 0.04, OAK],
    [0.07, 0.09, DEEP],
    [0.05, 0.1, DEEP],
  ],
  10
);
const FINIAL = inlaid(
  [
    [0.07, 0, DEEP],
    [0.075, 0.03, OAK],
    [0.03, 0.05, DEEP],
    [0.055, 0.1, PALE],
    [0.05, 0.14, OAK],
    [0.012, 0.19, DEEP],
    [0, 0.2, PALE],
  ],
  12
);

const board = (kit: StreetKit, colour: number, at: Point, [w, h, d]: Point, edge = 0.012) =>
  kit.shape(bevelled(w, h, d, edge), 'solid', colour, at, WHOLE);

function door(kit: StreetKit, side: number) {
  const x = side * 0.31;
  board(kit, OAK, [x, 0.62, 0.395], [0.56, 0.84, 0.05]);
  board(kit, DEEP, [x, 0.62, 0.418], [0.4, 0.64, 0.02]);
  board(kit, PALE, [x, 0.62, 0.432], [0.33, 0.56, 0.03], 0.02);
  for (const [dx, y, w, h] of [
    [0, 1.12, 0.58, 0.12],
    [0, 2.13, 0.58, 0.12],
    [-0.255, 1.62, 0.06, 0.96],
    [0.255, 1.62, 0.06, 0.96],
  ])
    board(kit, OAK, [x + dx, y, 0.4], [w, h, 0.055]);
  kit.slab('solid', 0x0a080c, [x, 1.62, 0.36], [0.46, 0.92, 0.01]);
  for (let i = -1; i <= 1; i++) {
    kit.post('solid', IRON, [x + i * 0.125, 1.16, 0.41], 0.016, 0.93);
    kit.bud('solid', IRON, [x + i * 0.125, 1.62, 0.41], 0.03, 0.4);
  }
  kit.slab('solid', IRON, [x, 1.62, 0.412], [0.46, 0.022, 0.018]);
  for (const y of [0.4, 0.86, 1.95]) {
    kit.slab('solid', IRON, [side * 0.47, y, 0.436], [0.24, 0.05, 0.012]);
    kit.ball('solid', IRON, [side * 0.35, y, 0.438], [0.034, 0.034, 0.01]);
  }
  kit.ball('solid', BRASS, [side * 0.07, 0.86, 0.46], [0.03, 0.03, 0.03]);
}

function wound(left: number, right: number) {
  const [x, front, back] = [0.71, 0.482, -0.49];
  const corners: readonly Point[] = [
    [-x, left, front],
    [x, right, front],
    [x, right, back],
    [-x, left, back],
  ];
  return corners.flatMap((corner, i) => {
    const [from, to] = [corner, corners[(i + 1) % 4]].map((at) => new THREE.Vector3(...at));
    return [0.05, 0.35, 0.65, 0.95].map((share) => from.clone().lerp(to, share));
  });
}

export const cupboardShape = (near: boolean) =>
  modelled((kit) => {
    for (const x of [-0.6, 0.6]) for (const z of [-0.36, 0.36]) kit.shape(FOOT, 'solid', 0xffffff, [x, 0, z], WHOLE);
    board(kit, DEEP, [0, 0.14, 0], [1.42, 0.12, 0.92], 0.02);
    board(kit, OAK, [0, 1.2, -0.02], [1.28, 2.06, 0.74]);
    board(kit, DEEP, [0, 2.25, 0], [1.4, 0.06, 0.88], 0.02);
    board(kit, OAK, [0, 2.31, 0], [1.48, 0.07, 0.95], 0.024);
    board(kit, DEEP, [0, 2.39, 0], [1.24, 0.1, 0.76], 0.024);
    board(kit, OAK, [0, 2.47, 0], [0.9, 0.07, 0.56], 0.024);
    for (const x of [-0.62, 0.62]) kit.shape(FINIAL, 'solid', 0xffffff, [x, 2.34, 0.36], WHOLE);
    for (const side of [-1, 1]) {
      door(kit, side);
      board(kit, DEEP, [side * 0.61, 1.2, 0.36], [0.08, 2.04, 0.08], 0.02);
      for (const [y, tall] of [
        [0.68, 0.72],
        [1.64, 0.9],
      ]) {
        board(kit, DEEP, [side * 0.642, y, -0.03], [0.014, tall, 0.54], 0.005);
        board(kit, PALE, [side * 0.65, y, -0.03], [0.03, tall - 0.1, 0.44], 0.013);
      }
    }
    for (let i = 0; i < 5; i++)
      board(kit, darker(OAK, 0.86 + (i % 2) * 0.12).getHex(), [-0.5 + i * 0.25, 1.2, -0.4], [0.235, 2.02, 0.03], 0.006);
    for (const y of [0.5, 1.9]) board(kit, DEEP, [0, y, -0.425], [1.24, 0.11, 0.03], 0.008);
    for (const [low, high] of [
      [0.5, 1.72],
      [1.72, 0.5],
    ])
      chain(kit, wound(low, high), { size: 0.044, colour: STEEL, near, closed: true });
    padlock(kit, [0, 1.05, 0.55], 0.21);
  });
