import * as THREE from 'three';
import type { Point, StreetKit } from '../street-kit';

export const TIN = {
  teal: 0x147a72,
  deep: 0x0d4a4d,
  saffron: 0xf0a32e,
  coral: 0xe2563a,
  cream: 0xf3e4c2,
  navy: 0x1c2b4f,
  gold: 0xe0a93a,
  ink: 0x14110f,
} as const;

/** One cross-section: where its middle is in the plane x = 0, and how far it reaches sideways and upwards. */
export type Station = readonly [y: number, z: number, wide: number, high: number];

const blend = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

function between(stations: readonly Station[], along: number): Station {
  const far = along * (stations.length - 1);
  const i = Math.min(stations.length - 2, Math.floor(far));
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => stations[Math.max(0, Math.min(stations.length - 1, k))]);
  const of = (k: 0 | 1 | 2 | 3) => blend(a[k], b[k], c[k], d[k], far - i);
  return [of(0), of(1), Math.max(0.001, of(2)), Math.max(0.001, of(3))];
}

/** Pressed tin round a bent path. `paint` is asked once for each panel, so that colours meet at a sharp edge. */
export function pressed(
  stations: readonly Station[],
  [rings, sides]: readonly [number, number],
  paint: (along: number, turn: number) => number
): THREE.BufferGeometry {
  const smooth = new THREE.BufferGeometry();
  const spots: number[] = [];
  const index: number[] = [];
  const hoops = Array.from({ length: rings + 1 }, (_, i) => between(stations, i / rings));
  hoops.forEach(([y, z, wide, high], i) => {
    const [before, after] = [hoops[Math.max(0, i - 1)], hoops[Math.min(rings, i + 1)]];
    const [dy, dz] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dy, dz) || 1;
    for (let k = 0; k < sides; k++) {
      const turn = (k / sides) * Math.PI * 2;
      const lift = Math.cos(turn) * high;
      spots.push(Math.sin(turn) * wide, y + (dz / long) * lift, z - (dy / long) * lift);
    }
  });
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)];
      index.push(a, a + sides, b, b, a + sides, b + sides);
    }
  smooth.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  smooth.setIndex(index);
  smooth.computeVertexNormals();
  const panels = smooth.toNonIndexed();
  smooth.dispose();
  const colours: number[] = [];
  const hue = new THREE.Color();
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      hue.set(paint((i + 0.5) / rings, (k + 0.5) / sides));
      for (let corner = 0; corner < 6; corner++) colours.push(hue.r, hue.g, hue.b);
    }
  panels.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return panels;
}

const ORBS = [new THREE.SphereGeometry(1, 10, 7), new THREE.SphereGeometry(1, 18, 11)];
const BARRELS = [
  new THREE.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2),
  new THREE.CylinderGeometry(1, 1, 1, 24).rotateZ(Math.PI / 2),
];

export const orb = (
  kit: StreetKit,
  fine: boolean,
  colour: number | THREE.Color,
  at: Point,
  size: Point,
  tilt: Point = [0, 0, 0]
) => kit.shape(ORBS[Number(fine)], 'solid', colour, at, size, tilt);

/** A drum lying along x. */
export const barrel = (
  kit: StreetKit,
  fine: boolean,
  colour: number | THREE.Color,
  at: Point,
  radius: number,
  long: number
) => kit.shape(BARRELS[Number(fine)], 'solid', colour, at, [long, radius, radius]);

export function put(kit: StreetKit, shape: THREE.BufferGeometry, at: Point = [0, 0, 0], tilt: Point = [0, 0, 0]) {
  kit.shape(shape, 'solid', 0xffffff, at, [1, 1, 1], tilt);
  shape.dispose();
}

export function eye(kit: StreetKit, fine: boolean, [x, y, z]: Point, size: number, lid = 0) {
  for (const side of [-1, 1]) {
    barrel(kit, fine, 0xfffaf0, [side * x, y, z], size, 0.08);
    barrel(kit, fine, TIN.ink, [side * (x + 0.03), y - size * 0.1, z + size * 0.25], size * 0.52, 0.08);
    barrel(kit, fine, 0xffffff, [side * (x + 0.05), y + size * 0.12, z + size * 0.42], size * 0.16, 0.08);
    if (lid) kit.slab('solid', TIN.deep, [side * (x + 0.04), y + size * 0.55, z], [0.12, size * lid, size * 2.1]);
  }
}

export function enamel() {
  const paint = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.28,
    envMapIntensity: 1.2,
    side: THREE.DoubleSide,
  });
  paint.userData.surface = 'none';
  return paint;
}
