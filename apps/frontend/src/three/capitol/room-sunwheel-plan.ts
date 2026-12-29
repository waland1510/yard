import * as THREE from 'three';
import type { Point } from '../street-kit';

export const CAR = { z: -1.12, floor: 0.6, half: 0.58, deep: 0.62 };
export const WHEEL = { x: 0.82, y: 0.62, radius: 0.62 };
export const REACH = 2.2;
export const FLUTES = 9;
export const HORSES = [
  { x: 0.5, z: 1.14, prancing: false, phase: 0.2 },
  { x: -0.5, z: 1.2, prancing: true, phase: 0.75 },
];

export const FLOOR = 0.655;
export const STEPS = [
  { y: 0.43, z0: -1.93, z1: -1.69 },
  { y: 0.215, z0: -2.17, z1: -1.93 },
];
export const PERCH = { seat: 1.0, z: -0.14, feet: 0.56 };
const RAIL = { y: 1.53, half: 0.53, deep: 0.655 };
export const WALL = { half: 0.5, deep: 0.6 };
export const HINGE: Point = [0.46, 1.45, -1.53];

export function shell(turn: number, up: number, inset = 0): Point {
  const flute = Math.abs(Math.cos((turn / REACH) * FLUTES * (Math.PI / 2)));
  const side = Math.abs(turn) / REACH;
  const tall = 0.98 - 0.5 * side * side + 0.09 * flute;
  const flare = 0.86 + 0.2 * up ** 1.4 + 0.035 * flute * up - inset;
  return [
    Math.sin(turn) * CAR.half * flare,
    CAR.floor + tall * up,
    CAR.z + Math.cos(turn) * CAR.deep * flare + 0.1 * up * up * Math.cos(turn),
  ];
}

export const grip = (turn: number, inset = 0): Point => [
  Math.sin(turn) * (RAIL.half - inset),
  RAIL.y,
  CAR.z + Math.cos(turn) * (RAIL.deep - inset),
];

export function sheet(across: number, tall: number, at: (u: number, v: number) => Point): THREE.BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= across; i++) {
    for (let j = 0; j <= tall; j++) position.push(...at(i / across, j / tall));
    if (i === across) break;
    for (let j = 0; j < tall; j++) {
      const a = i * (tall + 1) + j;
      index.push(a, a + tall + 1, a + 1, a + 1, a + tall + 1, a + tall + 2);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

export function shellWall(fine: boolean, inset: number) {
  const [across, tall] = fine ? (inset ? [36, 2] : [54, 5]) : [27, 3];
  return sheet(across, tall, (u, v) => shell(-REACH + u * REACH * 2, v, inset));
}
