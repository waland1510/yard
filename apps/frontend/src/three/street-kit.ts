import * as THREE from 'three';
import { GROUND_TILE } from './ground-surfaces';
import type { LampSpec, LampSpot } from './lamp-light';
import { MeshBatch, type UvRect } from './mesh-batch';
import { Glazing, type Outlook } from './room-glass';
import { WALL_TILE } from './wall-relief';

export type Layer =
  | 'road'
  | 'paving'
  | 'grass'
  | 'wall'
  | 'solid'
  | 'trim'
  | 'pane'
  | 'cutout'
  | 'leaf'
  | 'bark'
  | 'iron'
  | 'mark'
  | 'cloth'
  | 'ware'
  | 'glass'
  | 'glow'
  | 'pulse'
  | 'beat'
  | 'offbeat';
export const LIT_LAYERS: ReadonlySet<Layer> = new Set(['glow', 'pulse', 'beat', 'offbeat']);

export type Point = readonly [number, number, number];
export type Shade = number | THREE.Color;

const UPRIGHT = new THREE.Matrix4().makeRotationX(Math.PI / 2);
const TILE: Partial<Record<Layer, number>> = {
  road: GROUND_TILE.asphalt,
  paving: GROUND_TILE.paving,
  grass: GROUND_TILE.grass,
  wall: WALL_TILE,
};

const CUBE = new THREE.BoxGeometry();
const BALL = new THREE.SphereGeometry(1, 8, 5);
const CLUMP = new THREE.IcosahedronGeometry(1, 1);
const BUD = new THREE.IcosahedronGeometry(1, 0);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
const POST = new THREE.CylinderGeometry(1, 1, 1, 8);
export const DOME = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
export const BULB = new THREE.OctahedronGeometry(1);
const UP = new THREE.Vector3(0, 1, 0);

const shades = new Map<number, THREE.Color>();

export function shade(colour: Shade): THREE.Color {
  if (typeof colour !== 'number') return colour;
  const known = shades.get(colour);
  if (known) return known;
  const made = new THREE.Color(colour);
  shades.set(colour, made);
  return made;
}

export const wallUv = (x0: number, y0: number, x1: number, y1: number): UvRect => [
  x0 / WALL_TILE,
  y0 / WALL_TILE,
  x1 / WALL_TILE,
  y1 / WALL_TILE,
];

export function lit(colour: number, strength: number): THREE.Color {
  return new THREE.Color(colour).multiplyScalar(strength);
}

export function tinted(colour: number, by: number): THREE.Color {
  return new THREE.Color(colour).multiplyScalar(by);
}

/**
 * Builds a street out of a few drawing layers. Coordinates are local to the current frame: x runs
 * along a frontage, y up, and z out of the wall towards the road.
 */
export class StreetKit {
  readonly layers = new Map<Layer, MeshBatch>();
  readonly lamps: LampSpot[] = [];
  readonly glazing = new Glazing();
  private frame = new THREE.Matrix4();
  private readonly local = new THREE.Matrix4();
  private readonly spot = new THREE.Vector3();
  private readonly size = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();

  /** `extra` feeds the detail that only the fine tier draws, so that both tiers lay out the same street. */
  constructor(
    readonly fine = false,
    readonly extra: () => number = () => 0.5
  ) {}

  layer(name: Layer): MeshBatch {
    const known = this.layers.get(name);
    if (known) return known;
    const made = new MeshBatch();
    this.layers.set(name, made);
    return made;
  }

  at(x: number, y: number, z: number, yaw: number, draw: () => void) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    draw();
    this.frame = outer;
  }

  within(local: THREE.Matrix4, draw: () => void) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(local);
    draw();
    this.frame = outer;
  }

  world(x: number, y: number, z: number): THREE.Vector3 {
    return new THREE.Vector3(x, y, z).applyMatrix4(this.frame);
  }

  light(spec: LampSpec, [x, y, z]: Point) {
    if (spec.intensity > 0) this.lamps.push({ ...spec, position: this.world(x, y, z) });
  }

  private put(source: THREE.BufferGeometry, layer: Layer, colour: Shade, rect?: UvRect) {
    this.local.compose(this.spot, this.turn, this.size).premultiply(this.frame);
    this.layer(layer).add(source, this.local, shade(colour), rect);
  }

  /** An upright block standing on `y`, without the bottom and back nobody sees. */
  box(layer: Layer, colour: Shade, [x, y, z]: Point, [w, h, d]: Point, top: Shade = colour) {
    const [a, b] = [shade(colour), shade(top)];
    const [l, r, n, f] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2];
    const tile = TILE[layer];
    const uv = (s: number, t: number, from = 0): UvRect =>
      tile ? [from / tile, y / tile, (from + s) / tile, (y + t) / tile] : [0, 0, 1, 1];
    const batch = this.layer(layer);
    batch.face(this.frame, [l, y, n], [w, 0, 0], [0, h, 0], a, b, uv(w, h, l));
    batch.face(this.frame, [l, y, f], [0, 0, d], [0, h, 0], a, b, uv(d, h, l));
    batch.face(this.frame, [r, y, n], [0, 0, -d], [0, h, 0], a, b, uv(d, h, r));
    batch.face(this.frame, [l, y + h, n], [w, 0, 0], [0, 0, -d], b, b, uv(w, d));
  }

  slab(layer: Layer, colour: Shade, [x, y, z]: Point, size: Point, tilt: Point = [0, 0, 0]) {
    this.spot.set(x, y, z);
    this.size.set(...size);
    this.turn.setFromEuler(this.euler.set(...tilt));
    this.put(CUBE, layer, colour);
  }

  floor(layer: Layer, colour: Shade, x0: number, z0: number, x1: number, z1: number, y: number) {
    const tile = TILE[layer] ?? 1;
    this.layer(layer).face(this.frame, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], shade(colour), shade(colour), [
      x0 / tile,
      -z1 / tile,
      x1 / tile,
      -z0 / tile,
    ]);
  }

  /** Points run anticlockwise from above, and the first must see all the others. */
  ground(layer: Layer, colour: Shade, points: readonly Point[]) {
    this.layer(layer).fan(this.frame, points, shade(colour), TILE[layer] ?? 1);
  }

  outline(layer: Layer, colour: Shade, points: readonly (readonly [x: number, y: number])[]) {
    this.within(UPRIGHT, () =>
      this.ground(
        layer,
        colour,
        points.map(([x, y]) => [x, 0, -y] as const)
      )
    );
  }

  pane(rect: UvRect, x: number, y: number, z: number, w: number, h: number, colour: Shade = 0xffffff) {
    this.layer('pane').face(this.frame, [x - w / 2, y, z], [w, 0, 0], [0, h, 0], shade(colour), shade(colour), rect);
  }

  room(outlook: Outlook, at: Point, size: readonly [width: number, height: number], luck = this.extra()) {
    this.glazing.pane(this.frame, outlook, at, size, luck);
  }

  /** Four corners in any plane, anticlockwise from the bottom left. */
  sheet(layer: Layer, colour: Shade, origin: Point, across: Point, up: Point, top: Shade = colour, rect?: UvRect) {
    this.layer(layer).face(this.frame, origin, across, up, shade(colour), shade(top), rect);
  }

  card(
    colour: Shade,
    centre: THREE.Vector3,
    normal: THREE.Vector3,
    turn: THREE.Quaternion,
    size: number,
    rect: UvRect
  ) {
    const across = new THREE.Vector3(size, 0, 0).applyQuaternion(turn);
    const up = new THREE.Vector3(0, size, 0).applyQuaternion(turn);
    this.layer('cutout').card(this.frame, centre, across, up, normal, shade(colour), rect);
  }

  rod(layer: Layer, colour: Shade, a: Point, b: Point, radius: number) {
    this.span(ROD, layer, colour, a, b, radius);
  }

  private span(source: THREE.BufferGeometry, layer: Layer, colour: Shade, a: Point, b: Point, radius: number) {
    const run = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.spot.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.size.set(radius, run.length(), radius);
    this.turn.setFromUnitVectors(UP, run.normalize());
    this.put(source, layer, colour);
  }

  post(layer: Layer, colour: Shade, [x, y, z]: Point, radius: number, height: number) {
    this.span(POST, layer, colour, [x, y, z], [x, y + height, z], radius);
  }

  ball(layer: Layer, colour: Shade, [x, y, z]: Point, [w, h, d]: Point) {
    this.spot.set(x, y, z);
    this.size.set(w, h, d);
    this.turn.identity();
    this.put(BALL, layer, colour);
  }

  clump(layer: Layer, colour: Shade, [x, y, z]: Point, [w, h, d]: Point, spin = 0) {
    this.spot.set(x, y, z);
    this.size.set(w, h, d);
    this.turn.setFromEuler(this.euler.set(spin * 0.7, spin, 0));
    this.put(CLUMP, layer, colour);
  }

  bud(layer: Layer, colour: Shade, [x, y, z]: Point, size: number, spin: number) {
    this.spot.set(x, y, z);
    this.size.setScalar(size);
    this.turn.setFromEuler(this.euler.set(spin, spin * 2, 0));
    this.put(BUD, layer, colour);
  }

  shape(
    source: THREE.BufferGeometry,
    layer: Layer,
    colour: Shade,
    [x, y, z]: Point,
    size: Point,
    tilt: Point = [0, 0, 0],
    rect?: UvRect
  ) {
    this.spot.set(x, y, z);
    this.size.set(...size);
    this.turn.setFromEuler(this.euler.set(...tilt));
    this.put(source, layer, colour, rect);
  }
}
