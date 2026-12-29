import * as THREE from 'three';
import { DISC } from '../front-shapes';
import { CUP, SAUCER } from '../goods-shapes';
import { lathed, type Profile } from '../lathe';
import { limb } from '../stagecraft/bank-limb';
import type { Layer, Point, Shade, StreetKit } from '../street-kit';
import { bead } from './blooms';

const LEVEL: Point = [-Math.PI / 2, 0, 0];

const closed = (sides: number) => new THREE.CylinderGeometry(1, 1, 1, sides).translate(0, 0.5, 0);
const PUCKS = { small: closed(10), middling: closed(20), large: closed(36) };

export function puck(
  kit: StreetKit,
  colour: Shade,
  at: Point,
  r: number,
  tall: number,
  { layer = 'trim', fine = kit.fine }: { layer?: Layer; fine?: boolean } = {}
) {
  const size = !fine || r < 0.12 ? 'small' : r > 1 ? 'large' : 'middling';
  kit.shape(PUCKS[size], layer, colour, at, [r, tall, r]);
}

const [TUB, FAR_TUB] = [20, 8].map((sides) =>
  lathed(
    [
      [0.62, 0],
      [0.7, 0.05],
      [0.58, 0.14],
      [0.86, 0.6],
      [1, 0.94],
      [1, 1],
      [0.86, 1],
      [0.82, 0.82],
    ],
    sides
  )
);

export function tub(kit: StreetKit, clay: Shade, earth: Shade, [x, y, z]: Point, r: number, tall: number) {
  kit.shape(kit.fine ? TUB : FAR_TUB, 'trim', clay, [x, y, z], [r, tall, r]);
  kit.shape(DISC, 'trim', earth, [x, y + tall * 0.86, z], [r * 0.86, r * 0.86, 1], LEVEL);
}

const DISH: Profile = [
  [0, 0],
  [0.55, 0],
  [1, 0.62],
  [1, 1],
  [0.62, 0.5],
  [0, 0.5],
];
const PLATE = lathed(DISH, 22);
const FAR_PLATE = lathed(
  [
    [0.5, 0],
    [1, 1],
    [0, 0.6],
  ],
  9
);
const FAR_CUP = lathed(
  [
    [0.46, 0],
    [0.8, 0.36],
    [1, 1],
    [0.66, 0.6],
  ],
  7
);
const HANDLE = limb(
  [
    [0.88, 0.84, 0, 0.07],
    [1.3, 0.86, 0, 0.075],
    [1.4, 0.56, 0, 0.07],
    [1.12, 0.32, 0, 0.065],
    [0.72, 0.32, 0, 0.05],
  ],
  { sides: 5, steps: 9 }
);

export function plate(kit: StreetKit, colour: Shade, at: Point, r: number, tall = r * 0.12) {
  kit.shape(kit.fine ? PLATE : FAR_PLATE, 'trim', colour, at, [r, tall, r]);
}

export function teacup(
  kit: StreetKit,
  { china, tea = 0xb8703c, dish = 0xfff6ee }: { china: Shade; tea?: Shade; dish?: Shade },
  [x, y, z]: Point,
  r: number,
  turn = 0
) {
  const [foot, tall] = [y + r * 0.12, r * 1.25];
  if (kit.fine) kit.shape(SAUCER, 'trim', dish, [x, y, z], [r * 1.75, r * 0.34, r * 1.75]);
  else kit.shape(FAR_PLATE, 'trim', dish, [x, y, z], [r * 1.75, r * 0.3, r * 1.75]);
  kit.shape(kit.fine ? CUP : FAR_CUP, 'trim', china, [x, foot, z], [r, tall, r]);
  kit.shape(DISC, 'trim', tea, [x, foot + tall * 0.76, z], [r * 0.8, r * 0.8, 1], LEVEL);
  if (kit.fine) kit.shape(HANDLE, 'trim', china, [x, foot, z], [r, tall, r], [0, turn, 0]);
}

export function sundae(kit: StreetKit, glass: Shade, ice: Shade, [x, y, z]: Point, r: number) {
  plate(kit, 0xffffff, [x, y, z], r * 1.7, r * 0.3);
  const foot = y + r * 0.12;
  kit.shape(kit.fine ? CUP : FAR_CUP, 'trim', glass, [x, foot, z], [r, r * 1.3, r]);
  kit.clump('trim', ice, [x, foot + r * 1.35, z], [r * 0.86, r * 0.74, r * 0.86]);
}

const WHIPPED: Profile = [
  [0.72, 0],
  [1, 0.14],
  [0.98, 0.3],
  [0.7, 0.46],
  [0.66, 0.54],
  [0.36, 0.72],
  [0.14, 0.92],
  [0, 1],
];
const BIG_WHIPPED = lathed(WHIPPED, 12);
const SMALL_WHIPPED = lathed(
  [
    [0.74, 0],
    [1, 0.2],
    [0.62, 0.52],
    [0.3, 0.78],
    [0, 1],
  ],
  6
);

export function cream(kit: StreetKit, colour: Shade, at: Point, r: number, tall = r * 1.7) {
  if (!kit.fine) return bead(kit, 'trim', colour, at, r);
  kit.shape(r > 0.12 ? BIG_WHIPPED : SMALL_WHIPPED, 'trim', colour, at, [r, tall, r]);
}

const [BIG_DRIP, SMALL_DRIP] = [
  [8, 8],
  [5, 5],
].map(([across, down]) => new THREE.SphereGeometry(1, across, down, 0, Math.PI));

export function drip(kit: StreetKit, colour: Shade, at: Point, [wide, tall, deep]: Point, turn: number) {
  kit.shape(wide > 0.12 ? BIG_DRIP : SMALL_DRIP, 'trim', colour, at, [wide, tall, deep], [0, turn, 0]);
}
