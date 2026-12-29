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

export function roundTrip(fine: boolean): number[] {
  const quarter = cuts(0, AROUND / 4 - STRAIGHT_Z / 2, fine ? 10 : 4);
  const rest = quarter.slice(1);
  return [
    ...quarter,
    ...quarter.map((s) => AROUND / 2 - s).reverse(),
    ...rest.map((s) => AROUND / 2 + s),
    ...rest.map((s) => AROUND - s).reverse(),
  ];
}

/** Must not cross the middle of the nose, where the way round starts again at 0. */
export interface Hole {
  from: number;
  to: number;
  low: number;
  high: number;
  curved?: boolean;
}

const home = (along: number) => ((along % AROUND) + AROUND) % AROUND;
const sorted = (values: readonly number[]) =>
  [...values].sort((a, b) => a - b).filter((value, i, all) => i === 0 || value - all[i - 1] > 1e-4);

export function skin(heights: readonly number[], holes: readonly Hole[], stops: readonly number[], lift = 0) {
  const [low, high] = [heights[0], heights[heights.length - 1]];
  const open = holes
    .filter((hole) => hole.high > low + 1e-4 && hole.low < high - 1e-4)
    .map((hole) => ({ ...hole, from: home(hole.from), to: home(hole.to) }));
  const round = sorted([...stops, ...open.flatMap(({ from, to }) => [from, to])]);
  const edges = open.flatMap((hole) => [hole.low, hole.high]).filter((y) => y > low && y < high);
  const up = sorted([...heights, ...edges]);

  const position: number[] = [];
  const index: number[] = [];
  const count = round.length;
  for (const y of up) for (const s of round) position.push(...onBody(s, y, lift).toArray());
  for (let i = 0; i < up.length - 1; i++) {
    const y = (up[i] + up[i + 1]) / 2;
    for (let k = 0; k < count; k++) {
      const s = k + 1 < count ? (round[k] + round[k + 1]) / 2 : home((round[k] + round[0] + AROUND) / 2);
      if (open.some((hole) => s > hole.from && s < hole.to && y > hole.low && y < hole.high)) continue;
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

export type Ring = readonly [y: number, side: number, end: number];

export const ROOF: readonly Ring[] = [
  [CAR.eaves, 0, 0],
  [2.68, 0.05, 0.05],
  [2.8, 0.2, 0.18],
  [2.88, 0.42, 0.42],
  [2.94, 0.75, 0.95],
  [2.97, 1.05, 1.7],
];

export const onRoof = ([y, side, end]: Ring, along: number, lift = 0): readonly [number, number, number] => {
  const { nx, nz } = edgeAt(along);
  const eave = onBody(along, CAR.eaves, lift);
  const x = Math.sign(eave.x) * Math.max(0, Math.abs(eave.x) - Math.abs(nx) * side);
  return [x, y, Math.sign(eave.z) * Math.max(0, Math.abs(eave.z) - Math.abs(nz) * end)];
};

export function dome(rings: readonly Ring[], stops: readonly number[], lift = 0): THREE.BufferGeometry {
  const position = rings.flatMap((ring) => stops.flatMap((along) => onRoof(ring, along, lift)));
  const index: number[] = [];
  const count = stops.length;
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

/** Where the middle of the +x flank, the tail and the -x flank lie on the way round. */
export const FLANK = { near: AROUND / 4, tail: AROUND / 2, far: (AROUND * 3) / 4 } as const;
export const FLAT = STRAIGHT_Z;

export const alongAt = (side: number, z: number) => (side > 0 ? FLANK.near - z : FLANK.far + z);

export const inFlank = (side: number, [z0, z1]: readonly [number, number], low: number, high: number): Hole => {
  const [from, to] = [alongAt(side, z0), alongAt(side, z1)];
  return { from: Math.min(from, to), to: Math.max(from, to), low, high };
};

/** An upright in one piece would not follow the lean of the body. */
export const pieces = (low: number, high: number) => Math.ceil((high - low) / 0.18);

export function rim({ from, to, low, high, curved }: Hole, wide: number, lift: number, fine: boolean) {
  const across = curved ? (fine ? 6 : 2) : 1;
  const up = pieces(low, high);
  return [
    sheet([from - wide, to + wide], [low - wide, low], lift, [across, 1]),
    sheet([from - wide, to + wide], [high, high + wide], lift, [across, 1]),
    sheet([from - wide, from], [low, high], lift, [1, up]),
    sheet([to, to + wide], [low, high], lift, [1, up]),
  ];
}

export function reveal({ from, to, low, high, curved }: Hole, [out, inner]: readonly [number, number], fine: boolean) {
  const across = cuts(from, to, curved ? (fine ? 6 : 2) : 1);
  const [back, forth] = [[...across].reverse(), cuts(low, high, pieces(low, high)).slice(1, -1)];
  const round = [
    ...across.map((s) => [s, low]),
    ...forth.map((y) => [to, y]),
    ...back.map((s) => [s, high]),
    ...forth.reverse().map((y) => [from, y]),
    [from, low],
  ];
  const position = round.flatMap(([s, y]) => [...onBody(s, y, out).toArray(), ...onBody(s, y, inner).toArray()]);
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setIndex(round.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]));
  const flat = made.toNonIndexed();
  made.dispose();
  flat.computeVertexNormals();
  return flat;
}
