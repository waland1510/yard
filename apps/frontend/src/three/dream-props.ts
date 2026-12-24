import * as THREE from 'three';
import { bushInStreet } from './foliage';
import { CONE, DISC, DRUM, GORE, HALF_DRUM, part, RING } from './front-shapes';
import { lathed, type Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { palmTree } from './palm-tree';
import { makeRng, pickInt } from './rng';
import { BULB, type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';
import { crown } from './street-props';

type Rng = () => number;

export const CREAM = 0xfff3e6;
const BRASS = 0xd8ae62;
const LEAF = [0x7fb05e, 0x9ac470, 0x6a9c56];
const PETALS = [0xf08aa8, 0xffc2d2, 0xf6d27a, 0xffffff, 0xd48bd0];
export const BOUGAINVILLEA = [0xd94f92, 0xe871a8, 0xc23f86, 0xf08cb8, 0x6f9e58];

const CLOSE = 16;
const isClose = (kit: StreetKit, [x, y, z]: Point) => kit.world(x, y, z).length() < CLOSE;

const VASE_PROFILE: Profile = [
  [0.22, 0],
  [0.1, 0.12],
  [0.15, 0.24],
  [0.36, 0.44],
  [0.44, 0.68],
  [0, 0.64],
];
const VASE = lathed(VASE_PROFILE, 10);
const FAR_VASE = lathed(
  VASE_PROFILE.filter((_, i) => i !== 2),
  6
);

export function fringe(
  kit: StreetKit,
  cell: UvRect,
  [x, y, z]: Point,
  half: number,
  out: number,
  height: number,
  turns: number,
  colour: Shade = 0xffffff
) {
  const facets = 8;
  const at = (i: number) => {
    const angle = Math.PI * (i / facets - 0.5);
    return [x + Math.sin(angle) * half, z + Math.cos(angle) * out] as const;
  };
  for (let i = 0; i < facets; i++) {
    const [[x0, z0], [x1, z1]] = [at(i), at(i + 1)];
    const from = ((i * turns) / facets) % 1;
    const rect = part(cell, from, 0, Math.min(1, from + turns / facets), 1);
    kit.sheet('cutout', colour, [x0, y, z0], [x1 - x0, 0, z1 - z0], [0, height, 0], colour, rect);
  }
}

/** Its own run of numbers, so that a prop drawn in more detail does not shift what comes after it. */
const split = (rng: Rng) => makeRng(pickInt(rng, 1, 1_000_000));

function farBlooms(kit: StreetKit, rng: Rng, [x, y, z]: Point, [w, h, d]: Point) {
  const leaf = Math.min(h, d) * 1.1;
  bushInStreet(kit, rng, { size: [w, h, d], colours: LEAF, spray: 'broad', cards: 26, leaf }, [x, y, z]);
  bushInStreet(
    kit,
    rng,
    { size: [w * 0.9, h * 0.72, d * 0.9], colours: PETALS, spray: 'broad', cards: 22, leaf: leaf * 0.8 },
    [x, y + h * 0.34, z]
  );
}

export function vase(kit: StreetKit, rng: Rng, leaf: UvRect, [x, y, z]: Point, size: number, clay: Shade) {
  const own = split(rng);
  const close = isClose(kit, [x, y, z]);
  kit.shape(close ? VASE : FAR_VASE, 'trim', clay, [x, y, z], [size, size, size]);
  if (kit.fine && !close) {
    farBlooms(kit, own, [x, y + size * 0.95, z], [size * 0.5, size * 0.38, size * 0.42]);
    return;
  }
  crown(
    kit,
    own,
    leaf,
    [x, y + size * 0.9, z],
    [size * 0.42, size * 0.34, size * 0.42],
    kit.fine ? 9 : 5,
    size * 0.7,
    LEAF
  );
  crown(
    kit,
    own,
    leaf,
    [x, y + size * 1.02, z],
    [size * 0.36, size * 0.26, size * 0.36],
    kit.fine ? 7 : 3,
    size * 0.42,
    PETALS
  );
}

const GLOBE = new THREE.SphereGeometry(1, 12, 8);
const PLAIN_GLOBE = new THREE.SphereGeometry(1, 8, 5);
const CANOPY = new THREE.ConeGeometry(1, 1, 2, 1, true, 0, Math.PI / 4).translate(0, 0.5, 0);
const CANOPY_UNDER = CANOPY.clone();
CANOPY_UNDER.setIndex([...(CANOPY.index?.array ?? [])].reverse());
CANOPY_UNDER.attributes.normal.applyMatrix4(new THREE.Matrix4().makeScale(-1, -1, -1));

export function palm(kit: StreetKit, street: Rng, x: number, z: number, height: number) {
  palmTree(kit, split(street), x, z, height);
}

export function planter(kit: StreetKit, street: Rng, leaf: UvRect, x: number, z: number, width: number, box: Shade) {
  const rng = split(street);
  kit.box('solid', box, [x, 0.05, z], [width, 0.46, 0.42]);
  kit.box('trim', CREAM, [x, 0.5, z], [width + 0.06, 0.05, 0.48]);
  if (kit.fine && !isClose(kit, [x, 0, z])) {
    for (const side of [-1, 1]) farBlooms(kit, rng, [x + side * width * 0.26, 0.74, z], [width * 0.32, 0.27, 0.27]);
    return;
  }
  crown(kit, rng, leaf, [x, 0.72, z], [width * 0.52, 0.24, 0.26], kit.fine ? 16 : 8, 0.5, LEAF);
  crown(kit, rng, leaf, [x, 0.84, z + 0.03], [width * 0.5, 0.18, 0.26], kit.fine ? 14 : 6, 0.3, PETALS);
}

export function parasol(kit: StreetKit, x: number, z: number, reach: number, colours: readonly [number, number]) {
  kit.rod('solid', CREAM, [x, 0.05, z], [x, 2.62, z], 0.028);
  kit.shape(DRUM, 'solid', 0xd9cfc8, [x, 0.05, z], [0.24, 0.09, 0.24]);
  const drop = 0.42;
  for (let i = 0; i < 8; i++) {
    const colour = colours[i % 2];
    kit.shape(CANOPY, 'solid', colour, [x, 2.58 - drop, z], [reach, drop, reach], [0, (i * Math.PI) / 4, 0]);
    kit.shape(
      CANOPY_UNDER,
      'trim',
      tinted(colour, 0.6),
      [x, 2.57 - drop, z],
      [reach, drop, reach],
      [0, (i * Math.PI) / 4, 0]
    );
  }
  kit.shape(BULB, 'trim', BRASS, [x, 2.66, z], [0.05, 0.08, 0.05]);
}

export function bistro(kit: StreetKit, x: number, z: number, chair: Shade) {
  kit.post('solid', CREAM, [x, 0.05, z], 0.03, 0.7);
  kit.shape(DRUM, 'solid', CREAM, [x, 0.74, z], [0.36, 0.035, 0.36]);
  kit.shape(DISC, 'trim', 0xfffaf4, [x, 0.777, z], [0.36, 0.36, 1], [-Math.PI / 2, 0, 0]);
  if (kit.fine) {
    kit.shape(CONE, 'trim', 0xf4d8a0, [x + 0.1, 0.98, z + 0.05], [0.06, -0.2, 0.06]);
    kit.ball('trim', 0xf08aa8, [x + 0.1, 1, z + 0.05], [0.065, 0.06, 0.065]);
  }
  for (const side of [-1, 1]) {
    const cx = x + side * 0.62;
    kit.shape(DRUM, 'trim', chair, [cx, 0.46, z], [0.2, 0.04, 0.2]);
    kit.shape(DISC, 'trim', chair, [cx, 0.501, z], [0.2, 0.2, 1], [-Math.PI / 2, 0, 0]);
    if (!kit.fine) {
      kit.rod('trim', chair, [cx, 0.05, z], [cx, 0.46, z], 0.05);
      kit.box('trim', chair, [cx + side * 0.18, 0.5, z], [0.04, 0.42, 0.34]);
      continue;
    }
    kit.shape(RING, 'trim', chair, [cx + side * 0.18, 0.74, z], [0.18, 0.2, 0.18], [0, Math.PI / 2, 0]);
    for (const [dx, dz] of [
      [-0.13, -0.13],
      [0.13, -0.13],
      [-0.13, 0.13],
      [0.13, 0.13],
    ])
      kit.rod('trim', chair, [cx + dx * 1.2, 0.05, z + dz * 1.2], [cx + dx, 0.46, z + dz], 0.013);
  }
}

const BOARD = new THREE.SphereGeometry(1, 8, 8);

export function surfboards(kit: StreetKit, x: number, z: number) {
  for (const [i, [colour, stripe]] of (
    [
      [0xf4a6b8, 0xfffaf0],
      [0x9ed3cc, 0xf2c46a],
      [0xf8dfa0, 0xe57f9c],
    ] as const
  ).entries()) {
    const at = x + (i - 1) * 0.52;
    const tilt = (i - 1) * 0.05;
    kit.shape(BOARD, 'solid', colour, [at, 1.05, z], [0.24, 1.02, 0.045], [-0.14, 0, -tilt]);
    kit.slab('trim', stripe, [at, 1.05, z + 0.043], [0.045, 1.72, 0.012], [-0.14, 0, -tilt]);
  }
}

export function gelatoCart(kit: StreetKit, sign: UvRect) {
  const [pink, mint] = [0xf0a2b6, 0xa9d8cf];
  kit.box('solid', CREAM, [0, 0.42, 0], [1.3, 0.62, 0.62]);
  kit.box('solid', pink, [0, 0.42, 0.01], [1.32, 0.16, 0.62]);
  kit.box('trim', 0xc9ced2, [0, 1.04, 0], [1.38, 0.05, 0.7]);
  kit.pane(sign, 0, 0.62, 0.325, 1.1, 0.36);
  for (const x of [-0.58, 0.58]) kit.rod('trim', CREAM, [x, 1.06, 0], [x, 2, 0], 0.02);
  for (let i = 0; i < 6; i++) {
    const colour = i % 2 ? CREAM : mint;
    for (const side of [-1, 1])
      kit.sheet(
        'solid',
        colour,
        side > 0 ? [-0.78 + i * 0.26, 1.95, 0.5] : [-0.52 + i * 0.26, 1.95, -0.5],
        [side * 0.26, 0, 0],
        [0, 0.24, -side * 0.5]
      );
  }
  for (let i = 0; i < 4; i++) kit.ball('trim', PETALS[i], [-0.42 + i * 0.28, 1.1, 0.04], [0.1, 0.09, 0.1]);
  for (const x of [-0.38, 0.38]) {
    kit.shape(RING, 'solid', 0x7a6670, [x, 0.3, 0.36], [0.27, 0.27, 0.3]);
    for (let i = 0; i < 4; i++) kit.slab('trim', CREAM, [x, 0.3, 0.36], [0.5, 0.018, 0.02], [0, 0, (i * Math.PI) / 4]);
  }
}

export function globeLamp(kit: StreetKit, near: boolean) {
  const paint = 0x8fc4bc;
  const globe = kit.fine ? GLOBE : PLAIN_GLOBE;
  const opal = tinted(0xfff6e8, 0.96);
  if (!near) {
    kit.box('trim', paint, [0, 0, 0], [0.14, 3.75, 0.14]);
    kit.shape(BULB, 'glow', opal, [0, 3.95, 0], [0.24, 0.24, 0.24]);
    return;
  }
  kit.post('solid', paint, [0, 0, 0], 0.16, 0.42);
  kit.post('solid', paint, [0, 0.42, 0], 0.07, 3.3);
  if (kit.fine)
    for (const [y, r] of [
      [0.42, 0.12],
      [1.1, 0.095],
      [3.1, 0.1],
    ])
      kit.shape(DRUM, 'trim', BRASS, [0, y, 0], [r, 0.06, r]);
  for (const side of [-1, 1]) {
    kit.rod('solid', paint, [0, 3.1, 0], [side * 0.42, 3.24, 0], 0.03);
    kit.rod('solid', paint, [side * 0.42, 3.24, 0], [side * 0.42, 3.42, 0], 0.03);
    kit.shape(globe, 'glow', opal, [side * 0.42, 3.58, 0], [0.17, 0.17, 0.17]);
    if (kit.fine) kit.shape(RING, 'trim', paint, [side * 0.22, 3, 0], [0.1, 0.1, 0.18]);
  }
  kit.shape(globe, 'glow', opal, [0, 3.92, 0], [0.22, 0.22, 0.22]);
  if (kit.fine) kit.shape(HALF_DRUM, 'trim', shade(paint).clone().multiplyScalar(0.85), [0, 0.05, 0], [0.2, 0.1, 0.2]);
}

export function tiledDome(
  kit: StreetKit,
  tiles: UvRect,
  [x, y, z]: Point,
  radius: number,
  height: number,
  colour: Shade
) {
  for (let i = 0; i < 8; i++) {
    const turn = (i * Math.PI) / 4;
    kit.shape(GORE, 'cutout', colour, [x, y, z], [radius, height, radius], [0, turn, 0], tiles);
    if (kit.fine)
      for (let k = 0; k < 5; k++) {
        const [a, b] = [k, k + 1].map((n) => (n / 5) * (Math.PI / 2) * 0.96);
        const point = (t: number): Point => [
          x + Math.cos(turn) * Math.cos(t) * radius * 1.01,
          y + Math.sin(t) * height * 1.01,
          z + Math.sin(turn) * Math.cos(t) * radius * 1.01,
        ];
        kit.rod('trim', CREAM, point(a), point(b), 0.055);
      }
  }
}
