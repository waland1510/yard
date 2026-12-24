import * as THREE from 'three';
import type { UvRect } from './mesh-batch';
import { type Layer, type Point, type Shade, type StreetKit, shade, wallUv } from './street-kit';

export type Quad = readonly [Point, Point, Point, Point];
type Spot = readonly [number, number];

const WHITE = new THREE.Color(1, 1, 1);

export interface Corner {
  at: Point;
  facing: Point;
  uv: Spot;
  tone?: THREE.Color;
}

export type Patch = readonly [Corner, Corner, Corner, Corner];

export function sewn(patches: readonly Patch[]): THREE.BufferGeometry {
  const corners = patches.flat();
  const geometry = new THREE.BufferGeometry();
  const lay = (name: string, size: number, of: (corner: Corner) => Point | Spot) =>
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(corners.flatMap(of), size));
  lay('position', 3, ({ at }) => at);
  lay('normal', 3, ({ facing }) => facing);
  lay('uv', 2, ({ uv }) => uv);
  if (corners.some(({ tone }) => tone)) lay('color', 3, ({ tone: { r, g, b } = WHITE }) => [r, g, b]);
  geometry.setIndex(patches.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((corner) => i * 4 + corner)));
  return geometry;
}

export function made(quads: readonly Quad[], uv: (corner: Point, index: number) => Spot) {
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  return sewn(
    quads.map(([p, q, r, s]) => {
      a.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
      b.set(s[0] - q[0], s[1] - q[1], s[2] - q[2]);
      const facing = a.cross(b).normalize().toArray();
      const corner = (at: Point, i: number): Corner => ({ at, facing, uv: uv(at, i) });
      return [corner(p, 0), corner(q, 1), corner(r, 2), corner(s, 3)];
    })
  );
}

export const flatUv = ([x, y]: Point) => [x + 0.5, y] as const;

export const spansOf = (line: readonly Spot[]) => line.slice(1).map((to, i) => [line[i], to] as const);

export const fieldUnder = (line: readonly Spot[]) =>
  spansOf(line).map(
    ([[x0, y0], [x1, y1]]): Quad => [
      [x0, 0, 0],
      [x1, 0, 0],
      [x1, y1, 0],
      [x0, y0, 0],
    ]
  );

export const TRIANGLE = made(
  [
    [
      [-0.5, 0, 0],
      [0.5, 0, 0],
      [0, 1, 0],
      [0, 1, 0],
    ],
  ],
  flatUv
);

export const TAPER = made(
  [
    [
      [-0.5, 0, 0],
      [0.5, 0, 0],
      [0.25, 1, 0],
      [-0.25, 1, 0],
    ],
  ],
  flatUv
);

const ARC = Array.from({ length: 11 }, (_, i) => {
  const angle = Math.PI * (1 - i / 10);
  return [Math.cos(angle), Math.sin(angle)] as const;
});
const spans = spansOf(ARC);

export const SPANDREL = made(
  spans.map(
    ([[x0, y0], [x1, y1]]): Quad => [
      [x0 / 2, y0 / 2, 0],
      [x1 / 2, y1 / 2, 0],
      [x1 / 2, 0.5, 0],
      [x0 / 2, 0.5, 0],
    ]
  ),
  ([x, y]) => [x + 0.5, y * 2]
);

const SOFFIT = made(
  spans.map(
    ([[x0, y0], [x1, y1]]): Quad => [
      [x0 / 2, y0 / 2, -1],
      [x1 / 2, y1 / 2, -1],
      [x1 / 2, y1 / 2, 0],
      [x0 / 2, y0 / 2, 0],
    ]
  ),
  ([x, , z]) => [x + 0.5, z + 1]
);

const RIM = 0.6;
export const ARCHIVOLT = made(
  spans.flatMap(([[x0, y0], [x1, y1]]): Quad[] => [
    [
      [x0 / 2, y0 / 2, 1],
      [x1 / 2, y1 / 2, 1],
      [x1 * RIM, y1 * RIM, 1],
      [x0 * RIM, y0 * RIM, 1],
    ],
    [
      [x0 * RIM, y0 * RIM, 1],
      [x1 * RIM, y1 * RIM, 1],
      [x1 * RIM, y1 * RIM, 0],
      [x0 * RIM, y0 * RIM, 0],
    ],
  ]),
  flatUv
);

export const HALF_DRUM = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true, -Math.PI / 2, Math.PI).translate(0, 0.5, 0);
export const BENT_PANE = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true, -0.26, 0.52).translate(0, 0.5, 0);
export const CONE = new THREE.ConeGeometry(1, 1, 12, 1, true).translate(0, 0.5, 0);
export const DRUM = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0);
export const DISC = new THREE.CircleGeometry(1, 16);
export const RING = new THREE.TorusGeometry(1, 0.08, 4, 14);
export const FINE_RING = new THREE.TorusGeometry(1, 0.08, 6, 32);

export interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The head is a half circle, included in `h`. */
  arched?: boolean;
  /** Of a flatter arch, also included in `h`. */
  rise?: number;
}

export const riseOf = ({ w, arched, rise = 0 }: Hole) => (arched ? w / 2 : rise);

const rings = new Map<string, THREE.BufferGeometry>();

export function bricksOver({ w, arched, rise }: Hole, thick: number): THREE.BufferGeometry {
  const up = riseOf({ x: 0, y: 0, h: 0, w, arched, rise });
  const key = `${w.toFixed(3)} ${up.toFixed(3)} ${thick}`;
  const known = rings.get(key);
  if (known) return known;
  const count = Math.max(9, Math.round((w * 1.1 + up) / 0.115)) | 1;
  const edge = (i: number, out: number): Point => {
    const t = (i / count) * 2 - 1;
    if (!up) return [t * (w / 2 + (out ? 0.13 : 0)), out ? thick : 0, 0];
    const angle = (Math.PI / 2) * (1 - t);
    return [Math.cos(angle) * (w / 2 + out * thick), Math.sin(angle) * (up + out * thick), 0];
  };
  const quads = Array.from({ length: count }, (_, i): Quad => [edge(i, 0), edge(i + 1, 0), edge(i + 1, 1), edge(i, 1)]);
  const ring = made(quads, flatUv);
  const tones = quads.flatMap((_, i) => {
    const tone = i % 2 ? 0.8 : 1 - ((i * 7) % 5) * 0.03;
    return Array.from({ length: 12 }, () => tone);
  });
  ring.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  rings.set(key, ring);
  return ring;
}

const curl = (x: number) => {
  const away = Math.abs(x) * 2;
  if (away < 0.36) return 0.66 + 0.34 * Math.sqrt(1 - (away / 0.36) ** 2);
  if (away < 0.72) return 0.34 + 0.32 * (1 - Math.sqrt(1 - ((0.72 - away) / 0.36) ** 2));
  return 0.12 + 0.22 * Math.sqrt(Math.max(0, 1 - ((away - 0.72) / 0.28) ** 2));
};
const CURL = Array.from({ length: 29 }, (_, i) => {
  const x = -0.5 * Math.cos((Math.PI * i) / 28);
  return [x, curl(x)] as const;
});

export const SCROLL = made(fieldUnder(CURL), flatUv);

export const SCROLL_RIM = made(
  spansOf(CURL).flatMap(([[x0, y0], [x1, y1]]): Quad[] => [
    [
      [x0, y0, 0],
      [x1, y1, 0],
      [x1, y1, -1],
      [x0, y0, -1],
    ],
    [
      [x0, y0 - 0.045, 0],
      [x1, y1 - 0.045, 0],
      [x1, y1, 0],
      [x0, y0, 0],
    ],
  ]),
  flatUv
);

export const GORE = new THREE.SphereGeometry(1, 3, 7, 0, Math.PI / 4, 0, Math.PI / 2);

export const within = (kit: StreetKit, reach: number) => kit.world(0, 0, 0).length() < reach;

export type Skin = (x0: number, y0: number, x1: number, y1: number) => void;

/** Holes above one another have to be equally wide. */
export function pierced(width: number, height: number, holes: readonly Hole[], skin: Skin) {
  const columns = new Map<number, Hole[]>();
  for (const hole of [...holes].sort((a, b) => a.y - b.y)) {
    const at = Math.round(hole.x * 1000);
    columns.set(at, [...(columns.get(at) ?? []), hole]);
  }
  let x = -width / 2;
  for (const column of [...columns.values()].sort(([a], [b]) => a.x - b.x)) {
    const [left, right] = [column[0].x - column[0].w / 2, column[0].x + column[0].w / 2];
    if (left > x + 0.001) skin(x, 0, left, height);
    let y = 0;
    for (const hole of column) {
      if (hole.y > y + 0.001) skin(left, y, right, hole.y);
      y = hole.y + hole.h;
    }
    if (y < height - 0.001) skin(left, y, right, height);
    x = right;
  }
  if (x < width / 2 - 0.001) skin(x, 0, width / 2, height);
}

/** `pierced` leaves arches square: each needs this to fill its corners. */
export function spandrels(kit: StreetKit, hole: Hole, colour: Shade) {
  const rise = riseOf(hole);
  if (!rise) return;
  const { x, w, y, h } = hole;
  const spring = y + h - rise;
  kit.shape(
    SPANDREL,
    'wall',
    colour,
    [x, spring, 0],
    [w, rise * 2, 1],
    [0, 0, 0],
    wallUv(x, spring, x + w, spring + rise)
  );
}

export function flanks(kit: StreetKit, foot: Shade, head: Shade, [x, y, z]: Point, [w, h, d]: Point, open?: 1 | -1) {
  const [l, r, n, f] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2];
  const uv = (from: number) => wallUv(from, y, from + d, y + h);
  if (open !== -1) kit.sheet('wall', foot, [l, y, f], [0, 0, d], [0, h, 0], head, uv(l));
  if (open !== 1) kit.sheet('wall', foot, [r, y, n], [0, 0, -d], [0, h, 0], head, uv(r));
  kit.sheet('wall', head, [l, y + h, n], [w, 0, 0], [0, 0, -d], head, wallUv(0, 0, w, d));
}

export function ledge(kit: StreetKit, colour: Shade, [x, y, z]: Point, [w, h, d]: Point) {
  const [l, r] = [x - w / 2, x + w / 2];
  const under = shade(colour).clone().multiplyScalar(0.62);
  kit.sheet('trim', colour, [l, y, z + d], [w, 0, 0], [0, h, 0]);
  kit.sheet('trim', under, [l, y, z], [w, 0, 0], [0, 0, d]);
  kit.sheet('trim', colour, [l, y + h, z + d], [w, 0, 0], [0, 0, -d]);
  if (d < 0.2 && !kit.fine) return;
  kit.sheet('trim', colour, [l, y, z], [0, 0, d], [0, h, 0]);
  kit.sheet('trim', colour, [r, y, z + d], [0, 0, -d], [0, h, 0]);
}

export function wallSkin(kit: StreetKit, foot: Shade, head = foot, height = 1): Skin {
  const [low, high] = [shade(foot), shade(head)];
  const tone = (y: number) => low.clone().lerp(high, Math.min(1, y / height));
  return (x0, y0, x1, y1) =>
    kit.sheet('wall', tone(y0), [x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], tone(y1), wallUv(x0, y0, x1, y1));
}

export function part([u0, v0, u1, v1]: UvRect, a: number, b: number, c: number, d: number): UvRect {
  return [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b, u0 + (u1 - u0) * c, v0 + (v1 - v0) * d];
}

const cuts = (from: number, to: number, step: number) => {
  const list = [from];
  for (let at = (Math.floor(from / step + 1e-6) + 1) * step; at < to - 1e-4; at += step) list.push(at);
  list.push(to);
  return list;
};

export function tiled(
  kit: StreetKit,
  colour: Shade,
  cell: UvRect,
  size: number,
  origin: Point,
  across: Point,
  up: Point,
  from: readonly [number, number] = [0, 0],
  top: Shade = colour,
  layer: 'cutout' | 'pane' = 'cutout'
) {
  const [width, height] = [Math.hypot(...across), Math.hypot(...up)];
  const [low, high] = [shade(colour), shade(top)];
  const xs = cuts(from[0], from[0] + width, size);
  const ys = cuts(from[1], from[1] + height, size);
  for (let i = 1; i < xs.length; i++) {
    for (let k = 1; k < ys.length; k++) {
      const [s0, s1] = [(xs[i - 1] - from[0]) / width, (xs[i] - from[0]) / width];
      const [t0, t1] = [(ys[k - 1] - from[1]) / height, (ys[k] - from[1]) / height];
      const [u, v] = [Math.floor(xs[i - 1] / size + 1e-6), Math.floor(ys[k - 1] / size + 1e-6)];
      const at = (axis: 0 | 1 | 2) => origin[axis] + across[axis] * s0 + up[axis] * t0;
      kit.sheet(
        layer,
        low.clone().lerp(high, t0),
        [at(0), at(1), at(2)],
        [across[0] * (s1 - s0), across[1] * (s1 - s0), across[2] * (s1 - s0)],
        [up[0] * (t1 - t0), up[1] * (t1 - t0), up[2] * (t1 - t0)],
        low.clone().lerp(high, t1),
        part(cell, xs[i - 1] / size - u, ys[k - 1] / size - v, xs[i] / size - u, ys[k] / size - v)
      );
    }
  }
}

export function reveal(
  kit: StreetKit,
  hole: Hole,
  depth: number,
  side: Shade,
  sill: Shade = side,
  layer: Layer = 'trim'
) {
  const { x, y, w, h } = hole;
  const [l, r] = [x - w / 2, x + w / 2];
  const rise = riseOf(hole);
  const straight = h - rise;
  const dark = shade(side).clone().multiplyScalar(0.55);
  kit.sheet(layer, dark, [l, y, 0], [0, 0, -depth], [0, straight, 0], side);
  kit.sheet(layer, dark, [r, y, -depth], [0, 0, depth], [0, straight, 0], side);
  kit.sheet(layer, sill, [l, y, 0], [w, 0, 0], [0, 0, -depth]);
  if (rise) kit.shape(SOFFIT, layer, dark, [x, y + straight, 0], [w, rise * 2, depth]);
  else kit.sheet(layer, dark, [l, y + h, -depth], [w, 0, 0], [0, 0, depth]);
}

export function beam(
  kit: StreetKit,
  layer: Layer,
  colour: Shade,
  [x0, y0, x1, y1]: readonly [number, number, number, number],
  z: number,
  out: number
) {
  const [w, h] = [x1 - x0, y1 - y0];
  const face = shade(colour);
  const under = face.clone().multiplyScalar(0.5);
  kit.sheet(layer, face, [x0, y0, z + out], [w, 0, 0], [0, h, 0]);
  if (w > h) {
    kit.sheet(layer, under, [x0, y0, z], [w, 0, 0], [0, 0, out]);
    kit.sheet(layer, face.clone().multiplyScalar(1.12), [x0, y1, z + out], [w, 0, 0], [0, 0, -out]);
    return;
  }
  const flank = face.clone().multiplyScalar(0.75);
  kit.sheet(layer, flank, [x0, y0, z], [0, 0, out], [0, h, 0]);
  kit.sheet(layer, flank, [x1, y0, z + out], [0, 0, -out], [0, h, 0]);
}

export function leaning([x, y, z]: Point, lean: number, nod: number, tip: number): THREE.Matrix4 {
  return new THREE.Matrix4()
    .makeBasis(new THREE.Vector3(1, tip, 0), new THREE.Vector3(lean, 1, nod), new THREE.Vector3(0, 0, 1))
    .setPosition(x, y, z);
}
