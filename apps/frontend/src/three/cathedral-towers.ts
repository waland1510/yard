import * as THREE from 'three';
import { cathedralColumn } from './cathedral-finish';
import { dressing, type Masonry } from './cathedral-front';
import { cutWall } from './classical-parts';
import type { Hole } from './front-shapes';
import { lathed } from './lathe';

const WALL = 0xd2c5b0;
const Z = -32.87;

export function cathedralTowers({ details, finish, art, fine, walls, opening }: Masonry) {
  const { glass, dial } = art;
  const { block, round } = details;
  const { stone, marble, shade, recess, bronze, gold, lead, sphere, urn } = finish;
  const circle = new THREE.CircleGeometry(1, 48);
  const cupola = lathed(
    [
      [0, 0],
      [1.95, 0],
      [1.88, 0.2],
      [1.45, 0.58],
      [1.12, 1.32],
      [0.66, 1.57],
      [0.42, 2.07],
      [0, 2.17],
    ],
    24
  );
  const bell = lathed(
    [
      [0, 0],
      [0.88, 0],
      [0.92, 0.14],
      [0.69, 0.32],
      [0.55, 0.91],
      [0.37, 1.09],
      [0, 1.14],
    ],
    24
  );
  const dress = dressing(details, finish, glass, walls);
  const holes: Hole[] = [
    { x: 0, y: 2.06, w: 2.1, h: 4.1, arched: true },
    { x: 0, y: 8.3, w: 1.66, h: 2.7, arched: true },
  ];
  const front = cutWall(5.97, 12.34, 0.6, holes);
  for (const side of [-1, 1]) {
    const x = side * 12.49;
    if (fine) {
      walls.box(WALL, [x, 6.17, Z - 0.3], [5.97, 12.34, 5.22]);
      walls.add(front.clone(), WALL, [x, 0, -30.56]);
      for (const hole of holes) dress({ ...hole, x }, -29.96, -30.5);
      walls.box(WALL, [x, 13.69, Z], [4.32, 3.29, 4.12]);
    } else {
      block(stone, x, 6.17, Z, 5.97, 12.34, 5.82);
      opening(x, 2.06, -29.87, 2.47, 4.16, glass);
      opening(x, 8.25, -29.87, 1.93, 2.6, glass);
      block(stone, x, 13.69, Z, 4.32, 3.29, 4.12);
    }
    for (const [low, high, out] of [
      [0, 0.32, 0.2],
      [0.32, 1.19, 0.12],
      [1.19, 1.35, 0.21],
    ])
      block(high > 1.2 ? marble : stone, x, (low + high) / 2, Z + 0.13, 5.97 + out * 2, high - low, 6.08 + out * 2);
    for (const level of [7.08, 7.62, 11.63, 12.11]) block(marble, x, level, Z, 6.47, 0.29, 6.4);
    for (const dx of [-2.58, -1.96, 1.96, 2.58]) {
      block(marble, x + dx, 6.5, -29.86, 0.37, 10.37, 0.38);
      if (fine) for (const y of [6.62, 11.18]) block(marble, x + dx, y, -29.82, 0.5, 0.42, 0.46);
    }
    for (const dx of [-2.6, 2.6]) block(marble, x + dx, 12.26, -30.2, 0.95, 1.7, 0.95, 0, urn);
    block(recess, x, 13.83, Z + 2.1, 1.55, 1.55, 1, 0, circle);
    block(gold, x, 13.83, Z + 2.16, 1.38, 1.38, 1, 0, circle);
    if (side === 1) block(dial, x, 13.83, Z + 2.22, 1.26, 1.26, 1, 0, circle);
    else {
      block(recess, x, 13.83, Z + 2.22, 1.26, 1.26, 1, 0, circle);
      for (let i = 0; i < 9; i++) {
        const y = (i - 4) * 0.27;
        block(shade, x, 13.83 + y, Z + 2.26, 2 * Math.sqrt(1.53 - y * y), 0.105, 0.12);
      }
    }
    for (const height of [15.39, 15.74, 18.53, 18.84]) block(marble, x, height, Z, 4.87, 0.25, 4.71);
    for (const dx of [-1.99, -1.42, 1.42, 1.99]) {
      block(marble, x + dx, 13.74, Z + 2.04, 0.24, 3.22, 0.5);
      for (const dz of [-1.59, 1.59]) cathedralColumn(details, finish, [x + dx, 15.82, Z + dz], 0.212, 2.62, fine);
    }
    block(bronze, x, 17.94, Z, 0.14, 1.19, 0.14, 0, round);
    block(gold, x, 16.62, Z, 1, 1, 1, 0, bell);
    block(bronze, x, 16.45, Z, 0.2, 0.22, 0.2, 0, sphere);
    block(lead, x, 18.97, Z, 1, 1, 1, 0, cupola);
    block(marble, x, 20.95, Z, 0.5, 0.2, 0.5, 0, round);
    for (const dx of [-1.98, 1.98]) block(marble, x + dx, 18.96, Z + 1.87, 0.8, 1.35, 0.8, 0, urn);
    block(gold, x, 21.5, Z, 0.36, 0.52, 0.36, 0, sphere);
    block(gold, x, 22.12, Z, 0.13, 0.34, 0.13, 0, sphere);
  }
  front.dispose();
}
