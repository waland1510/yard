import * as THREE from 'three';
import { isLine, sketched } from './goods-sketch';
import { GROUND_TILE } from './ground-surfaces';
import type { Steps } from './in-turns';
import type { LampSpec, LampSpot } from './lamp-light';
import { MeshBatch, type UvRect } from './mesh-batch';
import { makeRng } from './rng';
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

export interface Stall {
  middle: THREE.Vector3;
  sketch: ReadonlyMap<Layer, readonly [from: number, to: number]>;
  build: () => ReadonlyMap<Layer, MeshBatch>;
}

/** Must stay below a crouched eye (`TALL.low` in stroll.ts), or open bottoms are seen. */
const OVERHEAD = 0.9;
const PORCH = { deep: 1.2, high: 2.6 };
const COVERED = {
  none: { back: false, top: false, bottom: false },
  byAWall: { back: true, top: false, bottom: false },
  underALedge: { back: true, top: true, bottom: false },
  onAShelf: { back: true, top: false, bottom: true },
} as const;
/** Nobody may get farther from the crossing than this: beyond it, blocks lack a side. */
const REACH = 60;
const HAIR = 0.001;

/**
 * Builds a street out of a few drawing layers. Coordinates are local to the current frame: x runs
 * along a frontage, y up, and z out of the wall towards the road.
 */
export class StreetKit {
  readonly layers = new Map<Layer, MeshBatch>();
  readonly lamps: LampSpot[] = [];
  readonly glazing = new Glazing();
  readonly stalls: Stall[] = [];
  private stallAway: number | null = null;
  private frame = new THREE.Matrix4();
  private house: THREE.Matrix4 | null = null;
  private readonly local = new THREE.Matrix4();
  private readonly spot = new THREE.Vector3();
  private readonly size = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();

  /** `extra` feeds the detail that only the fine tier draws, so that both tiers lay out the same street. */
  constructor(
    readonly fine = false,
    readonly extra: () => number = () => 0.5,
    private readonly sketchesStalls = false
  ) {}

  layer(name: Layer): MeshBatch {
    const kept = this.keptAs(name);
    const known = this.layers.get(kept);
    if (known) return known;
    const made = new MeshBatch();
    this.layers.set(kept, made);
    return made;
  }

  private keptAs(name: Layer): Layer {
    return name === 'offbeat' && this.sketchesStalls && !this.fine ? 'beat' : name;
  }

  at(x: number, y: number, z: number, yaw: number, draw: () => void) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    draw();
    this.frame = outer;
  }

  /** While `steps` pause, nobody else may draw with this kit: its frame stays set. */
  *atInTurns(x: number, y: number, z: number, yaw: number, steps: Steps<void>): Steps<void> {
    const outer = this.frame;
    this.frame = outer.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    yield* steps;
    this.frame = outer;
  }

  /** Leaves out backs and bottoms behind z = 0: not for anything that is seen from behind. */
  frontage(draw: () => void) {
    const outer = this.house;
    this.house = this.frame.clone().invert();
    draw();
    this.house = outer;
  }

  private isTurnedAway(axis: 'x' | 'z', side: 1 | -1, at: number): boolean {
    const e = this.frame.elements;
    const [x, y, z] = axis === 'x' ? [e[0], e[1], e[2]] : [e[8], e[9], e[10]];
    if (Math.abs(y) > 0.01) return false;
    return side * (e[12] * x + e[14] * z + at * (x * x + z * z)) > REACH * Math.hypot(x, z);
  }

  private behindFront(x: number, y: number, z: number): number | null {
    if (!this.house) return null;
    const [turn, own] = [this.house.elements, this.frame.elements];
    if (turn[2] * own[8] + turn[10] * own[10] < 0.7) return null;
    return -this.spot.set(x, y, z).applyMatrix4(this.frame).applyMatrix4(this.house).z;
  }

  within(local: THREE.Matrix4, draw: () => void) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(local);
    draw();
    this.frame = outer;
  }

  start(frame: THREE.Matrix4) {
    this.frame = frame;
  }

  /** `draw` runs again later, so it may depend on nothing but its kit. `afar` has to be empty. */
  stall(draw: (kit: StreetKit) => void, { plain = false, afar }: { plain?: boolean; afar?: StreetKit } = {}) {
    if (!this.sketchesStalls || !(this.fine || afar)) {
      draw(this);
      return;
    }
    const frame = this.frame.clone();
    const middle = this.world(0, 0, 0);
    const seed = Math.abs(Math.round(middle.x * 1009) * 7919 + Math.round(middle.z * 1013) * 104729);
    const drawn = (away: number) => {
      const kit = (away > 0 && afar) || new StreetKit(this.fine && (away === 0 || !plain), makeRng(seed));
      kit.start(frame);
      kit.stallAway = kit === afar ? null : away;
      draw(kit);
      return kit;
    };
    const { layers, lamps } = drawn(Math.max(1, Math.hypot(middle.x, middle.z)));
    this.lamps.push(...lamps);
    const sketch = new Map<Layer, readonly [number, number]>();
    for (const [layer, batch] of layers) {
      const kept = this.keptAs(layer);
      const whole = this.layer(kept);
      const [from] = sketch.get(kept) ?? [whole.size];
      whole.join(batch);
      sketch.set(kept, [from, whole.size]);
    }
    this.stalls.push({ middle, sketch, build: () => drawn(0).layers });
  }

  seenFrom(x = 0, y = 0, z = 0): number {
    if (this.stallAway === null) return this.world(x, y, z).length();
    return this.stallAway === 0 ? 0 : Number.POSITIVE_INFINITY;
  }

  world(x: number, y: number, z: number): THREE.Vector3 {
    return new THREE.Vector3(x, y, z).applyMatrix4(this.frame);
  }

  light(spec: LampSpec, [x, y, z]: Point) {
    if (spec.intensity > 0) this.lamps.push({ ...spec, position: this.world(x, y, z) });
  }

  private put(source: THREE.BufferGeometry, layer: Layer, colour: Shade, rect?: UvRect) {
    const form = this.stallAway ? sketched(source, this.size, this.stallAway, layer === 'glow') : source;
    if (!form) return;
    this.place(form, layer, colour, this.local.compose(this.spot, this.turn, this.size).premultiply(this.frame), rect);
  }

  protected place(
    source: THREE.BufferGeometry,
    layer: Layer,
    colour: Shade,
    matrix: THREE.Matrix4,
    rect?: UvRect
  ): void {
    this.layer(layer).add(source, matrix, shade(colour), rect);
  }

  box(layer: Layer, colour: Shade, at: Point, size: Point, top?: Shade) {
    this.block(layer, colour, at, size, top, 'none');
  }

  relief(layer: Layer, colour: Shade, at: Point, size: Point, top?: Shade) {
    this.block(layer, colour, at, size, top, 'byAWall');
  }

  tooth(layer: Layer, colour: Shade, at: Point, size: Point) {
    this.block(layer, colour, at, size, colour, 'underALedge');
  }

  shelved(layer: Layer, colour: Shade, at: Point, size: Point) {
    this.block(layer, colour, at, size, colour, 'onAShelf');
  }

  private block(
    layer: Layer,
    colour: Shade,
    [x, y, z]: Point,
    [w, h, d]: Point,
    top: Shade = colour,
    covered: keyof typeof COVERED
  ) {
    if (this.stallAway && isLine(w, h, d, this.stallAway)) return;
    const hidden = COVERED[covered];
    const [a, b] = [shade(colour), shade(top)];
    const [l, r, n, f] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2];
    const tile = TILE[layer];
    const uv = (s: number, t: number, from = 0): UvRect =>
      tile ? [from / tile, y / tile, (from + s) / tile, (y + t) / tile] : [0, 0, 1, 1];
    const batch = this.layer(layer);
    if (!this.isTurnedAway('z', 1, n)) batch.face(this.frame, [l, y, n], [w, 0, 0], [0, h, 0], a, b, uv(w, h, l));
    if (!this.isTurnedAway('x', -1, l)) batch.face(this.frame, [l, y, f], [0, 0, d], [0, h, 0], a, b, uv(d, h, l));
    if (!this.isTurnedAway('x', 1, r)) batch.face(this.frame, [r, y, n], [0, 0, -d], [0, h, 0], a, b, uv(d, h, r));
    if (!hidden.top) batch.face(this.frame, [l, y + h, n], [w, 0, 0], [0, 0, -d], b, b, uv(w, d));
    const base = this.frame.elements[13] + y;
    const inside = base > PORCH.high ? -0.02 : PORCH.deep;
    const [front, back] = [this.behindFront(x, y, n), this.behindFront(x, y, f)];
    if (!hidden.back && !(back !== null && back > inside) && !this.isTurnedAway('z', -1, f))
      batch.face(this.frame, [r, y, f], [-w, 0, 0], [0, h, 0], a, b, uv(w, h, x));
    const isPost = h > 2.5 * Math.max(w, d);
    const away = Math.max(1, this.world(x, 0, z).setY(0).length() - REACH / 2);
    const isSeen = !hidden.bottom && !isPost && base > OVERHEAD && (d * base) / away ** 2 > HAIR;
    if (isSeen && !(front !== null && front > inside))
      batch.face(this.frame, [l, y, f], [w, 0, 0], [0, 0, d], a, a, uv(w, d, x));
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
