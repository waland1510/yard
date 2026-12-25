import * as THREE from 'three';
import type { CityLook, CityShape } from '../city-look';
import { makeRng, pickFloat, pickFrom } from '../rng';

type Corner = readonly [number, number, number];

/** The numbers that the shader in aerial-paint.ts tests for. */
const FACE = { front: 0, back: 1, roof: 2, plaster: 3, glass: 5, garden: 7 } as const;
const HOUSE = 0.23;

class Doll {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly faces: number[] = [];
  private readonly index: number[] = [];

  /** Counter-clockwise from its lower left corner. Roof colours and windows are counted from `origin`. */
  quad(corners: readonly [Corner, Corner, Corner, Corner], kind: number, origin: Corner = corners[0]) {
    const [a, b, , d] = corners.map((at) => new THREE.Vector3(...at));
    const along = b.clone().sub(a);
    const normal = along.clone().cross(d.clone().sub(a)).normalize();
    along.normalize();
    const lies = Math.abs(normal.y) > 0.9;
    const up = new THREE.Vector3().crossVectors(normal, along);
    const base = this.positions.length / 3;
    const start = new THREE.Vector3(...origin);
    for (const at of corners) {
      const away = new THREE.Vector3(...at).sub(start);
      this.positions.push(...at);
      this.normals.push(normal.x, normal.y, normal.z);
      this.faces.push(away.dot(along), lies ? away.dot(up) : at[1], kind);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  flat(l: number, r: number, n: number, f: number, y: number, kind: number, from = l) {
    this.quad(
      [
        [l, y, n],
        [r, y, n],
        [r, y, f],
        [l, y, f],
      ],
      kind,
      [from, y, n]
    );
  }

  box(
    [l, r]: readonly [number, number],
    [f, n]: readonly [number, number],
    [y, u]: readonly [number, number],
    from = l
  ) {
    const wall = (a: readonly [number, number], b: readonly [number, number], kind: number, origin?: Corner) =>
      this.quad(
        [
          [a[0], y, a[1]],
          [b[0], y, b[1]],
          [b[0], u, b[1]],
          [a[0], u, a[1]],
        ],
        kind,
        origin
      );
    wall([l, n], [r, n], FACE.front, [from, y, n]);
    wall([r, f], [l, f], FACE.back);
    wall([r, n], [r, f], FACE.plaster);
    wall([l, f], [l, n], FACE.plaster);
    this.flat(l, r, n, f, u, FACE.roof, from);
  }

  /** A pyramid, or with many sides a cone, cut off where `shrink` says. */
  turret([x, y, z]: Corner, radius: number, tall: number, sides: number, shrink: number, kind: number) {
    const ring = (i: number, k: number, h: number): Corner => {
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      return [x + Math.sin(angle) * radius * k, h, z + Math.cos(angle) * radius * k];
    };
    for (let i = 0; i < sides; i++)
      this.quad([ring(i, 1, y), ring(i + 1, 1, y), ring(i + 1, shrink, y + tall), ring(i, shrink, y + tall)], kind);
  }

  dome(at: Corner, radius: number, tall: number, sides: number) {
    const [x, y, z] = at;
    this.turret([x, y, z], radius, tall * 0.62, sides, 0.8, FACE.plaster);
    this.turret([x, y + tall * 0.62, z], radius * 0.8, tall * 0.38, sides, 0.02, FACE.plaster);
  }

  awning(l: number, r: number, n: number, y: number, from = l) {
    this.quad(
      [
        [l, y - 0.1, n + 0.07],
        [r, y - 0.1, n + 0.07],
        [r, y, n - 0.01],
        [l, y, n - 0.01],
      ],
      FACE.roof,
      [from, y - 0.1, n + 0.07]
    );
  }

  geometry() {
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    made.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    made.setAttribute('face', new THREE.Float32BufferAttribute(this.faces, 3));
    made.setIndex(this.index);
    return made;
  }
}

function yard(doll: Doll, wide: number, deep: number) {
  const [l, r, n, f] = [-wide / 2 - 0.1, wide / 2 + 0.1, deep / 2, -deep / 2];
  doll.flat(l, r, n + 0.17, n - 0.02, 0.05, FACE.plaster);
  doll.flat(l, r, f + 0.02, f - 0.21, 0.05, FACE.garden);
}

/** Town houses that climb up and down like piano keys. */
function crescent(wide: number, deep: number, seed: number): CityShape {
  const rng = makeRng(seed);
  const doll = new Doll();
  const [left, n, f] = [-wide / 2, deep / 2, -deep / 2];
  const count = Math.round(wide / HOUSE);
  for (let i = 0; i < count; ) {
    const run = Math.min(count - i, rng() < 0.45 ? 2 : 1);
    const [l, r] = [left + (i / count) * wide, left + ((i + run) / count) * wide];
    const tall = pickFrom(rng, [0.84, 1, 1.16, 1.3]);
    const set = rng() < 0.4 ? 0.05 : 0;
    doll.box([l, r], [f, n - set], [0, tall], left);
    const crown = rng();
    if (crown < 0.3) doll.dome([(l + r) / 2, tall, 0], 0.085, 0.3, 6);
    else if (crown < 0.62) doll.turret([(l + r) / 2, tall, 0], 0.15, 0.32, 4, 0.04, FACE.roof);
    i += run;
  }
  doll.awning(left + wide * 0.06, -left - wide * 0.06, n, 0.42, left);
  yard(doll, wide, deep);
  return { geometry: doll.geometry(), wide, deep };
}

/** White-walled villas with a terrace on the first floor and a garden of their own. */
function villas(wide: number, deep: number, count: number, seed: number): CityShape {
  const rng = makeRng(seed);
  const doll = new Doll();
  const [n, f, plot] = [deep / 2, -deep / 2, wide / count];
  for (let i = 0; i < count; i++) {
    const l = -wide / 2 + plot * i + plot * 0.08;
    const r = l + plot * 0.84;
    const split = l + (r - l) * pickFloat(rng, 0.4, 0.62);
    const mirrored = rng() < 0.5;
    doll.box([l, r], [f, n], [0, 0.72], -wide / 2);
    doll.box(mirrored ? [split, r] : [l, split], [f, n - 0.09], [0.72, 1.24], -wide / 2);
    const [a, b] = mirrored ? [l, split] : [split, r];
    doll.flat(a + 0.03, b - 0.03, n - 0.05, f + 0.05, 0.75, FACE.garden, a - HOUSE * i * 1.7);
    if (rng() < 0.5) doll.dome([mirrored ? (split + r) / 2 : (l + split) / 2, 1.24, -0.04], 0.09, 0.34, 6);
  }
  yard(doll, wide, deep);
  return { geometry: doll.geometry(), wide, deep };
}

/** A seafront hotel: rounded shoulders, a tall fin in the middle, sunshades below. */
function hotel(wide: number, deep: number, seed: number): CityShape {
  const rng = makeRng(seed);
  const doll = new Doll();
  const [l, r, n, f] = [-wide / 2, wide / 2, deep / 2, -deep / 2];
  const middle = wide > 1 ? [-0.2, 0.2] : rng() < 0.5 ? [l, l + 0.3] : [r - 0.3, r];
  doll.box([l, r], [f, n], [0, 0.82], l);
  doll.box([l + 0.08, r - 0.08], [f + 0.03, n - 0.1], [0.82, 1.02], l);
  doll.box([middle[0], middle[1]], [f + 0.08, n + 0.015], [0.82, 1.24], l);
  const heart = (middle[0] + middle[1]) / 2;
  if (seed % 2) doll.dome([heart, 1.24, 0], 0.13, 0.32, 8);
  else doll.turret([heart, 1.24, 0], 0.16, 0.36, 4, 0.04, FACE.roof);
  if (wide > 1.4)
    for (const x of [l + 0.13, r - 0.13]) {
      doll.turret([x, 0, n - 0.06], 0.13, 1.08, 8, 1, FACE.front);
      doll.dome([x, 1.08, n - 0.06], 0.14, 0.26, 8);
    }
  doll.awning(l + 0.06, r - 0.06, n, 0.3, l);
  return { geometry: doll.geometry(), wide, deep };
}

/** Two wings round a court. */
function palazzo(seed: number): CityShape {
  const doll = new Doll();
  doll.box([-0.5, 0.5], [-0.5, -0.12], [0, 1]);
  doll.box([-0.5, -0.24], [-0.12, 0.5], [0, 0.7]);
  doll.box([0.24, 0.5], [-0.12, 0.5], [0, 0.7]);
  doll.box([-0.16, 0.16], [-0.42, -0.2], [1, 1.24]);
  doll.flat(-0.24, 0.24, 0.5, -0.12, 0.05, FACE.garden, -0.24 - seed * HOUSE);
  if (seed % 2) for (const x of [-0.37, 0.37]) doll.dome([x, 0.7, 0.36], 0.1, 0.24, 8);
  else doll.dome([0, 1.24, -0.31], 0.14, 0.3, 8);
  return { geometry: doll.geometry(), wide: 1, deep: 1 };
}

const TIERS = [
  [
    [0.5, 0, 0.34],
    [0.42, 0.34, 0.6],
    [0.33, 0.6, 0.8],
    [0.23, 0.8, 0.93],
  ],
  [
    [0.5, 0, 0.56],
    [0.38, 0.56, 0.86],
  ],
] as const;

/** Towers in tiers, like the stand for a tall cake. */
function tiered(seed: number): CityShape {
  const doll = new Doll();
  const sides = seed ? 10 : 4;
  const swell = seed ? 1 : Math.SQRT2;
  let head = 0;
  let last = 0.5;
  for (const [half, from, to] of TIERS[seed]) {
    doll.turret([0, from, 0], half * swell, to - from, sides, 0.97, seed ? FACE.glass : FACE.front);
    doll.turret([0, to, 0], half * swell * 1.04, 0.012, sides, 0.01, FACE.roof);
    [head, last] = [to, half];
  }
  doll.dome([0, head, 0], last * 0.72, 0.09, 8);
  doll.turret([0, head + 0.08, 0], 0.03, 0.12, 4, 0.1, FACE.plaster);
  return { geometry: doll.geometry(), wide: 1, deep: 1 };
}

export const dreamHouses: NonNullable<CityLook['houses']> = () => ({
  rows: [crescent(2.3, 0.36, 5), crescent(2.3, 0.36, 12), villas(2.3, 0.36, 3, 3), villas(0.7, 0.36, 1, 8)],
  frontages: [hotel(0.62, 0.44, 1), hotel(0.95, 0.44, 2), hotel(1.25, 0.44, 3), hotel(1.6, 0.44, 4)],
  blocks: [palazzo(1), palazzo(2)],
  towers: [tiered(0), tiered(1)],
});
