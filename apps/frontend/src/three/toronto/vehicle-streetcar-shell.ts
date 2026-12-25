import * as THREE from 'three';

export const CAR = { half: 1.2, long: 4.3, floor: 0.42, eaves: 2.52, top: 3.02 } as const;
const CORNER = 0.92;

const [STRAIGHT_X, STRAIGHT_Z] = [(CAR.half - CORNER) * 2, (CAR.long - CORNER) * 2];
const ARC = (Math.PI / 2) * CORNER;
export const AROUND = 2 * (STRAIGHT_X + STRAIGHT_Z) + 4 * ARC;

interface Edge {
  x: number;
  z: number;
  /** Outwards. */
  nx: number;
  nz: number;
}

/** Metres round the car from the middle of its nose, towards +x. */
export function edgeAt(along: number): Edge {
  let s = ((along % AROUND) + AROUND) % AROUND;
  const mirror = s > AROUND / 2 ? -1 : 1;
  if (mirror < 0) s = AROUND - s;
  const flat = STRAIGHT_X / 2;
  const out = (x: number, z: number, nx: number, nz: number): Edge => ({ x: x * mirror, z, nx: nx * mirror, nz });
  if (s <= flat) return out(s, CAR.long, 0, 1);
  s -= flat;
  const corner = (turn: number, z: number, way: 1 | -1) => {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    return way > 0
      ? out(CAR.half - CORNER + sin * CORNER, z + cos * CORNER, sin, cos)
      : out(CAR.half - CORNER + cos * CORNER, z - sin * CORNER, cos, -sin);
  };
  if (s <= ARC) return corner(s / CORNER, CAR.long - CORNER, 1);
  s -= ARC;
  if (s <= STRAIGHT_Z) return out(CAR.half, CAR.long - CORNER - s, 1, 0);
  s -= STRAIGHT_Z;
  if (s <= ARC) return corner(s / CORNER, CORNER - CAR.long, -1);
  s -= ARC;
  return out(flat - s, -CAR.long, 0, -1);
}

/** How far the body has drawn in at a height, on the flanks and at the ends: it leans back above the waist. */
function drawnIn(y: number): readonly [side: number, end: number] {
  if (y < 0.72) return [0.05 * ((0.72 - y) / 0.3) ** 2, 0.1 * ((0.72 - y) / 0.3) ** 2];
  if (y <= 1.52) return [0, 0];
  const up = (y - 1.52) / (CAR.eaves - 1.52);
  return [0.05 * up, 0.3 * up ** 1.2];
}

export function onBody(along: number, y: number, lift = 0): THREE.Vector3 {
  const { x, z, nx, nz } = edgeAt(along);
  const [side, end] = drawnIn(y);
  return new THREE.Vector3(x - nx * side + nx * lift, y, z - nz * end + nz * lift);
}

export const cuts = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

/** A sheet over the body between two distances round it and two heights; uv runs from 0 to 1, read from outside. */
export function sheet(
  [from, to]: readonly [number, number],
  [low, high]: readonly [number, number],
  lift: number,
  [across, up]: readonly [number, number]
): THREE.BufferGeometry {
  const made = new THREE.PlaneGeometry(1, 1, across, up);
  const { position } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + 0.5;
    const v = position.getY(i) + 0.5;
    const { x, y, z } = onBody(from + (to - from) * u, low + (high - low) * v, lift);
    position.setXYZ(i, x, y, z);
  }
  made.computeVertexNormals();
  return made;
}

const ROOF: readonly (readonly [y: number, side: number, end: number])[] = [
  [CAR.eaves, 0, 0],
  [2.68, 0.05, 0.05],
  [2.8, 0.2, 0.18],
  [2.88, 0.42, 0.42],
  [2.94, 0.75, 0.95],
  [2.97, 1.05, 1.7],
];

/** The roof between two of its rings. */
export function roofBand(from: number, to: number, stops: readonly number[]): THREE.BufferGeometry {
  const rings = ROOF.slice(from, to + 1);
  const position: number[] = [];
  const index: number[] = [];
  const count = stops.length;
  for (const [y, side, end] of rings) {
    for (const s of stops) {
      const { nx, nz } = edgeAt(s);
      const eave = onBody(s, CAR.eaves);
      const x = Math.sign(eave.x) * Math.max(0, Math.abs(eave.x) - Math.abs(nx) * side);
      const z = Math.sign(eave.z) * Math.max(0, Math.abs(eave.z) - Math.abs(nz) * end);
      position.push(x, y, z);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < count; k++) {
      const [a, b] = [i * count + k, i * count + ((k + 1) % count)];
      index.push(a, b, a + count, b, b + count, a + count);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

export const ROOF_RINGS = ROOF.length - 1;
/** Where the middle of the +x flank, the tail and the -x flank lie on the way round. */
export const FLANK = { near: AROUND / 4, tail: AROUND / 2, far: (AROUND * 3) / 4 } as const;
export const FLAT = STRAIGHT_Z;
