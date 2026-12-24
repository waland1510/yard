import * as THREE from 'three';
import type { Point } from './street-kit';

type Tone = number | THREE.Color;
export type Grid = readonly [columns: number, rows: number];
type Shading = (u: number, v: number) => Tone;

export const vec = ([x, y, z]: Point) => new THREE.Vector3(x, y, z);

export function woven(position: number[], colour: number[], index: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Seen from the side where u runs to the right and v up. */
export function knit(
  [columns, rows]: Grid,
  at: (u: number, v: number) => THREE.Vector3,
  tone: Shading = () => 1,
  closed = false
): THREE.BufferGeometry {
  const [position, colour, index]: number[][] = [[], [], []];
  const across = closed ? columns : columns + 1;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < across; i++) {
      const [u, v] = [i / columns, j / rows];
      const [spot, shown] = [at(u, v), tone(u, v)];
      position.push(spot.x, spot.y, spot.z);
      if (typeof shown === 'number') colour.push(shown, shown, shown);
      else colour.push(shown.r, shown.g, shown.b);
      if (i === columns || j === rows) continue;
      const [a, b] = [j * across + i, j * across + ((i + 1) % across)];
      index.push(a, b, b + across, a, b + across, a + across);
    }
  }
  return woven(position, colour, index);
}

/** The angle starts at the belly line. */
type Ring = (angle: number, lift?: number) => THREE.Vector3;

export interface Tube {
  long: number;
  ring: (s: number) => Ring;
  girth: (s: number) => number;
}

export type Girth = number | readonly [side: number, belly: number, back: number];

export function tube(
  path: readonly Point[],
  girths: readonly Girth[],
  bellies: readonly Point[] = [[0, -1, 0.01]]
): Tube {
  const curve = new THREE.CatmullRomCurve3(path.map(vec));
  curve.arcLengthDivisions = 60;
  const sizes = new THREE.CatmullRomCurve3(girths.map((r) => vec(typeof r === 'number' ? [r, r, r] : r)));
  const facing = new THREE.CatmullRomCurve3(bellies.map(vec));
  const long = curve.getLength();
  const share = (s: number) => curve.getUtoTmapping(0, THREE.MathUtils.clamp(s, 0, long));
  return {
    long,
    girth: (s) => sizes.getPoint(share(s)).x,
    ring: (s) => {
      const t = share(s);
      const [at, run, size] = [curve.getPoint(t), curve.getTangent(t), sizes.getPoint(t)];
      const belly = bellies.length > 1 ? facing.getPoint(t) : vec(bellies[0]);
      belly.addScaledVector(run, -belly.dot(run)).normalize();
      const side = new THREE.Vector3().crossVectors(run, belly);
      return (angle, lift = 0) => {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        return at
          .clone()
          .addScaledVector(side, sin * (size.x + lift))
          .addScaledVector(belly, cos * ((cos > 0 ? size.y : size.z) + lift));
      };
    },
  };
}

/** `hollow` sinks the belly line, so that a coarse skin stays under its plates. */
export function skin({ long, ring }: Tube, [sides, rings]: Grid, tone?: Shading, hollow = 0): THREE.BufferGeometry {
  const hoops = Array.from({ length: rings + 1 }, (_, j) => ring((j / rings) * long));
  const at = (u: number, v: number) => hoops[Math.round(v * rings)](u * Math.PI * 2, u === 0 ? -hollow : 0);
  return knit([sides, rings], at, tone, true);
}

export interface Coat {
  from: number;
  to: number;
  columns: number;
  span: readonly [number, number];
  /** Length of a row as a share of the girth. */
  row: number;
}

/** The tips point back to where the tube starts. */
export function scales({ ring, girth }: Tube, { from, to, columns, span: [near, far], row }: Coat) {
  const [position, colour, index]: number[][] = [[], [], []];
  const each = (far - near) / columns;
  let odd = 0;
  for (let s = from; s < to; odd = 0.5 - odd) {
    const step = THREE.MathUtils.clamp(girth(s) * row, 0.036, 0.115);
    const [root, waist, tip] = [ring(s + step * 0.85), ring(s - step * 0.2), ring(s - step * 0.9)];
    for (let k = 0; k < columns; k++) {
      const middle = near + (k + 0.25 + odd) * each;
      const [l, r] = [middle - each * 0.52, middle + each * 0.52];
      const base = position.length / 3;
      for (const [at, tone] of [
        [root(l), 0.42],
        [root(r), 0.42],
        [waist(r, step * 0.14), 0.85],
        [tip(middle, step * 0.24), 1.45],
        [waist(l, step * 0.14), 0.85],
      ] as const) {
        position.push(at.x, at.y, at.z);
        colour.push(tone, tone, tone);
      }
      index.push(base, base + 4, base + 1, base + 1, base + 4, base + 2, base + 4, base + 3, base + 2);
    }
    s += step;
  }
  return woven(position, colour, index);
}

export function plates({ ring, girth }: Tube, { from, to, columns, span: [near, far], row }: Coat) {
  const [position, colour, index]: number[][] = [[], [], []];
  for (let s = from; s < to; ) {
    const step = THREE.MathUtils.clamp(girth(s) * row, 0.05, 0.15);
    const lip = Math.min(girth(s) * 0.09, 0.022);
    const base = position.length / 3;
    for (let k = 0; k <= columns; k++) {
      const share = k / columns;
      const angle = near + (far - near) * share;
      const droop = step * 0.45 * Math.sin(share * Math.PI);
      const [top, brim] = [ring(s + step * 1.1 - droop), ring(s - step * 0.1 - droop)];
      for (const [at, tone] of [
        [top(angle, 0.004 - step * 0.1), 0.38],
        [brim(angle, lip), 1.4],
        [brim(angle, lip), 0.4],
        [brim(angle, -0.004), 0.15],
      ] as const) {
        position.push(at.x, at.y, at.z);
        colour.push(tone, tone, tone);
      }
      if (k === columns) continue;
      for (const side of [0, 2]) {
        const c = base + k * 4 + side;
        index.push(c, c + 1, c + 5, c, c + 5, c + 4);
      }
    }
    s += step;
  }
  return woven(position, colour, index);
}
