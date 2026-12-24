import * as THREE from 'three';
import type { Point } from '../street-kit';

/** One ring of a body that runs along z: half its width, half its height, its middle and its tone. */
export interface Rib {
  at: Point;
  size: readonly [number, number];
  tone: number;
}

const spline = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** Skin over ribs, closed at both ends. */
export function loft(ribs: readonly Rib[], sides: number, steps: number): THREE.BufferGeometry {
  const rib = (i: number) => ribs[Math.min(ribs.length - 1, Math.max(0, i))];
  const count = (ribs.length - 1) * steps;
  const path = Array.from({ length: count + 1 }, (_, n) => {
    const [i, t] = n === count ? [ribs.length - 2, 1] : [Math.floor(n / steps), (n % steps) / steps];
    const four = [rib(i - 1), rib(i), rib(i + 1), rib(i + 2)] as const;
    const along = (of: (r: Rib) => number) => spline(of(four[0]), of(four[1]), of(four[2]), of(four[3]), t);
    return {
      at: new THREE.Vector3(...[0, 1, 2].map((axis) => along((r) => r.at[axis]))),
      half: [0, 1].map((axis) =>
        Math.max(
          0.004,
          along((r) => r.size[axis])
        )
      ),
      tone: new THREE.Color(four[1].tone).lerp(new THREE.Color(four[2].tone), t),
    };
  });
  const [position, colour, index]: [number[], number[], number[]] = [[], [], []];
  const [way, up, spot] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  path.forEach(({ at, half: [wide, tall], tone }, n) => {
    way.subVectors(path[Math.min(count, n + 1)].at, path[Math.max(0, n - 1)].at).normalize();
    up.set(0, way.z, -way.y).normalize();
    for (let k = 0; k < sides; k++) {
      const angle = (k / sides) * Math.PI * 2;
      spot.copy(at).addScaledVector(up, Math.sin(angle) * tall);
      position.push(spot.x + Math.cos(angle) * wide, spot.y, spot.z);
      colour.push(tone.r, tone.g, tone.b);
      if (n === count) continue;
      const [a, b] = [n * sides + k, n * sides + ((k + 1) % sides)];
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  });
  for (let k = 1; k < sides - 1; k++) {
    index.push(0, k + 1, k);
    index.push(count * sides, count * sides + k, count * sides + k + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const outline = (t: number) =>
  [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16] as const;

/** A heart one unit to either side of its middle, starting at the notch. */
export const heartLine = (count: number) =>
  Array.from({ length: count }, (_, i) => outline(((i + 0.5) / count) * Math.PI * 2));

/** The same heart blown up like a cushion and sewn from gores. */
export function heartCushion(gores: number, across: number, rings: number, tones: readonly number[]) {
  const [position, colour, index]: [number[], number[], number[]] = [[], [], []];
  for (let g = 0; g < gores; g++) {
    const { r, g: green, b } = new THREE.Color(tones[g % tones.length]);
    for (let i = 0; i <= across; i++) {
      const [x, y] = outline(((g + i / across) / gores) * Math.PI * 2);
      for (let k = 0; k <= rings; k++) {
        const lean = (k / rings - 0.5) * Math.PI;
        const reach = Math.cos(lean) ** 0.8;
        position.push(x * reach, y * reach, Math.sin(lean) * 0.62);
        colour.push(r, green, b);
        if (i === across || k === rings) continue;
        const at = position.length / 3 - 1;
        const next = at + rings + 1;
        index.push(at, at + 1, next, next, at + 1, next + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A paper heart for things seen from afar: one unit across, standing on its point at y = 0 and facing z. */
export const PAPER_HEART = (() => {
  const line = heartLine(18);
  const geometry = new THREE.BufferGeometry();
  const at = [[0, 0.5, 0.06], ...line.map(([x, y]) => [x * 0.5, 0.53 + y * 0.5, 0])];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at.flat(), 3));
  geometry.setIndex(line.flatMap((_, i) => [0, ((i + 1) % line.length) + 1, i + 1]));
  geometry.computeVertexNormals();
  return geometry;
})();
