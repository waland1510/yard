import * as THREE from 'three';

export type Line = THREE.Vector2[];

const spot = (x: number, y: number) => new THREE.Vector2(x, y);

/** Strokes of block capitals, x and y in turn, on a field six high with y running down. */
const CAPITALS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  A: [
    [0, 6, 2, 0, 4, 6],
    [0.8, 4.1, 3.2, 4.1],
  ],
  B: [[0, 3, 3, 3, 4, 4, 4, 5, 3, 6, 0, 6, 0, 0, 2.8, 0, 3.7, 0.9, 3.7, 2.1, 2.8, 3]],
  C: [[4, 1.2, 2.9, 0, 1.2, 0, 0, 1.3, 0, 4.7, 1.2, 6, 2.9, 6, 4, 4.8]],
  D: [[0, 0, 0, 6, 2.5, 6, 4, 4.5, 4, 1.5, 2.5, 0, 0, 0]],
  E: [
    [3.6, 0, 0, 0, 0, 6, 3.6, 6],
    [0, 3, 3, 3],
  ],
  F: [
    [3.6, 0, 0, 0, 0, 6],
    [0, 3, 3, 3],
  ],
  G: [[4, 1.2, 2.9, 0, 1.2, 0, 0, 1.3, 0, 4.7, 1.2, 6, 4, 6, 4, 3.3, 2.4, 3.3]],
  H: [
    [0, 0, 0, 6],
    [4, 0, 4, 6],
    [0, 3, 4, 3],
  ],
  I: [[0, 0, 0, 6]],
  J: [[3, 0, 3, 4.8, 2, 6, 1, 6, 0, 4.8]],
  K: [
    [0, 0, 0, 6],
    [3.9, 0, 0.5, 3.3],
    [1.5, 2.6, 4, 6],
  ],
  L: [[0, 0, 0, 6, 3.4, 6]],
  M: [[0, 6, 0, 0, 2.5, 3.8, 5, 0, 5, 6]],
  N: [[0, 6, 0, 0, 4, 6, 4, 0]],
  O: [[1.3, 0, 3.1, 0, 4.4, 1.4, 4.4, 4.6, 3.1, 6, 1.3, 6, 0, 4.6, 0, 1.4, 1.3, 0]],
  P: [[0, 6, 0, 0, 2.8, 0, 3.9, 1, 3.9, 2.5, 2.8, 3.5, 0, 3.5]],
  Q: [
    [1.3, 0, 3.1, 0, 4.4, 1.4, 4.4, 4.6, 3.1, 6, 1.3, 6, 0, 4.6, 0, 1.4, 1.3, 0],
    [2.5, 4, 4.6, 6.4],
  ],
  R: [
    [0, 6, 0, 0, 2.8, 0, 3.9, 1, 3.9, 2.4, 2.8, 3.4, 0, 3.4],
    [2, 3.4, 4, 6],
  ],
  S: [[3.8, 1.1, 2.8, 0, 1.1, 0, 0, 1, 0, 2, 1.1, 3, 2.8, 3, 3.9, 4, 3.9, 5, 2.8, 6, 1.1, 6, 0, 4.9]],
  T: [
    [0, 0, 4, 0],
    [2, 0, 2, 6],
  ],
  U: [[0, 0, 0, 4.7, 1.2, 6, 2.8, 6, 4, 4.7, 4, 0]],
  V: [[0, 0, 2, 6, 4, 0]],
  W: [[0, 0, 1.5, 6, 2.9, 1.2, 4.3, 6, 5.8, 0]],
  X: [
    [0, 0, 4, 6],
    [4, 0, 0, 6],
  ],
  Y: [
    [0, 0, 2, 3.2, 4, 0],
    [2, 3.2, 2, 6],
  ],
  Z: [[0, 0, 3.8, 0, 0, 6, 3.8, 6]],
  0: [[1.1, 0, 2.7, 0, 3.8, 1.3, 3.8, 4.7, 2.7, 6, 1.1, 6, 0, 4.7, 0, 1.3, 1.1, 0]],
  1: [[0, 1.1, 1.4, 0, 1.4, 6]],
  2: [[0, 1.2, 1.1, 0, 2.7, 0, 3.8, 1.1, 3.8, 2.2, 0, 6, 3.9, 6]],
  5: [[3.6, 0, 0.2, 0, 0, 2.6, 2.7, 2.6, 3.8, 3.6, 3.8, 4.9, 2.7, 6, 1.1, 6, 0, 5]],
  "'": [[0, 0, 0, 1.5]],
  '.': [[0, 5.4, 0, 6]],
  ',': [[0.4, 5.3, 0, 6.9]],
  '?': [
    [0, 1.2, 1.1, 0, 2.7, 0, 3.8, 1.1, 3.8, 2.1, 2, 3.4, 2, 4.2],
    [2, 5.4, 2, 6],
  ],
};

const FIELD = 6;
const THICK = 1.3;
const APART = 2.05;
const SPACE = 1.6;
const CAP_HEIGHT = 0.7;

const wide = (letter: string) =>
  Math.max(0, ...(CAPITALS[letter] ?? []).flatMap((line) => line.filter((_, i) => i % 2 === 0)));

export function painted(text: string, size: number) {
  const unit = (size * CAP_HEIGHT) / FIELD;
  const strokes: (readonly [number, number])[][] = [];
  let on = THICK / 2;
  for (const letter of text) {
    if (letter === ' ') {
      on += SPACE;
      continue;
    }
    for (const line of CAPITALS[letter] ?? [])
      strokes.push(
        line.flatMap((x, i) => (i % 2 ? [] : [[(on + x) * unit, (line[i + 1] - FIELD / 2) * unit] as const]))
      );
    on += wide(letter) + APART;
  }
  const width = (on - APART + THICK / 2) * unit;
  return {
    width,
    thick: THICK * unit,
    strokes: strokes.map((line) => line.map(([x, y]) => [x - width / 2, y] as const)),
  };
}

const without = (line: Line): Line => line.filter((p, i) => i === 0 || p.distanceTo(line[i - 1]) > 1e-6);

export function ribbon(path: Line, half: number, round: boolean): Line[] {
  const line = without(path);
  if (line.length < 2) return [];
  const closed = line.length > 3 && line[0].distanceTo(line[line.length - 1]) < 1e-4;
  const points = closed ? line.slice(0, -1) : line;
  const last = points.length - 1;
  const rims = points.map((p, i) => {
    const before = i > 0 || closed ? points[(i + last) % points.length] : null;
    const after = i < last || closed ? points[(i + 1) % points.length] : null;
    const b = after?.clone().sub(p).normalize();
    const a = before ? p.clone().sub(before).normalize() : (b ?? spot(1, 0));
    const along = a
      .clone()
      .add(b ?? a)
      .normalize();
    const across = spot(-along.y, along.x);
    return across.multiplyScalar(half / Math.max(0.4, across.dot(spot(-a.y, a.x))));
  });
  const pieces = points.slice(0, closed ? undefined : -1).map((p, i) => {
    const j = (i + 1) % points.length;
    const [q, r, s] = [points[j], rims[i], rims[j]];
    return [p.clone().add(r), q.clone().add(s), q.clone().sub(s), p.clone().sub(r)];
  });
  if (closed || !round) return pieces;
  const cap = ({ x, y }: THREE.Vector2) =>
    Array.from({ length: 14 }, (_, i) => spot(x + Math.cos(i * 0.449) * half, y + Math.sin(i * 0.449) * half));
  return [...pieces, cap(points[0]), cap(points[last])];
}

const cutOut = new Map<string, THREE.BufferGeometry>();

export function stencil(text: string, size: number): THREE.BufferGeometry {
  const key = `${text} ${size}`;
  const known = cutOut.get(key);
  if (known) return known;
  const { strokes, thick } = painted(text, size);
  const position = strokes
    .flatMap((line) =>
      ribbon(
        line.map(([x, y]) => spot(x, -y)),
        thick / 2,
        false
      )
    )
    .flatMap(([a, b, c, d]) => [d, c, b, d, b, a].flatMap(({ x, y }) => [x, y, 0]));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  cutOut.set(key, geometry);
  return geometry;
}
