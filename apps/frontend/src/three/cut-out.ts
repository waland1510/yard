import * as THREE from 'three';
import type { Outline, Shell, ShellFace } from './vehicle-shell';

/** Must start with the position: the numbers in `SEEN` count on that. */
type Corner = readonly number[];

function cleft(polygon: readonly Corner[], inwards: (corner: Corner) => number): [Corner[], Corner[]] {
  const inner: Corner[] = [];
  const outer: Corner[] = [];
  polygon.forEach((corner, i) => {
    const next = polygon[(i + 1) % polygon.length];
    const [here, there] = [inwards(corner), inwards(next)];
    if (here >= 0) inner.push(corner);
    if (here <= 0) outer.push(corner);
    if (here * there >= 0) return;
    const share = here / (here - there);
    const cut = corner.map((value, k) => value + (next[k] - value) * share);
    inner.push(cut);
    outer.push(cut);
  });
  return [inner, outer];
}

const fan = (polygon: readonly Corner[]) =>
  polygon.slice(2).flatMap((corner, i) => [polygon[0], polygon[i + 1], corner]);

export interface Cut {
  rest: THREE.BufferGeometry;
  piece: THREE.BufferGeometry;
}

export interface Flank {
  axis: 'x' | 'y' | 'z';
  side: 1 | -1;
  beyond: number;
}

const SEEN = { x: [2, 1, 0], y: [0, 2, 1], z: [0, 1, 2] } as const;

/** The outline must be convex and run from its first axis in `SEEN` towards the second. */
export function cutOut(
  { attributes, index }: THREE.BufferGeometry,
  outline: Outline,
  { axis, side, beyond }: Flank
): Cut | null {
  const [across, up, out] = SEEN[axis];
  const counts = (at: number) => side * at > beyond;
  const names = ['position', ...Object.keys(attributes).filter((name) => name !== 'position')];
  const read = (i: number): Corner =>
    names.flatMap((name) => {
      const from = attributes[name];
      return Array.from({ length: from.itemSize }, (_, k) => from.getComponent(i, k));
    });
  const edges = outline.map(([a, b], i) => {
    const [toA, toB] = outline[(i + 1) % outline.length];
    return (corner: Corner) => (toA - a) * (corner[up] - b) - (toB - b) * (corner[across] - a);
  });
  const { min, max } = new THREE.Box2().setFromPoints(outline.map(([a, b]) => new THREE.Vector2(a, b)));
  const { position } = attributes;
  const near = (triangle: readonly number[]) => {
    if (!triangle.every((i) => counts(position.getComponent(i, out)))) return false;
    const [a, b] = [across, up].map((k) => triangle.map((i) => position.getComponent(i, k)));
    return Math.max(...a) > min.x && Math.min(...a) < max.x && Math.max(...b) > min.y && Math.min(...b) < max.y;
  };

  const kept: number[] = [];
  const added: Corner[] = [];
  const taken: Corner[] = [];
  const total = index?.count ?? position.count;
  for (let i = 0; i < total; i += 3) {
    const triangle = [i, i + 1, i + 2].map((k) => index?.getX(k) ?? k);
    if (!near(triangle)) {
      kept.push(...triangle);
      continue;
    }
    let left: readonly Corner[] = triangle.map(read);
    const off: Corner[][] = [];
    for (const inwards of edges) {
      const [inner, outer] = cleft(left, inwards);
      if (outer.length > 2) off.push(outer);
      left = inner;
      if (left.length < 3) break;
    }
    if (left.length < 3) {
      kept.push(...triangle);
      continue;
    }
    for (const polygon of off) added.push(...fan(polygon));
    taken.push(...fan(left));
  }
  if (taken.length === 0) return null;

  const made = (corners: readonly Corner[], old: number, corner: readonly number[]) => {
    const geometry = new THREE.BufferGeometry();
    let first = 0;
    for (const name of names) {
      const from = attributes[name];
      const size = from.itemSize;
      const values = new Float32Array((old + corners.length) * size);
      for (let i = 0; i < old; i++) for (let k = 0; k < size; k++) values[i * size + k] = from.getComponent(i, k);
      corners.forEach((each, i) => {
        for (let k = 0; k < size; k++) values[(old + i) * size + k] = each[first + k];
      });
      geometry.setAttribute(name, new THREE.BufferAttribute(values, size));
      first += size;
    }
    geometry.setIndex([...corner, ...corners.map((_, i) => old + i)]);
    return geometry;
  };
  return { rest: made(added, position.count, kept), piece: made(taken, 0, []) };
}

export type Hole = readonly [outline: Outline, flank: Flank];

export function withHoles(body: THREE.BufferGeometry, holes: readonly Hole[]): THREE.BufferGeometry {
  let left = body;
  for (const [outline, flank] of holes) {
    const cut = cutOut(left, outline, flank);
    if (!cut) continue;
    left.dispose();
    cut.piece.dispose();
    left = cut.rest;
  }
  return left;
}

export function holeIn(shell: Shell, face: Exclude<ShellFace, 'top'>, outline: Outline, beyond: number): Hole {
  const flank = face === 'left' || face === 'right';
  const seen = outline.map(([a, b]) => {
    const { x, y, z } = shell.at(face, a, b);
    return [flank ? z : x, y] as const;
  });
  return [seen, { axis: flank ? 'x' : 'z', side: face === 'left' || face === 'front' ? 1 : -1, beyond }];
}
