import * as THREE from 'three';
import type { Ashlar } from './ashlar';
import { balustrade, type CathedralFinish, cathedralColumn, type Details } from './cathedral-finish';
import { archFrame, cutWall, stoneHorse } from './classical-parts';
import type { Hole } from './front-shapes';

interface CathedralArt {
  glass: THREE.Material;
  lettering: THREE.Material;
  dial: THREE.Material;
}

export interface Masonry {
  details: Details;
  finish: CathedralFinish;
  art: CathedralArt;
  fine: boolean;
  walls: Ashlar;
  opening: Opening;
}

export type Opening = (x: number, y: number, z: number, w: number, h: number, material: THREE.Material) => void;

export function flatOpening({ block }: Details, { marble, stone, recess }: CathedralFinish): Opening {
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(-0.5, 1.5);
  arch.absarc(0, 1.5, 0.5, Math.PI, 0, true);
  arch.lineTo(0.5, 0);
  const arched = new THREE.ShapeGeometry(arch);
  const uv = arched.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) * 0.5);
  return (x, y, z, w, h, material) => {
    block(marble, x, y - 0.08, z, w + 0.4, h * 0.5 + 0.14, 1, 0, arched);
    block(recess, x, y, z + 0.04, w, h * 0.5, 1, 0, arched);
    block(material, x, y + 0.13, z + 0.09, w * 0.79, h * 0.446, 1, 0, arched);
    block(stone, x, y, z, w + 0.54, 0.17, 0.48);
  };
}

const PORCH = [-6.4, -3.2, 0, 3.2, 6.4] as const;
const LOWER = [1.26, 2.15, 4.38, 5.27, 7.5, 8.39] as const;
const UPPER = [1.26, 2.15, 4.38, 5.27] as const;
const [HALF, PEDIMENT] = [6.35, 11.62];
const RISE = 2.55;
const WALL = 0xd2c5b0;

export function dressing(
  { block }: Details,
  { marble, stone }: CathedralFinish,
  glass: THREE.Material,
  walls: Ashlar
): (hole: Hole, face: number, back: number) => void {
  const pane = new THREE.PlaneGeometry();
  return ({ x, y, w, h }, face, back) => {
    walls.add(archFrame(w, h, 0.24, 0.2), 0xe2d6c2, [x, y, face - 0.04]);
    block(stone, x, y + h + 0.1, face + 0.1, 0.36, 0.52, 0.34);
    block(marble, x, y - 0.1, face + 0.1, w + 0.7, 0.2, 0.42);
    block(glass, x, y + h / 2, back, w, h, 1, 0, pane);
  };
}

function doorway({ block, cube }: Details, { bronze, recess, gold, marble }: CathedralFinish, x: number, z: number) {
  block(bronze, x, 3.11, z, 1.98, 2.98, 0.16);
  block(marble, x, 4.68, z + 0.05, 2.02, 0.17, 0.3);
  for (const dx of [-0.48, 0.48]) {
    for (const [y, h] of [
      [2.12, 0.72],
      [3.02, 0.78],
      [4, 0.86],
    ]) {
      block(recess, x + dx, y, z + 0.075, 0.68, h, 0.05, 0, cube);
      block(bronze, x + dx, y, z + 0.1, 0.5, h - 0.2, 0.06, 0, cube);
    }
    block(gold, x + dx * 0.2, 2.95, z + 0.14, 0.05, 0.34, 0.09);
  }
}

function porch({ details, finish, art, fine, walls, opening }: Masonry) {
  const { glass } = art;
  const { block } = details;
  const { stone, marble, shade, bronze, recess, gold } = finish;
  if (fine) {
    const foot = 0.99;
    const below = PORCH.map((x): Hole => ({ x, y: 1.68, w: 2.05, h: 4.62, arched: true }));
    const above = PORCH.map((x): Hole => ({ x, y: 8.05, w: 1.46, h: 2.5, arched: true }));
    const cuts = [...below, ...above].map((hole) => ({ ...hole, y: hole.y - foot }));
    walls.add(cutWall(20, 10.4, 0.75, cuts), WALL, [0, foot, -33.175]);
    const dress = dressing(details, finish, glass, walls);
    for (const hole of [...below, ...above]) dress(hole, -32.425, -32.94);
    for (const x of [-3.2, 3.2]) {
      block(stone, x, 2.25, -32.7, 2.05, 1.16, 0.6);
      block(marble, x, 2.86, -32.56, 2.4, 0.16, 0.6);
    }
    for (const x of [-6.4, 0, 6.4]) doorway(details, finish, x, -32.78);
    for (const side of [-1, 1]) {
      for (const x of [1.7, 4.82, 7.94]) {
        block(marble, side * x, 4.25, -32.36, 0.62, 5.2, 0.16);
        block(marble, side * x, 6.6, -32.33, 0.8, 0.5, 0.24);
        block(stone, side * x, 9.4, -32.36, 0.5, 3.4, 0.14);
      }
    }
    return;
  }
  block(shade, 0, 6.19, -32.8, 20, 10.4, 0.75);
  for (const x of PORCH) {
    opening(x, 1.68, -32.35, 2.25, 4.73, glass);
    if (Math.abs(x) === 3.2) {
      block(stone, x, 2.12, -32.13, 2.46, 1.15, 0.37);
      block(marble, x, 2.7, -32.07, 2.52, 0.17, 0.57);
    } else {
      block(bronze, x, 3.11, -32.18, 1.88, 2.98, 0.21);
      for (const dx of [-0.45, 0.45]) {
        block(recess, x + dx, 3.13, -32.06, 0.73, 2.67, 0.1);
        block(gold, x + dx * 0.44, 3, -31.97, 0.076, 0.48, 0.11);
      }
    }
    opening(x, 8.02, -32.34, 1.57, 2.51, glass);
  }
}

function tympanum({ block }: Details, { marble, stone, figures }: CathedralFinish) {
  const z = -29.36;
  const horse = stoneHorse();
  const room = (x: number) => RISE * (1 - Math.abs(x) / HALF) - 0.2;
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) * Math.PI) / 9.5;
    block(stone, Math.sin(a) * 0.62, 13.42 - Math.cos(a) * 0.62, z - 0.05, 0.05, 0.72, 0.07, 0, undefined, a);
  }
  for (const side of [-1, 1] as const) {
    block(marble, side * 1.72, 11.74, z, -side * 1.75, 1.42, 0.8, 0, horse);
    block(marble, side * 3.7, 11.74, z, -side * 1.15, 0.86, 0.7, 0, horse);
    for (const [x, tall, lean, turn] of [
      [0.5, 1.36, 0.1, side * 0.6],
      [0.95, 1.7, -0.12, 0.4],
      [2.75, 1.3, 0.34, -0.5],
      [3.3, 1.1, -0.2, side],
      [4.35, 0.72, 0.8, 0.3],
      [4.9, 0.5, 1.2, -0.6],
    ] as const) {
      const height = Math.min(tall, room(x));
      block(marble, side * x, 11.72, z, height, height, height * 0.8, turn, figures[1], -side * lean);
    }
  }
}

function pediment(group: THREE.Group, details: Details, finish: CathedralFinish) {
  const { block, cube } = details;
  const { stone, marble, figures } = finish;
  const triangle = new THREE.Shape();
  triangle.moveTo(-HALF, 0);
  triangle.lineTo(0, RISE);
  triangle.lineTo(HALF, 0);
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(triangle, { depth: 2, bevelEnabled: false }), stone);
  gable.position.set(0, PEDIMENT, -31.43);
  group.add(gable);
  const slope = Math.atan2(RISE, HALF);
  const run = Math.hypot(HALF, RISE) + 0.42;
  for (const side of [-1, 1]) {
    const roll = -side * slope;
    block(marble, side * (HALF / 2 + 0.1), PEDIMENT + RISE / 2 + 0.16, -30.72, run, 0.24, 3.5, 0, cube, roll);
    block(stone, side * (HALF / 2 + 0.05), PEDIMENT + RISE / 2 - 0.06, -29.36, run - 0.3, 0.16, 0.5, 0, cube, roll);
    const teeth = 15;
    for (let i = 0; i < teeth; i++) {
      const s = (i + 0.7) / teeth;
      block(stone, side * HALF * s, PEDIMENT + RISE * (1 - s) - 0.13, -29.24, 0.2, 0.16, 0.42, 0, cube, roll);
    }
    block(stone, side * 6.2, 12.28, -30.1, 0.7, 0.9, 0.7);
    block(marble, side * 6.2, 12.73, -30.1, 2.15, 2.15, 2.15, side * 0.35, figures[side > 0 ? 2 : 0]);
  }
  block(stone, 0, PEDIMENT + RISE + 0.5, -30.1, 0.84, 0.72, 0.84);
  block(marble, 0, PEDIMENT + RISE + 0.86, -30.1, 2.45, 2.45, 2.45, 0, figures[2]);
  tympanum(details, finish);
}

export function westFront(group: THREE.Group, masonry: Masonry) {
  const { details, finish, art, fine, walls } = masonry;
  const { block } = details;
  const { stone, marble } = finish;
  if (fine) walls.box(WALL, [0, 5.7, -40], [28, 11.4, 14]);
  else block(stone, 0, 5.7, -40, 28, 11.4, 14);
  for (let i = 0; i < 11; i++) {
    const [width, depth, z] = [22 - i * 0.17, 7.4 - i * 0.436, -28.7 - i * 0.218];
    block(i % 2 && !fine ? marble : stone, 0, 0.09 + i * 0.145, z, width, 0.158, depth);
    if (fine) block(marble, 0, 0.147 + i * 0.145, z + depth / 2 + 0.012, width + 0.03, 0.045, 0.05);
  }
  porch(masonry);
  for (const side of [-1, 1]) {
    for (const x of LOWER) cathedralColumn(details, finish, [x * side, 1.6, -29.9], 0.353, 5.44, fine);
    for (const x of UPPER) cathedralColumn(details, finish, [x * side, 7.81, -30.09], 0.276, 3.32, fine);
  }
  const teeth = (y: number, z: number, width: number, from: number) => {
    const count = Math.round((width - from) / 0.42);
    for (let i = 0; i < count; i++) {
      const x = from + ((i + 0.5) * (width - from)) / count;
      for (const side of [-1, 1]) block(stone, side * x, y - 0.2, z, 0.21, 0.21, 0.36);
    }
  };
  for (const y of [7.06, 7.77]) block(marble, 0, y, -31.22, 19.62, 0.24, 4.12);
  block(stone, 0, 7.42, -31.28, 19.2, 0.68, 3.7);
  block(art.lettering, 0, 7.42, -29.41, 11.6, 0.62, 1, 0, new THREE.PlaneGeometry());
  teeth(7.77, -29.35, 9.7, 6);
  for (const y of [11.16, 11.54]) {
    block(marble, 0, y, -31.32, HALF * 2 + 0.1, 0.24, 3.92);
    block(marble, 0, y, -32.4, 19.4, 0.24, 1.2);
  }
  block(stone, 0, 11.36, -31.42, HALF * 2 - 0.3, 0.32, 3.52);
  block(stone, 0, 11.36, -32.5, 19.2, 0.32, 1);
  teeth(11.54, -29.52, HALF, 0);
  if (fine) teeth(11.54, -31.88, 9.6, HALF);
  for (const side of [-1, 1]) {
    if (fine) {
      balustrade(details, finish, [side * 7.62, 7.88, -29.6], 3.8);
      balustrade(details, finish, [side * 8.05, 11.66, -32.3], 3.1);
    } else {
      block(marble, side * 7.62, 8.35, -29.6, 3.8, 0.94, 0.34);
      block(marble, side * 8.05, 12.13, -32.3, 3.1, 0.94, 0.34);
    }
  }
  pediment(group, details, finish);
}
