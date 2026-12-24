import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import { gunwale, type Hull, hull } from '../river-craft';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';

const OAK = 0x5b4636;
const TAR = 0x2b2430;
const OCHRE = 0x94692e;
const GILT = 0xd2a349;
const SPAR = 0x6d5443;
const ROPE = 0x3a3038;
const CANVAS = 0xa89a92;
const WEED = 0x3f6b4c;
const CANDLE = lit(0xffb655, 2.6);
const PANE = lit(0xffa845, 1.5);

const SHIP: Hull = { beam: 2.9, stern: -9, bow: 9.4, keel: -2.4, deck: 2.7, sheer: 1.9 };

interface Mast {
  z: number;
  top: number;
  /** Height of each yard, half its length, and the drop of the sail under it. */
  yards: readonly (readonly [y: number, half: number, drop: number])[];
}

export const MASTS: readonly Mast[] = [
  {
    z: 5.2,
    top: 14.6,
    yards: [
      [9, 3.6, 4],
      [12.6, 2.6, 3],
    ],
  },
  {
    z: -0.6,
    top: 17.6,
    yards: [
      [9.6, 4.3, 4.7],
      [13.4, 3.3, 3.2],
      [16, 2, 2.1],
    ],
  },
  {
    z: -6,
    top: 14,
    yards: [
      [10, 2.9, 3],
      [12.7, 2, 2.2],
    ],
  },
];

const torn = (i: number, seed: number) => Math.abs(Math.sin(i * 12.9 + seed * 7.7));

/** Filled by a wind from astern, torn along the foot and stained by the river. */
function sail(kit: StreetKit, half: number, drop: number, seed: number) {
  const [columns, rows] = kit.fine ? [14, 8] : [7, 4];
  const cloth = new THREE.PlaneGeometry(2, 1, columns, rows);
  const { position } = cloth.attributes;
  const stains = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [u, v] = [position.getX(i), 0.5 - position.getY(i)];
    const column = i % (columns + 1);
    const rag = v > 0.99 ? torn(column, seed) ** 2 * drop * 0.42 : 0;
    const belly = Math.sin(v * Math.PI * 0.86) * (1 - u * u * 0.75) * half * 0.42 + 0.12;
    position.setXYZ(i, u * half * (0.86 + 0.16 * v), -v * drop + rag, belly);
    const wet = 1.12 - v * 0.42 - torn(column, seed + 3) * 0.24 - torn(i, seed) * 0.08;
    stains.set([wet, wet * (0.97 + v * 0.04), wet * 0.98], i * 3);
  }
  cloth.setAttribute('color', new THREE.BufferAttribute(stains, 3));
  cloth.computeVertexNormals();
  kit.shape(cloth, 'solid', CANVAS, [0, 0, 0], [1, 1, 1]);
  cloth.dispose();
}

function lamp(kit: StreetKit, [x, y, z]: Point, size: number) {
  kit.ball('glow', CANDLE, [x, y, z], [size * 0.62, size, size * 0.62]);
  kit.shape(CONE, 'solid', TAR, [x, y + size * 0.8, z], [size, size * 0.8, size]);
  if (kit.fine) kit.shape(DRUM, 'solid', TAR, [x, y - size * 1.15, z], [size * 0.7, size * 0.25, size * 0.7]);
}

const between = (a: Point, b: Point, share: number, sag = 0): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share - sag * 4 * share * (1 - share),
  a[2] + (b[2] - a[2]) * share,
];

function lanternRope(kit: StreetKit, a: Point, b: Point, count: number, sag: number) {
  for (let i = 1; i <= count; i++) {
    kit.rod('solid', ROPE, between(a, b, (i - 1) / count, sag), between(a, b, i / count, sag), 0.03);
    if (i === count) continue;
    const [x, y, z] = between(a, b, i / count, sag);
    lamp(kit, [x, y - 0.22, z], 0.15);
  }
}

function castle(kit: StreetKit) {
  const decks = [
    { y: 2.7, high: 2.3, half: 2.35, from: -9.2, to: -3.4 },
    { y: 5, high: 1.9, half: 2.1, from: -9.6, to: -5.6 },
  ];
  for (const { y, high, half, from, to } of decks) {
    const [middle, long] = [(from + to) / 2, to - from];
    kit.slab('solid', OAK, [0, y + high / 2, middle], [half * 2, high, long]);
    kit.slab('solid', OCHRE, [0, y + high, middle], [half * 2 + 0.24, 0.16, long + 0.24]);
    kit.slab('solid', TAR, [0, y + 0.12, middle], [half * 2 + 0.14, 0.2, long + 0.1]);
    const panes = Math.round(long / 1.15);
    for (const side of [-1, 1])
      kit.at(side * (half + 0.02), y, middle, (side * Math.PI) / 2, () => {
        for (let i = 0; i < panes; i++) {
          const x = ((i + 0.5) / panes - 0.5) * (long - 0.4);
          kit.slab('solid', GILT, [x, high * 0.52, 0], [0.8, high * 0.62, 0.08]);
          kit.sheet('glow', PANE, [x - 0.28, high * 0.28, 0.06], [0.56, 0, 0], [0, high * 0.48, 0]);
          if (kit.fine) kit.slab('solid', GILT, [x, high * 0.52, 0.08], [0.05, high * 0.5, 0.04]);
        }
      });
    if (!kit.fine) continue;
    for (const side of [-1, 1])
      for (let z = from + 0.2; z <= to; z += 0.55)
        kit.rod('solid', OCHRE, [side * half, y + high, z], [side * half, y + high + 0.55, z], 0.045);
    for (const side of [-1, 1]) kit.slab('solid', OCHRE, [side * half, y + high + 0.58, middle], [0.12, 0.1, long]);
  }
  kit.rod('solid', TAR, [0, 6.9, -9.5], [0, 8.4, -9.9], 0.07);
  lamp(kit, [0, 8.7, -9.9], 0.42);
}

function gunports(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const line = gunwale(SHIP, side, 0);
    for (let i = 6; i <= 15; i += 1.5) {
      const [x, , z] = line[Math.round(i)];
      kit.at(x * 0.965, 1.15, z, (side * Math.PI) / 2, () => {
        kit.slab('solid', OCHRE, [0, 0, 0.02], [0.72, 0.66, 0.1]);
        kit.sheet('glow', PANE, [-0.25, -0.22, 0.09], [0.5, 0, 0], [0, 0.44, 0]);
        kit.slab('solid', TAR, [0, 0.42, 0.26], [0.66, 0.06, 0.5], [0.5, 0, 0]);
      });
    }
  }
}

function bowsprit(kit: StreetKit) {
  const tip: Point = [0, 8, 14.4];
  kit.rod('solid', SPAR, [0, 4.3, 7.6], tip, 0.17);
  lamp(kit, [0, 7.3, 14.3], 0.24);
  kit.shape(CONE, 'solid', GILT, [0, 3.2, 9.3], [0.34, 1.5, 0.34], [0.95, 0, 0]);
  kit.ball('solid', GILT, [0, 4.3, 10.6], [0.27, 0.32, 0.34]);
  for (const side of [-1, 1])
    kit.slab('solid', GILT, [side * 0.42, 3.9, 9.6], [0.07, 0.9, 1.3], [0.7, side * 0.35, side * 0.4]);
  lanternRope(kit, tip, [0, MASTS[0].top - 0.4, MASTS[0].z], kit.fine ? 7 : 4, 0.7);
}

function rig(kit: StreetKit, { z, top, yards }: Mast, seed: number) {
  kit.rod('solid', SPAR, [0, 1, z], [0, top * 0.62, z], 0.24);
  kit.rod('solid', SPAR, [0, top * 0.6, z], [0, top, z], 0.14);
  kit.shape(DRUM, 'solid', OAK, [0, top * 0.6, z], [0.7, 0.5, 0.7]);
  yards.forEach(([y, half, drop], i) => {
    kit.rod('solid', SPAR, [-half, y, z + 0.2], [half, y, z + 0.2], 0.1);
    kit.at(0, y - 0.1, z + 0.2, 0, () => sail(kit, half * 0.94, drop, seed + i));
    for (const side of [-1, 1]) {
      lamp(kit, [side * half, y - 0.35, z + 0.2], 0.2);
      if (kit.fine)
        kit.rod('solid', WEED, [side * half * 0.6, y, z + 0.3], [side * half * 0.62, y - 1.5, z + 0.5], 0.05);
    }
  });
  for (const side of [-1, 1]) {
    const foot = (k: number): Point => [side * 2.72, 2.9, z - 1.5 + k * 0.75];
    const head: Point = [side * 0.3, top * 0.6, z];
    for (let k = 0; k < (kit.fine ? 4 : 2); k++) kit.rod('solid', ROPE, foot(k * (kit.fine ? 1 : 3)), head, 0.035);
    for (let r = 1; r < 7 && kit.fine; r++)
      kit.rod('solid', ROPE, between(foot(0), head, r / 8), between(foot(3), head, r / 8), 0.02);
  }
  for (let i = 0; i < 3; i++)
    kit.slab(
      'solid',
      i % 2 ? GILT : 0x6b3a8a,
      [0, top - 0.35 + Math.sin(i * 1.4) * 0.07, z - 0.5 - i * 0.6],
      [0.05, 0.62 - i * 0.16, 0.64],
      [Math.sin(i) * 0.14, 0, 0]
    );
}

const paintAt = (level: number) => {
  if (level < 0.5) return TAR;
  if (level < 0.56 || (level > 0.82 && level < 0.88)) return OCHRE;
  return OAK;
};

/** Every strake is a shade of its own. */
function planking(kit: StreetKit) {
  const strakes = kit.fine ? 25 : 8;
  const steps = kit.fine
    ? Array.from({ length: strakes }, (_, i) => (i + 1) / strakes)
    : [0.5, 0.56, 0.69, 0.82, 0.88, 1];
  const bands = steps.map((to, i) => ({
    to,
    paint: tinted(paintAt(to - 0.02), [1, 0.8, 1.12, 0.9][i % 4] * (to > 0.88 ? 0.76 : 1)),
  }));
  hull(kit, SHIP, bands, 0x7a6450);
  if (!kit.fine) return;
  for (const side of [-1, 1])
    gunwale(SHIP, side, -0.06).forEach(([x, y, z], i) => {
      const long = 0.5 + torn(i, side) * 1.5;
      if (i % 2) kit.rod('solid', WEED, [x, y, z], [x * 0.985, y - long, z + 0.1], 0.07);
    });
}

/** It lies along z with its bow at +z and its waterline at y = 0. */
export function drownedShip(kit: StreetKit) {
  planking(kit);
  gunports(kit);
  castle(kit);
  kit.slab('solid', OAK, [0, 3.9, 6.9], [3, 1.4, 2.6]);
  kit.slab('solid', OCHRE, [0, 4.6, 6.9], [3.2, 0.14, 2.8]);
  bowsprit(kit);
  MASTS.forEach((mast, i) => {
    rig(kit, mast, i * 3);
  });
  const tops = MASTS.map(({ z, top }): Point => [0, top - 0.3, z]);
  lanternRope(kit, tops[0], tops[1], kit.fine ? 6 : 3, 0.9);
  lanternRope(kit, tops[1], tops[2], kit.fine ? 6 : 3, 0.9);
  lanternRope(kit, tops[2], [0, 8.6, -9.8], kit.fine ? 6 : 3, 0.4);
}

/** Where the river runs off it. */
export function spouts(count: number, rng: () => number): THREE.Vector3[] {
  const lines = [1, -1].map((side) => gunwale(SHIP, side, -0.12));
  return Array.from({ length: count }, (_, i) => {
    if (i % 3 === 2) {
      const mast = MASTS[i % MASTS.length];
      const [y, half] = mast.yards[Math.floor(rng() * mast.yards.length)];
      return new THREE.Vector3((rng() * 2 - 1) * half, y - 0.4, mast.z + 0.3);
    }
    const [x, y, z] = lines[i % 2][1 + Math.floor(rng() * 18)];
    return new THREE.Vector3(x, y - 0.2, z + rng() * 0.8);
  });
}
