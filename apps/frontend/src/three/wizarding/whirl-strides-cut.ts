import * as THREE from 'three';
import type { Piece } from './whirl-shapes';
import { TONES, type Tone } from './whirl-strides-light';

export type Outline = readonly (readonly [x: number, y: number])[];

export const PRINT = {
  plain: 0,
  house: 1,
  tiles: 2,
  leaves: 3,
  fields: 4,
  street: 5,
  water: 6,
  stripes: 7,
  lit: 8,
  stones: 9,
  dial: 10,
} as const;
const MOVE = { still: 0, turns: 1, slides: 2, sways: 3, orbits: 4, reads: 5 } as const;

export interface Cut {
  tone: Tone;
  print?: keyof typeof PRINT;
  thick?: number;
  holes?: readonly Outline[];
  tilt?: number;
  yaw?: number;
  at?: readonly [x: number, y: number, z: number];
  size?: readonly [number, number];
  move?: { how: keyof typeof MOVE; round?: readonly [x: number, y: number, z: number]; rate: number };
}

export const CUT_CORNERS = { position: 3, normal: 3, uv: 2, dye: 4, size: 2, move: 4, how: 1 };

export const FLAT = Math.PI / 2;
export const THREAD = -1;
const THICK = 0.09;
const BOARD = 0.115;

export function cut(
  outline: Outline,
  { tone, print = 'plain', thick = THICK, holes = [], tilt = 0, yaw = 0, at = [0, 0, 0], size = [0, 0], move }: Cut
): Piece {
  const rings = [outline, ...holes].map((ring) => ring.map(([x, y]) => new THREE.Vector2(x, y)));
  const [round, ...inner] = rings;
  if (THREE.ShapeUtils.isClockWise(round)) round.reverse();
  for (const hole of inner) if (!THREE.ShapeUtils.isClockWise(hole)) hole.reverse();
  const faces = THREE.ShapeUtils.triangulateShape(round, inner);
  const points = rings.flat();

  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const edge: number[] = [];
  const index: number[] = [];
  const corner = (x: number, y: number, z: number, n: readonly [number, number, number], rim: number) => {
    position.push(x, y, z);
    normal.push(...n);
    uv.push(x, y);
    edge.push(rim);
  };
  const half = thick / 2;
  for (const side of thick > BOARD && tilt < FLAT ? ([1, -1] as const) : ([1] as const)) {
    const base = position.length / 3;
    for (const { x, y } of points) corner(x, y, side * half, [0, 0, side], 0);
    for (const [a, b, c] of faces) index.push(base + a, base + (side > 0 ? b : c), base + (side > 0 ? c : b));
  }
  for (const ring of rings) {
    ring.forEach((from, i) => {
      const to = ring[(i + 1) % ring.length];
      const long = from.distanceTo(to) || 1;
      const out = [(to.y - from.y) / long, (from.x - to.x) / long, 0] as const;
      const base = position.length / 3;
      for (const { x, y } of [from, to]) for (const z of [half, -half]) corner(x, y, z, out, 1);
      index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    });
  }

  const own = (at[0] * 0.377 + at[1] * 0.193 + at[2] * 0.731 + yaw * 0.31 + 90) % 1;
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const dyes = edge.flatMap((rim) => [TONES[tone], PRINT[print], rim, own]);
  shape.setAttribute('dye', new THREE.Float32BufferAttribute(dyes, 4));
  shape.setIndex(index);
  shape
    .rotateX(-tilt)
    .rotateY(yaw)
    .translate(...at);
  const [px, py, pz] = move?.round ?? at;
  return { shape, marks: { size, move: [px, py, pz, move?.rate ?? 0], how: [MOVE[move?.how ?? 'still']] } };
}
