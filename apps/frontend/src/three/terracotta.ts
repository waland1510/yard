import * as THREE from 'three';
import type { Skin } from './front-shapes';
import { type Shade, type StreetKit, shade } from './street-kit';

export const BUFF = 0xc39a6e;
export const PALE = 0xd9bd92;
export const BLUE = 0x74818c;
export const RUST = 0x9a5a3a;
export const PLINTH = 0x39434d;

export const TERRACOTTA_TILE = 2.2;
const BAND = 1.24;
const THIN = 0.24;

const wedges = new Map<string, THREE.BufferGeometry>();

function voussoirs(count: number, inner: number, first: number): THREE.BufferGeometry {
  const key = `${count}:${inner}:${first}`;
  const known = wedges.get(key);
  if (known) return known;
  const [position, normal, uv]: [number[], number[], number[]] = [[], [], []];
  const quad = (corners: readonly (readonly [number, number, number])[], facing: readonly [number, number, number]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[i]);
      normal.push(...facing);
      uv.push(corners[i][0], corners[i][1]);
    }
  };
  for (let i = first; i < count; i += 2) {
    const [a, b] = [(i / count) * Math.PI, ((i + 1) / count) * Math.PI];
    const [ax, ay, bx, by] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    quad(
      [
        [ax * inner, ay * inner, 1],
        [ax, ay, 1],
        [bx, by, 1],
        [bx * inner, by * inner, 1],
      ],
      [0, 0, 1]
    );
    quad(
      [
        [bx * inner, by * inner, 1],
        [bx * inner, by * inner, 0],
        [ax * inner, ay * inner, 0],
        [ax * inner, ay * inner, 1],
      ],
      [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0]
    );
    quad(
      [
        [ax, ay, 1],
        [ax, ay, 0],
        [bx, by, 0],
        [bx, by, 1],
      ],
      [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0]
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(Array.from({ length: position.length / 3 }, (_, i) => i));
  wedges.set(key, geometry);
  return geometry;
}

interface Ring {
  x: number;
  spring: number;
  radius: number;
  thick: number;
  z: number;
  out: number;
  stones: number;
}

export function stripedRing(kit: StreetKit, { x, spring, radius, thick, z, out, stones }: Ring, pale: Shade = PALE) {
  const inner = Math.round((1 - thick / radius) * 100) / 100;
  for (const [first, tone] of [
    [0, pale],
    [1, BLUE],
  ] as const)
    kit.shape(voussoirs(stones, inner, first), 'solid', tone, [x, spring, z], [radius, radius, out]);
}

export function stripedSkin(kit: StreetKit, z = 0, from = 0, base: Shade = BUFF): Skin {
  const buff = shade(base);
  const deep = shade(base).clone().multiplyScalar(0.93);
  const blue = shade(BLUE);
  return (x0, y0, x1, y1) => {
    for (let y = y0; y < y1 - 1e-4; ) {
      const level = y + from;
      const course = Math.floor(level / BAND + 1e-5);
      const into = level - course * BAND;
      const thin = into >= BAND - THIN - 1e-5;
      const next = Math.min(y1, y + (thin ? BAND : BAND - THIN) - into);
      const tone = thin ? blue : course % 2 ? deep : buff;
      kit.sheet('wall', tone, [x0, y, z], [x1 - x0, 0, 0], [0, next - y, 0], tone, [
        x0 / TERRACOTTA_TILE,
        level / TERRACOTTA_TILE,
        x1 / TERRACOTTA_TILE,
        (next + from) / TERRACOTTA_TILE,
      ]);
      y = next;
    }
  };
}

export function colonnette(
  kit: StreetKit,
  [x, y, z]: readonly [number, number, number],
  height: number,
  radius: number,
  tone: Shade = PALE
) {
  const wide = radius * 3;
  kit.box('solid', BLUE, [x, y, z], [wide * 1.1, radius * 1.2, wide * 1.1]);
  kit.box('solid', tone, [x, y + radius * 1.2, z], [wide * 0.9, radius, wide * 0.9]);
  kit.post('solid', tone, [x, y + radius * 2.2, z], radius, height - radius * 5.6);
  if (height > 3.4) kit.post('solid', BLUE, [x, y + height * 0.5, z], radius * 1.24, radius * 1.4);
  kit.post('solid', RUST, [x, y + height - radius * 3.6, z], radius * 1.18, radius * 0.7);
  kit.slab('solid', tone, [x, y + height - radius * 2, z], [wide * 0.94, radius * 2.2, wide * 0.94]);
  kit.slab(
    'solid',
    shade(tone).clone().multiplyScalar(1.08),
    [x, y + height - radius * 0.45, z],
    [wide * 1.3, radius * 0.9, wide * 1.3]
  );
}
