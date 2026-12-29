import * as THREE from 'three';
import { LID } from './dream-lids';
import { bushInStreet } from './foliage';
import { CONE, DRUM, GORE, part, RING } from './front-shapes';
import { HEART } from './heart-shape';
import { lathed, type Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { palmTree } from './palm-tree';
import { makeRng, pickInt } from './rng';
import { bevelled } from './street-furniture';
import { BULB, type Point, type Shade, type StreetKit, tinted } from './street-kit';
import { crown } from './street-props';

type Rng = () => number;

export const CREAM = 0xfff3e6;
const BRASS = 0xd8ae62;
const LEAF = [0x7fb05e, 0x9ac470, 0x6a9c56];
const PETALS = [0xf08aa8, 0xffc2d2, 0xf6d27a, 0xffffff, 0xd48bd0];
export const BOUGAINVILLEA = [0xd94f92, 0xe871a8, 0xc23f86, 0xf08cb8, 0x6f9e58];

const CLOSE = 16;
const isClose = (kit: StreetKit, [x, y, z]: Point) => kit.seenFrom(x, y, z) < CLOSE;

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
const WHOLE: Point = [1, 1, 1];
const seedFrom = (rng: Rng) => pickInt(rng, 1, 1_000_000);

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

export function vase(street: StreetKit, rng: Rng, leaf: UvRect, [x, y, z]: Point, size: number, clay: Shade) {
  const seed = seedFrom(rng);
  street.at(x, y, z, 0, () => street.stall((kit) => potted(kit, makeRng(seed), leaf, size, clay)));
}

function potted(kit: StreetKit, own: Rng, leaf: UvRect, size: number, clay: Shade) {
  const [x, y, z] = [0, 0, 0];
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
const PLAIN_GLOBE = new THREE.SphereGeometry(1, 7, 4);
const CANOPY = new THREE.ConeGeometry(1, 1, 2, 1, true, 0, Math.PI / 4).translate(0, 0.5, 0);
const CANOPY_UNDER = CANOPY.clone();
CANOPY_UNDER.setIndex([...(CANOPY.index?.array ?? [])].reverse());
CANOPY_UNDER.attributes.normal.applyMatrix4(new THREE.Matrix4().makeScale(-1, -1, -1));

export function palm(kit: StreetKit, street: Rng, x: number, z: number, height: number) {
  palmTree(kit, makeRng(seedFrom(street)), x, z, height);
}

function trough(kit: StreetKit, width: number, box: Shade) {
  const pale = tinted(typeof box === 'number' ? box : CREAM, 1.12);
  for (const side of [-1, 1]) {
    kit.shape(bevelled(0.13, 0.06, 0.36, 0.014), 'solid', CREAM, [side * (width / 2 - 0.16), 0.03, 0], WHOLE);
    kit.shape(bevelled(width + 0.07, 0.055, 0.07, 0.018), 'solid', CREAM, [0, 0.525, side * 0.21], WHOLE);
    kit.shape(bevelled(0.07, 0.055, 0.35, 0.018), 'solid', CREAM, [side * (width / 2), 0.525, 0], WHOLE);
    kit.shape(bevelled(0.27, 0.27, 0.018, 0.007), 'solid', pale, [side * (width / 2), 0.28, 0], WHOLE, [
      0,
      Math.PI / 2,
      0,
    ]);
    kit.at(0, 0, 0, side > 0 ? 0 : Math.PI, () => {
      const panel = (width - 0.42) / 2;
      for (const end of [-1, 1])
        kit.shape(bevelled(panel, 0.27, 0.018, 0.007), 'solid', pale, [end * (panel / 2 + 0.13), 0.28, 0.208], WHOLE);
      kit.shape(HEART, 'solid', CREAM, [0, 0.285, 0.205], [0.17, 0.17, 0.02]);
    });
  }
  kit.shape(bevelled(width, 0.45, 0.42, 0.02), 'solid', box, [0, 0.28, 0], WHOLE);
  kit.slab('solid', 0x5f4336, [0, 0.5, 0], [width - 0.06, 0.03, 0.36]);
}

export function planter(street: StreetKit, rng: Rng, leaf: UvRect, x: number, z: number, width: number, box: Shade) {
  const seed = seedFrom(rng);
  street.at(x, 0, z, 0, () => street.stall((kit) => planted(kit, makeRng(seed), leaf, width, box)));
}

function planted(kit: StreetKit, rng: Rng, leaf: UvRect, width: number, box: Shade) {
  const [x, z] = [0, 0];
  if (kit.seenFrom() === 0) trough(kit, width, box);
  else {
    kit.slab('solid', box, [x, 0.26, z], [width, 0.52, 0.42]);
    kit.slab('trim', CREAM, [x, 0.525, z], [width + 0.06, 0.05, 0.48]);
  }
  if (kit.fine && !isClose(kit, [x, 0, z])) {
    for (const side of [-1, 1]) farBlooms(kit, rng, [x + side * width * 0.26, 0.74, z], [width * 0.32, 0.27, 0.27]);
    return;
  }
  crown(kit, rng, leaf, [x, 0.72, z], [width * 0.52, 0.24, 0.26], kit.fine ? 16 : 8, 0.5, LEAF);
  crown(kit, rng, leaf, [x, 0.84, z + 0.03], [width * 0.5, 0.18, 0.26], kit.fine ? 14 : 6, 0.3, PETALS);
}

export function parasol(kit: StreetKit, x: number, z: number, reach: number, colours: readonly [number, number]) {
  kit.rod('solid', CREAM, [x, 0.05, z], [x, 2.62, z], 0.028);
  kit.shape(CONE, 'solid', 0xd9cfc8, [x, 0.05, z], [0.25, 0.13, 0.25]);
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

const ICE_DISH = lathed(
  [
    [0.8, 0],
    [0.24, 0.12],
    [0.24, 0.34],
    [1, 0.86],
    [0.96, 1],
  ],
  9
);

export function bistro(street: StreetKit, x: number, z: number, chair: Shade) {
  street.at(x, 0, z, 0, () => street.stall((kit) => cafeSet(kit, chair), { plain: true }));
}

function cafeSet(kit: StreetKit, chair: Shade) {
  const [x, z] = [0, 0];
  kit.post('solid', CREAM, [x, 0.05, z], 0.03, 0.7);
  kit.shape(DRUM, 'solid', CREAM, [x, 0.74, z], [0.36, 0.035, 0.36]);
  kit.shape(LID, 'trim', 0xfffaf4, [x, 0.775, z], [0.36, 0.36, 1], [-Math.PI / 2, 0, 0]);
  if (kit.fine) {
    kit.shape(ICE_DISH, 'trim', 0xfff0dc, [x + 0.1, 0.777, z + 0.05], [0.08, 0.13, 0.08]);
    kit.ball('trim', 0xf08aa8, [x + 0.1, 0.9, z + 0.05], [0.068, 0.06, 0.068]);
  }
  for (const side of [-1, 1]) {
    const cx = x + side * 0.62;
    kit.shape(DRUM, 'trim', chair, [cx, 0.46, z], [0.2, 0.04, 0.2]);
    kit.shape(LID, 'trim', chair, [cx, 0.5, z], [0.2, 0.2, 1], [-Math.PI / 2, 0, 0]);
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

const BOARD = new THREE.SphereGeometry(1, 14, 12);
const FAR_BOARD = new THREE.SphereGeometry(1, 8, 6);
const SAND = 0xf0d9ae;

export function surfboards(street: StreetKit, x: number, z: number) {
  street.stall((kit) => boards(kit, x, z));
}

function boards(kit: StreetKit, x: number, z: number) {
  const close = isClose(kit, [x, 0, z]);
  const shape = close ? BOARD : FAR_BOARD;
  kit.box('solid', 0xfff3e6, [x, 0, z], [1.76, 0.3, 0.46], SAND);
  if (close)
    for (const side of [-1, 1]) {
      kit.box('trim', 0xe57f9c, [x, 0.24, z + side * 0.235], [1.82, 0.08, 0.04]);
      kit.box('trim', 0xe57f9c, [x + side * 0.885, 0.24, z], [0.04, 0.08, 0.51]);
    }
  for (const [i, [colour, stripe]] of (
    [
      [0xf4a6b8, 0xfffaf0],
      [0x9ed3cc, 0xf2c46a],
      [0xf8dfa0, 0xe57f9c],
    ] as const
  ).entries()) {
    const at: Point = [x + (i - 1) * 0.54, 1.12, z];
    const lean: Point = [-0.1, 0, (1 - i) * 0.05];
    kit.shape(shape, 'solid', colour, at, [0.24, 1.02, 0.045], lean);
    kit.shape(shape, 'trim', stripe, at, [0.034, 0.98, 0.05], lean);
    if (close) kit.ball('solid', SAND, [at[0], 0.29, z + 0.02], [0.26, 0.05, 0.15]);
  }
}

const LAMP_PAINT = 0x8fc4bc;
const opal = tinted(0xfff6e8, 0.96);

export function globeLamp(kit: StreetKit, near: boolean) {
  if (!near) {
    kit.box('trim', LAMP_PAINT, [0, 0, 0], [0.14, 3.75, 0.14]);
    kit.shape(BULB, 'glow', opal, [0, 3.95, 0], [0.24, 0.24, 0.24]);
    return;
  }
  kit.stall(litGlobes, { plain: true });
}

function litGlobes(kit: StreetKit) {
  const paint = LAMP_PAINT;
  const globe = kit.fine ? GLOBE : PLAIN_GLOBE;
  kit.post('solid', paint, [0, 0, 0], 0.16, 0.42);
  kit.post('solid', paint, [0, 0.42, 0], 0.07, 3.3);
  if (kit.fine)
    for (const [y, r] of [
      [0.42, 0.12],
      [1.1, 0.095],
      [3.1, 0.1],
    ])
      kit.post('trim', BRASS, [0, y, 0], r, 0.06);
  for (const side of [-1, 1]) {
    kit.rod('solid', paint, [0, 3.1, 0], [side * 0.42, 3.24, 0], 0.03);
    kit.rod('solid', paint, [side * 0.42, 3.24, 0], [side * 0.42, 3.42, 0], 0.03);
    kit.shape(globe, 'glow', opal, [side * 0.42, 3.58, 0], [0.17, 0.17, 0.17]);
    if (kit.fine) kit.shape(RING, 'trim', paint, [side * 0.22, 3, 0], [0.1, 0.1, 0.18]);
  }
  kit.shape(globe, 'glow', opal, [0, 3.92, 0], [0.22, 0.22, 0.22]);
  if (kit.fine) kit.post('trim', tinted(paint, 0.85), [0, 0.05, 0], 0.2, 0.1);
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
