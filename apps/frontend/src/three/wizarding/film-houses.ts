import * as THREE from 'three';
import type { CityLook, CityShape } from '../city-look';
import { makeRng, pickFloat } from '../rng';

type Corner = readonly [number, number, number];
type Rng = () => number;

/** The numbers aerial-paint.ts tests for. */
const FACE = { front: 0, back: 1, slate: 2, blank: 3, garden: 7, lane: 6 } as const;
const PLOT = 0.23;
const PANE = 0.115;

class Carpentry {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly faces: number[] = [];
  private readonly index: number[] = [];
  private readonly edge = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private tiles = 0;

  private poly(corners: readonly Corner[], kind: number, paint: (corner: Corner, i: number) => readonly number[]) {
    const [a, b, c] = corners.map((at) => new THREE.Vector3(...at));
    this.edge.copy(b).sub(a);
    this.normal.crossVectors(this.edge, c.sub(a)).normalize();
    const base = this.positions.length / 3;
    corners.forEach((corner, i) => {
      const [u, v] = paint(corner, i);
      this.positions.push(...corner);
      this.normals.push(this.normal.x, this.normal.y, this.normal.z);
      this.faces.push(u, v, kind);
    });
    for (let i = 1; i < corners.length - 1; i++) this.index.push(base, base + i, base + i + 1);
  }

  /** Windows sit in columns, so each wall starts where whole ones fit between its corners. */
  wall(kind: number, corners: readonly Corner[]) {
    const [a, b] = corners;
    const along = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]);
    const wide = along.length();
    along.normalize();
    const start = ((++this.tiles * 11) % 97) * PANE + (Math.max(1, Math.round(wide / PANE)) * PANE - wide) / 2;
    this.poly(corners, kind, ([x, y, z]) => [start + (x - a[0]) * along.x + (z - a[2]) * along.z, y]);
  }

  /** The shader paints slates and lawns plot by plot. This keeps a face inside one plot, so in one colour. */
  plain(kind: number, corners: readonly Corner[], plot = ++this.tiles) {
    this.poly(corners, kind, (_, i) => [(plot + 0.2 + 0.6 * ((i >> 1) & 1)) * PLOT, (i % 2) * 0.05]);
  }

  /** Flat ground, `from` and `to` in the shader's own measure across it. */
  floor(kind: number, [l, r]: readonly [number, number], y: number, [n, f]: readonly [number, number], across: Corner) {
    const [from, to] = across;
    this.poly(
      [
        [l, y, n],
        [r, y, n],
        [r, y, f],
        [l, y, f],
      ],
      kind,
      ([x], i) => [x - l, i < 2 ? from : to]
    );
  }

  stack(kind: number, [x, y, z]: Corner, [dx, h, dz]: Corner, wide: number, deep: number) {
    const ring = (at: number, ox: number, oz: number): Corner[] => [
      [x + ox - wide / 2, at, z + oz + deep / 2],
      [x + ox + wide / 2, at, z + oz + deep / 2],
      [x + ox + wide / 2, at, z + oz - deep / 2],
      [x + ox - wide / 2, at, z + oz - deep / 2],
    ];
    const [foot, head] = [ring(y, 0, 0), ring(y + h, dx, dz)];
    const plot = ++this.tiles;
    for (let i = 0; i < 4; i++) this.plain(kind, [foot[i], foot[(i + 1) % 4], head[(i + 1) % 4], head[i]], plot);
    this.plain(kind, head, plot);
  }

  round(kind: number, [x, y, z]: Corner, sides: number, foot: number, head: number, tall: number, bend = 0) {
    const at = (i: number, radius: number, height: number, shift: number): Corner => {
      const turn = ((i + 0.5) / sides) * Math.PI * 2;
      return [x + shift + Math.sin(turn) * radius, y + height, z + Math.cos(turn) * radius];
    };
    const plot = ++this.tiles;
    for (let i = 0; i < sides; i++) {
      const [a, b] = [at(i, foot, 0, 0), at(i + 1, foot, 0, 0)];
      if (head === 0) this.plain(kind, [a, b, [x + bend, y + tall, z]], plot);
      else if (kind === FACE.front) this.wall(kind, [a, b, at(i + 1, head, tall, bend), at(i, head, tall, bend)]);
      else this.plain(kind, [a, b, at(i + 1, head, tall, bend), at(i, head, tall, bend)], plot);
    }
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

interface House {
  x: number;
  wide: number;
  front: number;
  back: number;
  eaves: number;
  ridge: number;
  /** How far the top has slipped sideways over the centuries. */
  lean: number;
  /** How far the upper floors hang over the street. */
  jetty: number;
}

const SILL = 0.4;

function gabled(work: Carpentry, { x, wide, front, back, eaves, ridge, lean, jetty }: House) {
  const [l, r, tl, tr, top] = [x - wide / 2, x + wide / 2, x - wide / 2 + lean, x + wide / 2 + lean, x + lean * 1.7];
  const [n, f] = [front, back];
  if (jetty > 0) {
    const under = n - jetty;
    work.wall(FACE.front, [
      [l, 0, under],
      [r, 0, under],
      [r, SILL, under],
      [l, SILL, under],
    ]);
  }
  const foot = jetty > 0 ? SILL - 0.04 : 0;
  work.wall(FACE.front, [
    [l, foot, n],
    [r, foot, n],
    [tr, eaves, n],
    [top, ridge, n],
    [tl, eaves, n],
  ]);
  work.wall(FACE.back, [
    [r, 0, f],
    [l, 0, f],
    [tl, eaves, f],
    [top, ridge, f],
    [tr, eaves, f],
  ]);
  work.wall(FACE.blank, [
    [r, 0, n],
    [r, 0, f],
    [tr, eaves, f],
    [tr, eaves, n],
  ]);
  work.wall(FACE.blank, [
    [l, 0, f],
    [l, 0, n],
    [tl, eaves, n],
    [tl, eaves, f],
  ]);
  const [over, lap, crest] = [0.024, 0.05, ridge + 0.03];
  work.plain(FACE.slate, [
    [tr + 0.01, eaves - lap, n + over],
    [tr + 0.01, eaves - lap, f - over],
    [top, crest, f - over],
    [top, crest, n + over],
  ]);
  work.plain(FACE.slate, [
    [tl - 0.01, eaves - lap, f - over],
    [tl - 0.01, eaves - lap, n + over],
    [top, crest, n + over],
    [top, crest, f - over],
  ]);
}

function longRoofed(work: Carpentry, { x, wide, front, back, eaves, ridge, lean }: House) {
  const [l, r, tl, tr] = [x - wide / 2, x + wide / 2, x - wide / 2 + lean, x + wide / 2 + lean];
  const [n, f, middle] = [front, back, (front + back) / 2];
  work.wall(FACE.front, [
    [l, 0, n],
    [r, 0, n],
    [tr, eaves, n],
    [tl, eaves, n],
  ]);
  work.wall(FACE.back, [
    [r, 0, f],
    [l, 0, f],
    [tl, eaves, f],
    [tr, eaves, f],
  ]);
  work.wall(FACE.blank, [
    [r, 0, n],
    [r, 0, f],
    [tr, eaves, f],
    [tr, ridge, middle],
    [tr, eaves, n],
  ]);
  work.wall(FACE.blank, [
    [l, 0, f],
    [l, 0, n],
    [tl, eaves, n],
    [tl, ridge, middle],
    [tl, eaves, f],
  ]);
  const [over, lap] = [0.03, 0.06];
  work.plain(FACE.slate, [
    [tl, eaves - lap, n + over],
    [tr, eaves - lap, n + over],
    [tr, ridge + 0.02, middle],
    [tl, ridge + 0.02, middle],
  ]);
  work.plain(FACE.slate, [
    [tr, eaves - lap, f - over],
    [tl, eaves - lap, f - over],
    [tl, ridge + 0.02, middle],
    [tr, ridge + 0.02, middle],
  ]);
}

function widths(rng: Rng, wide: number, count: number) {
  const shares = Array.from({ length: count }, () => pickFloat(rng, 0.78, 1.22));
  const whole = shares.reduce((sum, share) => sum + share, 0);
  let from = -wide / 2;
  return shares.map((share) => {
    const own = (share / whole) * wide;
    from += own;
    return { x: from - own / 2, wide: own };
  });
}

function crookedStack(work: Carpentry, rng: Rng, x: number, z: number, from: number, to: number) {
  work.stack(
    FACE.blank,
    [x, from, z],
    [pickFloat(rng, -0.035, 0.035), to - from, pickFloat(rng, -0.03, 0.03)],
    0.05,
    0.06
  );
}

function crookedRow(wide: number, count: number, seed: number): CityShape {
  const rng = makeRng(seed);
  const work = new Carpentry();
  const deep = 0.36;
  const [n, f] = [deep / 2, -deep / 2];
  widths(rng, wide, count).forEach(({ x, wide: own }, i) => {
    const eaves = pickFloat(rng, 0.72, 1.02);
    const house = {
      x,
      wide: own,
      front: n + pickFloat(rng, -0.045, 0.02),
      back: f + pickFloat(rng, -0.03, 0.05),
      eaves,
      ridge: eaves + pickFloat(rng, 0.52, 0.74),
      lean: pickFloat(rng, -0.022, 0.022),
      jetty: 0,
    };
    if (rng() < 0.3) longRoofed(work, { ...house, ridge: eaves + 0.5 });
    else gabled(work, house);
    if (i % 2 === 0)
      crookedStack(
        work,
        rng,
        x + own * pickFloat(rng, 0.2, 0.4),
        pickFloat(rng, -0.1, 0.06),
        0.9,
        house.ridge + pickFloat(rng, 0.14, 0.4)
      );
  });
  const [l, r] = [-wide / 2 - 0.13, wide / 2 + 0.13];
  work.floor(FACE.lane, [l, r], 0.05, [n + 0.17, n - 0.05], [0.115, 0.19, 0]);
  work.floor(FACE.garden, [l, r], 0.05, [f + 0.05, f - 0.21], [0, 0.23, 0]);
  return { geometry: work.geometry(), wide, deep };
}

function crookedFront(wide: number, count: number, seed: number, turret: -1 | 0 | 1): CityShape {
  const rng = makeRng(seed);
  const work = new Carpentry();
  const deep = 0.44;
  const [n, f] = [deep / 2, -deep / 2];
  widths(rng, wide, count).forEach(({ x, wide: own }, i) => {
    const eaves = pickFloat(rng, 0.76, 1.04);
    const house = {
      x,
      wide: own,
      front: n - pickFloat(rng, 0, 0.03),
      back: f + pickFloat(rng, 0, 0.06),
      eaves,
      ridge: eaves + pickFloat(rng, 0.38, 0.52),
      lean: pickFloat(rng, -0.018, 0.018),
      jetty: pickFloat(rng, 0.03, 0.05),
    };
    if (count > 2 && rng() < 0.2) longRoofed(work, house);
    else gabled(work, house);
    if (i % 2 === 0)
      crookedStack(work, rng, x - own * 0.3, pickFloat(rng, -0.14, 0), 0.9, house.ridge + pickFloat(rng, 0.1, 0.26));
  });
  if (turret) {
    const at: Corner = [turret * (wide / 2 - 0.06), 0, n - 0.05];
    work.round(FACE.front, at, 6, 0.085, 0.092, 1.18);
    work.round(FACE.slate, [at[0], 1.16, at[2]], 6, 0.115, 0, 0.56, turret * 0.02);
  }
  return { geometry: work.geometry(), wide, deep };
}

function guildhall(seed: number): CityShape {
  const rng = makeRng(seed);
  const work = new Carpentry();
  const wing = seed % 2 ? 1 : -1;
  longRoofed(work, { x: 0, wide: 1, front: 0.28, back: -0.3, eaves: 0.82, ridge: 1.5, lean: 0, jetty: 0 });
  gabled(work, { x: wing * 0.3, wide: 0.3, front: 0.5, back: 0, eaves: 0.78, ridge: 1.34, lean: 0.01, jetty: 0.03 });
  gabled(work, { x: wing * -0.22, wide: 0.2, front: 0.36, back: 0, eaves: 0.86, ridge: 1.28, lean: -0.01, jetty: 0 });
  work.round(FACE.front, [wing * -0.42, 0, 0.3], 7, 0.1, 0.1, 1.34);
  work.round(FACE.slate, [wing * -0.42, 1.32, 0.3], 7, 0.135, 0, 0.66, 0.02);
  for (const x of [-0.34, -0.05, 0.38])
    crookedStack(work, rng, x, pickFloat(rng, -0.14, -0.02), 1.1, pickFloat(rng, 1.66, 1.86));
  return { geometry: work.geometry(), wide: 1, deep: 1 };
}

/** Stands where London has its office towers, at not much more than half their height. */
function witchTower(seed: number): CityShape {
  const rng = makeRng(seed);
  const work = new Carpentry();
  const [waist, girth] = [pickFloat(rng, 0.34, 0.42), pickFloat(rng, 0.25, 0.3)];
  work.round(FACE.front, [0, 0, 0], 8, girth * 1.25, girth, waist);
  work.round(FACE.front, [0, waist, 0], 8, girth * 1.36, girth * 1.42, 0.12);
  work.round(FACE.slate, [0, waist + 0.115, 0], 8, girth * 1.75, girth * 0.72, 0.08);
  work.round(
    FACE.slate,
    [0, waist + 0.19, 0],
    8,
    girth * 0.74,
    0,
    pickFloat(rng, 0.2, 0.27),
    pickFloat(rng, -0.09, 0.09)
  );
  work.round(FACE.front, [girth * 1.3, 0, girth * 0.4], 6, girth * 0.5, girth * 0.46, waist * 0.72);
  work.round(FACE.slate, [girth * 1.3, waist * 0.71, girth * 0.4], 6, girth * 0.66, 0, 0.15, 0.03);
  gabled(work, { x: -0.3, wide: 0.34, front: 0.4, back: -0.4, eaves: 0.16, ridge: 0.29, lean: 0, jetty: 0 });
  return { geometry: work.geometry(), wide: 1, deep: 1 };
}

function darkForest(seed: number): CityShape {
  const rng = makeRng(seed);
  const work = new Carpentry();
  for (let i = 0; i < 4; i++) {
    const at: Corner = [(i - 1.5) * 0.26 + pickFloat(rng, -0.05, 0.05), 0, pickFloat(rng, -0.34, 0.34)];
    work.round(FACE.garden, at, 3, pickFloat(rng, 0.2, 0.28), 0, pickFloat(rng, 1.3, 2.6), pickFloat(rng, -0.03, 0.03));
  }
  return { geometry: work.geometry(), wide: 1, deep: 1 };
}

export const crookedHouses: NonNullable<CityLook['houses']> = () => ({
  rows: [crookedRow(2.3, 6, 0x51), crookedRow(2.3, 6, 0x52), crookedRow(2.3, 6, 0x55), crookedRow(0.7, 2, 0x53)],
  frontages: [
    crookedFront(0.62, 2, 0x61, 0),
    crookedFront(0.95, 3, 0x62, 0),
    crookedFront(1.25, 4, 0x63, 1),
    crookedFront(1.6, 5, 0x64, -1),
  ],
  blocks: [guildhall(0x71), guildhall(0x72)],
  towers: [witchTower(0x81), witchTower(0x82)],
  outskirts: [darkForest(0x91)],
});
