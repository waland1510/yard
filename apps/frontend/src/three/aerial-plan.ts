import type * as THREE from 'three';
import {
  BANK,
  BATTERSEA,
  BUCKINGHAM_PALACE,
  HYDE_PARK,
  LIVERPOOL_STREET,
  REGENTS_PARK,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  WATERLOO,
  WESTMINSTER,
} from '../core/map-data';
import { ALL_EDGES } from '../game/london-coords';
import type { Clearing } from './city-look';
import { RIVER, RIVER_HALF_WIDTH } from './night-river';
import { cityPosition } from './night-scale';
import { makeRng, pickFloat, pickFrom } from './rng';

type Rng = () => number;

/** `turn` is about Y, and the front of a building faces its own +Z. */
export interface Plot {
  x: number;
  z: number;
  turn: number;
  wide: number;
  deep: number;
  tall: number;
  seed: number;
  glow: number;
  shops: boolean;
}

export interface Road {
  a: THREE.Vector3;
  b: THREE.Vector3;
  length: number;
  turn: number;
  seed: number;
  /** Where it leaves one bank and reaches the other, measured from `a`. */
  bridge: readonly [number, number] | null;
}

interface Park {
  x: number;
  z: number;
  wide: number;
  deep: number;
  lake: boolean;
}

export type SightName = 'stPauls' | 'tower' | 'palace' | 'parliament' | 'powerStation' | 'wheel' | 'bridge';
export type Sight = Pick<Plot, 'x' | 'z' | 'turn'> & { name: SightName };

export interface AerialPlan {
  roads: Road[];
  frontages: Plot[];
  rows: Plot[];
  blocks: Plot[];
  towers: Plot[];
  outskirts: Plot[];
  parks: Park[];
  sights: Sight[];
  trees: number[];
  lamps: { at: number[]; major: number };
}

const CELL = 0.12;
const HALF = { x: 118, z: 98 };
const COLUMNS = Math.ceil((HALF.x * 2) / CELL);
const LINES = Math.ceil((HALF.z * 2) / CELL);
const TOWN = { x: 66, z: 50 };

export class Ground {
  private readonly taken = new Uint8Array(COLUMNS * LINES);

  private cell(x: number, z: number) {
    const [column, line] = [Math.floor((x + HALF.x) / CELL), Math.floor((z + HALF.z) / CELL)];
    return column < 0 || line < 0 || column >= COLUMNS || line >= LINES ? -1 : line * COLUMNS + column;
  }

  private every(x: number, z: number, turn: number, wide: number, deep: number, visit: (cell: number) => boolean) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [across, down] = [Math.ceil(wide / CELL), Math.ceil(deep / CELL)];
    for (let i = 0; i <= across; i++) {
      for (let k = 0; k <= down; k++) {
        const [u, v] = [(i / across - 0.5) * wide, (k / down - 0.5) * deep];
        if (!visit(this.cell(x + u * c + v * s, z - u * s + v * c))) return false;
      }
    }
    return true;
  }

  free(x: number, z: number, turn = 0, wide = 0.1, deep = 0.1) {
    return this.every(x, z, turn, wide, deep, (cell) => cell >= 0 && this.taken[cell] === 0);
  }

  take(x: number, z: number, turn: number, wide: number, deep: number) {
    this.every(x, z, turn, wide, deep, (cell) => {
      if (cell >= 0) this.taken[cell] = 1;
      return true;
    });
  }

  round(x: number, z: number, wide: number, deep = wide) {
    for (let u = -wide; u <= wide; u += CELL / 2) {
      const reach = deep * Math.sqrt(1 - (u / wide) ** 2);
      for (let v = -reach; v <= reach; v += CELL / 2) {
        const cell = this.cell(x + u, z + v);
        if (cell >= 0) this.taken[cell] = 1;
      }
    }
  }
}

const PARKS: readonly (Omit<Park, 'x' | 'z'> & { node: number; by: readonly [number, number] })[] = [
  { node: REGENTS_PARK, by: [-1.5, -4.6], wide: 7.5, deep: 4, lake: true },
  { node: HYDE_PARK, by: [-2.5, -2.5], wide: 2.1, deep: 2, lake: true },
  { node: HYDE_PARK, by: [2.5, -2.5], wide: 2, deep: 1.9, lake: false },
  { node: BUCKINGHAM_PALACE, by: [-3.4, 1.6], wide: 1.5, deep: 1.1, lake: true },
];

const SIGHTS: readonly {
  name: SightName;
  node: number;
  by: readonly [number, number];
  size: readonly [number, number];
}[] = [
  { name: 'stPauls', node: ST_PAULS, by: [1.9, 1.7], size: [2.5, 1.5] },
  { name: 'tower', node: TOWER_HILL, by: [2.1, 2], size: [2.5, 2.3] },
  { name: 'parliament', node: WESTMINSTER, by: [-0.8, 2.8], size: [3.3, 1] },
  { name: 'palace', node: BUCKINGHAM_PALACE, by: [-2, -1.4], size: [2.2, 1.1] },
  { name: 'powerStation', node: BATTERSEA, by: [2, 1.6], size: [1.9, 1.5] },
];

function layRoads(water: Ground): Road[] {
  const seen = new Set<string>();
  const rng = makeRng(0x20ad);
  return ALL_EDGES.flatMap(({ a: from, b: to, kind }) => {
    const key = `${Math.min(from, to)}:${Math.max(from, to)}`;
    if ((kind !== 'taxi' && kind !== 'bus') || seen.has(key)) return [];
    seen.add(key);
    const [a, b] = [cityPosition(from), cityPosition(to)];
    const length = a.distanceTo(b);
    const wet: number[] = [];
    for (let d = 0; d <= length; d += 0.1) {
      const at = a.clone().lerp(b, d / length);
      if (!water.free(at.x, at.z)) wet.push(d);
    }
    const bridge =
      wet.length > 4 ? ([Math.max(0, wet[0] - 0.15), Math.min(length, wet[wet.length - 1] + 0.15)] as const) : null;
    return [{ a, b, length, turn: Math.atan2(b.x - a.x, b.z - a.z), seed: rng(), bridge }];
  });
}

function nearest(ground: Ground, x: number, z: number, wide: number, deep: number) {
  const spots: { x: number; z: number; away: number }[] = [];
  for (let u = -3.2; u <= 3.2; u += 0.2)
    for (let v = -3.2; v <= 3.2; v += 0.2) spots.push({ x: x + u, z: z + v, away: Math.hypot(u, v) });
  spots.sort((p, q) => p.away - q.away);
  for (const spot of spots) {
    for (const turn of [0, Math.PI / 2]) {
      if (ground.free(spot.x, spot.z, turn, wide + 0.3, deep + 0.3)) return { x: spot.x, z: spot.z, turn };
    }
  }
  return null;
}

const ROW = { wide: 2.3, deep: 0.36, garden: 0.42, street: 0.32, gap: 0.26 };
const PATCH = 15;

function patches(rng: Rng) {
  const seeds: { x: number; z: number; turn: number }[] = [];
  for (let x = -HALF.x; x <= HALF.x; x += PATCH) {
    for (let z = -HALF.z; z <= HALF.z; z += PATCH) {
      seeds.push({
        x: x + pickFloat(rng, -5, 5),
        z: z + pickFloat(rng, -5, 5),
        turn: rng() < 0.45 ? pickFloat(rng, -0.1, 0.1) : pickFloat(rng, -0.7, 0.7),
      });
    }
  }
  const owner = (x: number, z: number) => {
    let [best, away] = [-1, Number.POSITIVE_INFINITY];
    seeds.forEach((seed, i) => {
      const d = (seed.x - x) ** 2 + (seed.z - z) ** 2;
      if (d < away) [best, away] = [i, d];
    });
    return best;
  };
  return { seeds, owner };
}

export function planLondon(clearings: readonly Clearing[] = []): AerialPlan {
  const ground = new Ground();
  const water = new Ground();
  for (const { x, z } of RIVER.getSpacedPoints(900)) {
    if (Math.abs(x) > HALF.x || Math.abs(z) > HALF.z) continue;
    ground.round(x, z, RIVER_HALF_WIDTH + 0.22);
    water.round(x, z, RIVER_HALF_WIDTH);
  }
  for (const { x, z, radius } of clearings) ground.round(x, z, radius);
  const roads = layRoads(water);
  const pave = (wide: number) => {
    for (const { a, b, turn, length } of roads) ground.take((a.x + b.x) / 2, (a.z + b.z) / 2, turn, wide, length);
  };
  pave(0.26);

  const rng = makeRng(24);
  const plan: AerialPlan = {
    roads,
    frontages: [],
    rows: [],
    blocks: [],
    towers: [],
    outskirts: [],
    parks: [],
    sights: [],
    trees: [],
    lamps: { at: [], major: 0 },
  };
  const build = (list: Plot[], plot: Omit<Plot, 'seed'>, room = 0.06) => {
    if (!ground.free(plot.x, plot.z, plot.turn, plot.wide + room, plot.deep + room)) return false;
    ground.take(plot.x, plot.z, plot.turn, plot.wide, plot.deep);
    list.push({ ...plot, seed: rng() });
    return true;
  };

  for (const { name, node, by, size } of SIGHTS) {
    const at = cityPosition(node);
    const spot = nearest(ground, at.x + by[0], at.z + by[1], ...size);
    if (!spot) continue;
    ground.take(spot.x, spot.z, spot.turn, size[0] + 0.3, size[1] + 0.3);
    plan.sights.push({ name, ...spot });
  }
  const wharf = cityPosition(WATERLOO);
  plan.sights.push({ name: 'wheel', x: wharf.x + 2.4, z: 34.5 - RIVER_HALF_WIDTH - 0.12, turn: 0 });
  ground.take(wharf.x + 2.4, 32.1, 0, 1.6, 0.7);
  const crossing = cityPosition(TOWER_BRIDGE);
  const spans = roads
    .filter(({ bridge }) => bridge)
    .map((road) => ({ road, away: Math.min(road.a.distanceTo(crossing), road.b.distanceTo(crossing)) }))
    .sort((p, q) => p.away - q.away);
  if (spans[0]?.road.bridge) {
    const { road } = spans[0];
    const middle = road.a
      .clone()
      .lerp(road.b, (road.bridge?.[0] ?? 0) / road.length / 2 + (road.bridge?.[1] ?? 0) / road.length / 2);
    plan.sights.push({ name: 'bridge', x: middle.x, z: middle.z, turn: road.turn });
  }

  for (const { node, by, wide, deep, lake } of PARKS) {
    const at = cityPosition(node);
    const park = { x: at.x + by[0], z: at.z + by[1], wide, deep, lake };
    plan.parks.push(park);
    for (let i = 0; i < wide * deep * 26; i++) {
      const [turn, out] = [rng() * Math.PI * 2, Math.sqrt(rng())];
      const [u, v] = [Math.cos(turn) * out, Math.sin(turn) * out];
      const pond = lake && Math.hypot((u - 0.1) / 0.5, (v + 0.1) / 0.24) < 1;
      const [x, z] = [park.x + u * wide, park.z + v * deep];
      if (!pond && out > 0.2 && ground.free(x, z)) plan.trees.push(x, z);
    }
    ground.round(park.x, park.z, wide, deep);
  }

  for (const { a, b, length, turn } of roads) {
    const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
    for (const side of [-1, 1]) {
      let d = 0.38 + rng() * 0.15;
      while (d < length - 0.6) {
        const wide = Math.min(pickFrom(rng, [0.62, 0.95, 1.25, 1.6]), length - 0.34 - d);
        const deep = pickFloat(rng, 0.38, 0.5);
        const [middle, out] = [d + wide / 2, side * (0.27 + deep / 2)];
        const placed = build(
          plan.frontages,
          {
            x: a.x + dx * middle + dz * out,
            z: a.z + dz * middle - dx * out,
            turn: turn - (side * Math.PI) / 2,
            wide,
            deep,
            tall: pickFloat(rng, 0.44, 0.74),
            glow: pickFloat(rng, 0.8, 1.25),
            shops: rng() < 0.62,
          },
          0
        );
        d += placed ? wide + (rng() < 0.2 ? 0.14 : 0.01) : 0.2;
      }
    }
    for (let d = 0.3, i = 0; d < length; d += 0.62, i++) {
      const out = i % 2 ? 0.2 : -0.2;
      plan.lamps.at.push(a.x + dx * d + dz * out, a.z + dz * d - dx * out);
    }
  }
  plan.lamps.major = plan.lamps.at.length / 2;
  pave(0.56);

  for (const [node, count, reach] of [
    [BANK, 24, 6],
    [LIVERPOOL_STREET, 20, 6],
  ]) {
    const heart = cityPosition(node);
    for (let i = 0; i < count * 5 && plan.towers.length < count + (node === BANK ? 0 : 24); i++) {
      const [heading, out] = [rng() * Math.PI * 2, 1.2 + reach * rng() ** 1.4];
      const size = pickFloat(rng, 0.52, 0.8);
      build(plan.towers, {
        x: heart.x + Math.cos(heading) * out,
        z: heart.z + Math.sin(heading) * out,
        turn: rng() * 0.8,
        wide: size,
        deep: size * pickFloat(rng, 0.8, 1.1),
        tall: pickFloat(rng, 1.3, 3.5) * (1.1 - (out / (reach + 1.2)) * 0.5),
        glow: 0.7,
        shops: false,
      });
    }
  }

  const { seeds, owner } = patches(rng);
  seeds.forEach((seed, i) => {
    const [c, s] = [Math.cos(seed.turn), Math.sin(seed.turn)];
    const far = Math.abs(seed.x) > TOWN.x + 6 || Math.abs(seed.z) > TOWN.z + 6;
    const [stepU, stepV] = far ? [2.4, 1.36] : [ROW.wide + ROW.gap, ROW.deep * 2 + ROW.garden + ROW.street];
    for (let u = -13; u <= 13; u += stepU) {
      for (let v = -13; v <= 13; v += stepV) {
        const at = (du: number, dv: number) => {
          const [p, q] = [u + du, v + dv];
          return { x: seed.x + p * c + q * s, z: seed.z - p * s + q * c };
        };
        const middle = at(0, 0);
        if (Math.abs(middle.x) > HALF.x || Math.abs(middle.z) > HALF.z || owner(middle.x, middle.z) !== i) continue;
        if (far) {
          const tall = pickFloat(rng, 0.38, 0.62);
          build(plan.outskirts, { ...middle, turn: seed.turn, wide: 2.05, deep: 0.98, tall, glow: 0.6, shops: false });
          continue;
        }
        if (rng() < 0.07) {
          const [wide, deep] = [pickFloat(rng, 1, 1.7), pickFloat(rng, 0.72, 0.98)];
          const tall = pickFloat(rng, 0.55, 0.95);
          if (build(plan.blocks, { ...middle, turn: seed.turn, wide, deep, tall, glow: 0.7, shops: false })) continue;
        }
        const tall = pickFloat(rng, 0.31, 0.46);
        for (const side of [-1, 1]) {
          const out = side * (ROW.garden + ROW.deep) * 0.5;
          const turn = seed.turn + (side < 0 ? Math.PI : 0);
          const row = { turn, deep: ROW.deep, tall, glow: pickFloat(rng, 0.45, 0.8), shops: false };
          const street = side * (ROW.deep / 2 + 0.13) + out;
          if (build(plan.rows, { ...at(0, out), wide: ROW.wide, ...row })) {
            for (const du of [-0.6, 0.6]) plan.lamps.at.push(at(du, street).x, at(du, street).z);
            continue;
          }
          for (const du of [-0.78, 0, 0.78]) {
            if (build(plan.rows, { ...at(du, out), wide: 0.7, ...row }) && du)
              plan.lamps.at.push(at(du, street).x, at(du, street).z);
          }
        }
      }
    }
  });

  for (let i = 0; i < 9000; i++) {
    const [x, z] = [pickFloat(rng, -TOWN.x, TOWN.x), pickFloat(rng, -TOWN.z, TOWN.z)];
    if (ground.free(x, z, 0, 0.16, 0.16)) plan.trees.push(x, z);
  }
  return plan;
}
