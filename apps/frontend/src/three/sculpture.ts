import * as THREE from 'three';
import { atOnce, type Steps } from './in-turns';
import type { Point } from './street-kit';

/** Distance to the surface, negative inside. */
export type Field = (x: number, y: number, z: number) => number;

export interface Lump {
  at: Point;
  size: Point;
  nod?: number;
}

export interface Limb {
  from: Point;
  to: Point;
  thick: readonly [from: number, to: number];
}

// Math.hypot costs some twenty times as much, and a lion asks for it over a million times.
export const span = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);

export const melt = (a: number, b: number, soft: number) => {
  const near = Math.max(soft - Math.abs(a - b), 0) / soft;
  return Math.min(a, b) - near * near * soft * 0.25;
};

function lump({ at: [cx, cy, cz], size: [w, h, d], nod = 0 }: Lump): Field {
  const [sin, cos] = [Math.sin(nod), Math.cos(nod)];
  return (x, y, z) => {
    const [u, up, out] = [x - cx, y - cy, z - cz];
    const [v, t] = [up * cos + out * sin, out * cos - up * sin];
    const far = span(u / w, v / h, t / d);
    const steep = span(u / (w * w), v / (h * h), t / (d * d));
    return steep < 1e-6 ? -Math.min(w, h, d) : (far * (far - 1)) / steep;
  };
}

function limb({ from, to, thick: [a, b] }: Limb): Field {
  const run = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const square = run[0] ** 2 + run[1] ** 2 + run[2] ** 2;
  return (x, y, z) => {
    const [u, v, w] = [x - from[0], y - from[1], z - from[2]];
    const share = Math.min(1, Math.max(0, (u * run[0] + v * run[1] + w * run[2]) / square));
    return span(u - run[0] * share, v - run[1] * share, w - run[2] * share) - (a + (b - a) * share);
  };
}

/** `soft` is the blend at every joint in metres; 0 gives NaN. */
export function clay(parts: readonly (Lump | Limb)[], soft: number): Field {
  const forms = parts.map((part) => ('size' in part ? lump(part) : limb(part)));
  return (x, y, z) => {
    let near = forms[0](x, y, z);
    for (let i = 1; i < forms.length; i++) near = melt(near, forms[i](x, y, z), soft);
    return near;
  };
}

const BLOCK = 8;
const SLICES = 6;
const CORNERS = 512;
const REACH = Math.sqrt(3) * 1.2;
const HOLLOW = 0.14;
const AROUND = [
  [1, -1, -1],
  [-1, -1, 1],
  [-1, 1, -1],
  [1, 1, 1],
] as const;
const EDGES = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
] as const;

function* sampled(field: Field, low: Point, [nx, ny, nz]: Point, cell: number): Steps<Float32Array> {
  const values = new Float32Array(nx * ny * nz);
  const fill = (a: number, b: number, c: number, size: number) => {
    const half = (size - 1) / 2;
    const middle = field(low[0] + (a + half) * cell, low[1] + (b + half) * cell, low[2] + (c + half) * cell);
    // Blocks far from the surface are skipped, so a field must not change much faster than distance does.
    if (size === 1 || Math.abs(middle) > (half + 1) * REACH * cell) {
      for (let k = c; k < Math.min(nz, c + size); k++) {
        for (let j = b; j < Math.min(ny, b + size); j++) {
          const row = nx * (j + ny * k);
          values.fill(middle, row + a, row + Math.min(nx, a + size));
        }
      }
      return;
    }
    const step = size / 2;
    for (let k = c; k < Math.min(nz, c + size); k += step)
      for (let j = b; j < Math.min(ny, b + size); j += step)
        for (let i = a; i < Math.min(nx, a + size); i += step) fill(i, j, k, step);
  };
  for (let c = 0; c < nz; c += BLOCK) {
    for (let b = 0; b < ny; b += BLOCK) {
      for (let a = 0; a < nx; a += BLOCK) fill(a, b, c, BLOCK);
      yield;
    }
  }
  return values;
}

export interface Cast {
  low: Point;
  high: Point;
  /** Halving it takes at least four times as long. */
  cell: number;
  colour: THREE.Color;
  patina: THREE.Color;
}

const casts = new WeakMap<Field, Map<string, THREE.BufferGeometry>>();

/** Takes 0.1 s and is cached by the `field` object, so build a field once, not per call. */
export function sculpt(field: Field, cast: Cast): THREE.BufferGeometry {
  return atOnce(sculptAhead(field, cast)).clone();
}

export function* sculptAhead(field: Field, cast: Cast): Steps<THREE.BufferGeometry> {
  const kept = casts.get(field) ?? new Map<string, THREE.BufferGeometry>();
  casts.set(field, kept);
  const like = JSON.stringify(cast);
  const master = kept.get(like) ?? (yield* carve(field, cast));
  kept.set(like, master);
  return master;
}

function* carve(field: Field, { low, high, cell, colour, patina }: Cast): Steps<THREE.BufferGeometry> {
  const [nx, ny, nz] = [0, 1, 2].map((axis) => Math.ceil((high[axis] - low[axis]) / cell) + 2);
  const values = yield* sampled(field, low, [nx, ny, nz], cell);
  const vertex = new Int32Array(values.length).fill(-1);
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const steps = [1, nx, nx * ny];
  const position: number[] = [];
  const index: number[] = [];
  const at = [0, 0, 0];
  for (let k = 0; k < nz - 1; k++) {
    if (k % SLICES === 0) yield;
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const base = i + nx * (j + ny * k);
        if (Math.abs(values[base]) > REACH * 1.3 * cell) continue;
        let inside = 0;
        for (const step of corner) if (values[base + step] < 0) inside++;
        if (inside === 0 || inside === 8) continue;
        at.fill(0);
        let cuts = 0;
        for (const [a, b] of EDGES) {
          const [from, to] = [values[base + corner[a]], values[base + corner[b]]];
          if (from < 0 === to < 0) continue;
          const share = from / (from - to);
          for (let axis = 0; axis < 3; axis++) {
            const [p, q] = [(a >> axis) & 1, (b >> axis) & 1];
            at[axis] += p + (q - p) * share;
          }
          cuts++;
        }
        vertex[base] = position.length / 3;
        position.push(
          low[0] + (i + at[0] / cuts) * cell,
          low[1] + (j + at[1] / cuts) * cell,
          low[2] + (k + at[2] / cuts) * cell
        );
      }
    }
  }
  for (let k = 1; k < nz - 1; k++) {
    if (k % SLICES === 0) yield;
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const base = i + nx * (j + ny * k);
        const here = values[base] < 0;
        for (let axis = 0; axis < 3; axis++) {
          if (values[base + steps[axis]] < 0 === here) continue;
          const [u, v] = [steps[(axis + 1) % 3], steps[(axis + 2) % 3]];
          const quad = [vertex[base - u - v], vertex[base - v], vertex[base], vertex[base - u]];
          if (!here) quad.reverse();
          index.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
        }
      }
    }
  }

  const count = position.length / 3;
  const [normal, paint, uv] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 2)];
  const [slope, tone] = [new THREE.Vector3(), new THREE.Color()];
  const step = cell * 0.4;
  for (let i = 0; i < count; i++) {
    if (i % CORNERS === 0) yield;
    const [x, y, z] = [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
    slope.set(0, 0, 0);
    for (const [u, v, w] of AROUND) {
      const rise = field(x + u * step, y + v * step, z + w * step);
      slope.set(slope.x + u * rise, slope.y + v * rise, slope.z + w * rise);
    }
    slope.normalize().toArray(normal, i * 3);
    const open = field(x + slope.x * HOLLOW, y + slope.y * HOLLOW, z + slope.z * HOLLOW) / HOLLOW;
    tone
      .copy(patina)
      .lerp(colour, THREE.MathUtils.smoothstep(open, 0.25, 0.95))
      .toArray(paint, i * 3);
    uv.set([x, y], i * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  geometry.setIndex(index);
  return geometry;
}
