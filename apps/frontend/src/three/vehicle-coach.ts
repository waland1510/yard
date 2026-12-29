import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Cell, cell, type Swatch, swatch } from './vehicle-atlas';
import { type Print, printSheet } from './vehicle-prints';
import { surface } from './vehicle-shell';

export type Layer = 'paint' | 'accent' | 'parts' | 'lamps' | 'saloon' | 'glass' | 'prints';
export type Coachwork = Partial<Record<Layer, THREE.BufferGeometry>>;
type Point = readonly [number, number, number];

interface WheelSpec {
  side: 1 | -1;
  at: Point;
  radius: number;
  width: number;
  rim: Cell;
  rimShare?: number;
  steer?: number;
}

export interface LampSpec {
  layer: 'lamps' | 'parts';
  lens: Cell | Swatch;
  bezel: Swatch;
  radius: number;
}

const CELL_NAMES = new Set<string>(['headlamp', 'tail', 'mesh', 'louvre']);
const isCell = (name: Cell | Swatch): name is Cell => CELL_NAMES.has(name);

export function chamfered(w: number, h: number, d: number, radius: number): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(radius, ...half);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const corner = (axis: number, signs: readonly number[]) => {
    let place = axis * 8;
    signs.forEach((sign, k) => {
      if (sign > 0) place += 1 << k;
    });
    return place;
  };
  for (let axis = 0; axis < 3; axis++) {
    for (let bits = 0; bits < 8; bits++) {
      const signs = [0, 1, 2].map((k) => ((bits >> k) & 1 ? 1 : -1));
      position.push(...signs.map((sign, k) => sign * (half[k] - (k === axis ? 0 : r))));
      normal.push(...signs.map((sign, k) => (k === axis ? sign : 0)));
      const [across, up] = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1];
      uv.push((signs[across] + 1) / 2, (signs[up] + 1) / 2);
    }
  }
  const point = (i: number) => new THREE.Vector3().fromArray(position, i * 3);
  const tri = (a: number, b: number, c: number) => {
    const [p, q, s] = [point(a), point(b), point(c)];
    const facing = q.clone().sub(p).cross(s.clone().sub(p));
    index.push(...(facing.dot(p.add(q).add(s)) > 0 ? [a, b, c] : [a, c, b]));
  };
  const quad = (a: number, b: number, c: number, e: number) => {
    tri(a, b, c);
    tri(b, e, c);
  };
  for (const s of [-1, 1]) {
    quad(corner(0, [s, -1, -1]), corner(0, [s, 1, -1]), corner(0, [s, -1, 1]), corner(0, [s, 1, 1]));
    quad(corner(1, [-1, s, -1]), corner(1, [1, s, -1]), corner(1, [-1, s, 1]), corner(1, [1, s, 1]));
    quad(corner(2, [-1, -1, s]), corner(2, [1, -1, s]), corner(2, [-1, 1, s]), corner(2, [1, 1, s]));
    for (const t of [-1, 1]) {
      quad(corner(0, [s, t, -1]), corner(0, [s, t, 1]), corner(1, [s, t, -1]), corner(1, [s, t, 1]));
      quad(corner(0, [s, -1, t]), corner(0, [s, 1, t]), corner(2, [s, -1, t]), corner(2, [s, 1, t]));
      quad(corner(1, [-1, s, t]), corner(1, [1, s, t]), corner(2, [-1, s, t]), corner(2, [1, s, t]));
      for (const u of [-1, 1]) tri(corner(0, [s, t, u]), corner(1, [s, t, u]), corner(2, [s, t, u]));
    }
  }
  return surface(position, uv, index, normal);
}

const TILE_SPAN = 1.2;

export function gridUv(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const flank = Math.abs(normal.getX(i)) > 0.6;
    const flat = Math.abs(normal.getY(i)) > 0.6;
    const [u, v] = [flank ? position.getZ(i) : position.getX(i), flat ? position.getZ(i) : position.getY(i)];
    uv.setXY(i, u / TILE_SPAN, v / TILE_SPAN);
  }
  return geometry;
}

/** Pairs are radius and x, turned about the X axis. */
export function turned(
  profile: readonly (readonly [number, number])[],
  segments: number,
  texture: (turn: number, step: number, radius: number, segment: number) => readonly [number, number]
): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const n = profile.length;
  for (let s = 0; s <= segments; s++) {
    const turn = (s / segments) * Math.PI * 2;
    profile.forEach(([r, x], i) => {
      position.push(x, Math.cos(turn) * r, Math.sin(turn) * r);
      uv.push(...texture(turn, i / (n - 1), r, s));
    });
  }
  for (let s = 0; s < segments; s++) {
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [s * n + i, s * n + i + 1];
      index.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const geometry = surface(position, uv, index);
  geometry.computeVertexNormals();
  const { normal } = geometry.attributes;
  for (let i = 0; i < n; i++) {
    const seam = new THREE.Vector3()
      .fromBufferAttribute(normal, i)
      .add(new THREE.Vector3().fromBufferAttribute(normal, segments * n + i))
      .normalize();
    for (const k of [i, segments * n + i]) normal.setXYZ(k, seam.x, seam.y, seam.z);
  }
  return geometry;
}

export class CoachKit {
  private readonly piles = new Map<Layer, THREE.BufferGeometry[]>();

  constructor(readonly fine: boolean) {}

  add(layer: Layer, geometry: THREE.BufferGeometry, place?: THREE.Matrix4): this {
    if (place) geometry.applyMatrix4(place);
    if (!geometry.index) {
      geometry.setIndex(Array.from({ length: geometry.getAttribute('position').count }, (_, i) => i));
    }
    const pile = this.piles.get(layer);
    if (pile) pile.push(geometry);
    else this.piles.set(layer, [geometry]);
    return this;
  }

  trim(name: Swatch, geometry: THREE.BufferGeometry, place?: THREE.Matrix4): this {
    return this.add('parts', swatch(geometry, name), place);
  }

  box(
    name: Swatch,
    size: Point,
    at: Point,
    { round = 0, turn = [0, 0, 0], layer = 'parts' }: { round?: number; turn?: Point; layer?: Layer } = {}
  ): this {
    const block = round > 0 && this.fine ? chamfered(...size, round) : new THREE.BoxGeometry(...size);
    const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at);
    return this.add(layer, swatch(block, name), place);
  }

  rod(name: Swatch, from: THREE.Vector3, to: THREE.Vector3, radius: number, layer: Layer = 'parts'): this {
    const along = to.clone().sub(from);
    const rod = new THREE.CylinderGeometry(radius, radius, along.length(), this.fine ? 8 : 5, 1);
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
    const middle = from.clone().add(to).multiplyScalar(0.5);
    return this.add(layer, swatch(rod, name), new THREE.Matrix4().compose(middle, turn, new THREE.Vector3(1, 1, 1)));
  }

  print(name: Print, at: Point, turn = 0): this {
    return this.add('prints', printSheet(name), new THREE.Matrix4().makeRotationY(turn).setPosition(...at));
  }

  /** It faces +Z until `place` seats it. */
  lamp({ layer, lens, bezel, radius }: LampSpec, place: THREE.Matrix4): this {
    const segments = this.fine ? 20 : 10;
    const toFront = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
    const ring = turned(
      this.fine
        ? [
            [radius * 1.16, -0.05],
            [radius * 1.18, 0],
            [radius * 1.08, 0.022],
            [radius, 0.008],
          ]
        : [
            [radius * 1.16, -0.05],
            [radius, 0.012],
          ],
      segments,
      () => [0, 0]
    ).applyMatrix4(toFront);
    this.add('parts', swatch(ring, bezel), place);
    const dome = turned(
      this.fine
        ? [
            [radius, 0.006],
            [radius * 0.7, 0.03],
            [0, 0.045],
          ]
        : [
            [radius, 0.006],
            [0, 0.03],
          ],
      segments,
      (turn, _, r) => [0.5 + (Math.sin(turn) * r) / radius / 2.05, 0.5 + (Math.cos(turn) * r) / radius / 2.05]
    ).applyMatrix4(toFront);
    return this.add(layer, isCell(lens) ? cell(dome, lens) : swatch(dome, lens), place.clone());
  }

  wheel({ side, at, radius: r, width: w, rim, rimShare = 0.64, steer = 0 }: WheelSpec): this {
    const segments = this.fine ? 28 : 12;
    const half = w / 2;
    const hub = r * rimShare;
    const place = new THREE.Matrix4()
      .makeRotationY((side === 1 ? 0 : Math.PI) + steer)
      .setPosition(at[0], at[1], at[2]);
    const tread = turned(
      this.fine
        ? [
            [r * 0.93, -half],
            [r * 0.985, -half * 0.86],
            [r, 0],
            [r * 0.985, half * 0.86],
            [r * 0.95, half * 0.98],
          ]
        : [
            [r * 0.96, -half],
            [r, 0],
            [r * 0.96, half],
          ],
      segments,
      (_, step, __, s) => [s % 2, step]
    );
    this.add('parts', cell(tread, 'tread'), place);
    const wall = turned(
      this.fine
        ? [
            [r * 0.95, half * 0.98],
            [r * 0.86, half + w * 0.035],
            [r * 0.74, half + w * 0.03],
            [hub, half - w * 0.02],
          ]
        : [
            [r * 0.96, half],
            [hub, half],
          ],
      segments,
      (turn, step) => [turn / (Math.PI * 2), 1 - step]
    );
    this.add('parts', cell(wall, 'wall'), place.clone());
    const dish = turned(
      this.fine
        ? [
            [hub, half - w * 0.02],
            [hub * 0.93, half + w * 0.03],
            [hub * 0.86, half - w * 0.16],
            [hub * 0.5, half - w * 0.12],
            [hub * 0.42, half + w * 0.02],
            [0, half + w * 0.05],
          ]
        : [
            [hub, half],
            [hub * 0.8, half - w * 0.12],
            [0, half],
          ],
      segments,
      (turn, _, radius) => [0.5 + (Math.sin(turn) * radius) / hub / 2, 0.5 + (Math.cos(turn) * radius) / hub / 2]
    );
    this.add('parts', cell(dish, rim), place.clone());
    if (this.fine) {
      const back = new THREE.CircleGeometry(r * 0.94, 16).rotateY(-Math.PI / 2).translate(-half, 0, 0);
      this.add('parts', swatch(back, 'underside'), place.clone());
    }
    return this;
  }

  /** `outer` may follow a side that is not flat. */
  well(
    side: 1 | -1,
    z: number,
    y: number,
    radius: number,
    outer: number | ((z: number, y: number) => number),
    inner: number,
    floor: number
  ): this {
    const segments = this.fine ? 14 : 8;
    const reach = typeof outer === 'number' ? () => outer : outer;
    const dip = Math.asin(THREE.MathUtils.clamp((y - floor) / radius, 0, 1));
    const position: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const turn = -dip + (i / segments) * (Math.PI + dip * 2);
      const [dz, dy] = [Math.cos(turn) * radius, Math.sin(turn) * radius];
      position.push(side * reach(z + dz, y + dy), y + dy, z + dz, side * inner, y + dy, z + dz);
      if (i === segments) break;
      const a = i * 2;
      index.push(...(side === 1 ? [a, a + 1, a + 2, a + 1, a + 3, a + 2] : [a, a + 2, a + 1, a + 1, a + 2, a + 3]));
    }
    const centre = position.length / 3;
    position.push(side * inner, y, z);
    for (let i = 0; i < segments; i++) {
      const [a, b] = [i * 2 + 1, i * 2 + 3];
      index.push(...(side === 1 ? [centre, b, a] : [centre, a, b]));
    }
    const well = surface(position, new Array((position.length / 3) * 2).fill(0), index);
    well.computeVertexNormals();
    return this.add('parts', swatch(well, 'underside'));
  }

  finish(): Coachwork {
    const done: Coachwork = {};
    for (const [layer, pieces] of this.piles) {
      done[layer] = mergeGeometries(pieces);
      for (const piece of pieces) piece.dispose();
    }
    return done;
  }
}

const drawn = new Map<string, Coachwork>();

/** `draw` runs once per `key`, which must name all that varies. Callers free their copy. */
export function coachwork(key: string, fine: boolean, draw: (kit: CoachKit) => void): Coachwork {
  const id = `${key}-${fine ? 'fine' : 'plain'}`;
  let master = drawn.get(id);
  if (!master) {
    const kit = new CoachKit(fine);
    draw(kit);
    master = kit.finish();
    drawn.set(id, master);
  }
  return Object.fromEntries(Object.entries(master).map(([layer, geometry]) => [layer, geometry.clone()]));
}
