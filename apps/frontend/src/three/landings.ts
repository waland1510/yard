/** In bins: must stay below what a running jump in stroll.ts reaches, or somebody gets stuck. */
const HOP = 8;
const STEP = { up: 3, down: 4 };
const JUMPS_UNDER = 19;
const NEARBY = 60;
const LARGEST_NOOK = 1000;
const PLACES_BETWEEN_LOOKS = 200;
const BINS = 32;

const STRAIGHT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const ALL_ROUND = [...STRAIGHT, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export interface Columns {
  readonly side: number;
  floorsOf: (ix: number, iz: number) => number;
  crowdingAt: (ix: number, iz: number, bin: number) => number;
  roomOver: (ix: number, iz: number, bin: number) => number;
}

export const spanOf = (low: number, high: number) =>
  low > high ? 0 : (0xffffffff << low) & (0xffffffff >>> (BINS - 1 - high));

export interface Landings {
  find: (ix: number, iz: number, bin: number) => Generator<void>;
  allow: (ix: number, iz: number, bin: number) => boolean;
}

export function createLandings({ side, floorsOf, crowdingAt, roomOver }: Columns): Landings {
  const [onFoot, back, crowded] = [1, 2, 3].map(() => new Uint32Array(side * side));
  const isNook = new Map<number, boolean>();

  const has = (grid: Uint32Array, place: number) => ((grid[Math.floor(place / BINS)] >>> (place % BINS)) & 1) === 1;
  const mark = (grid: Uint32Array, place: number) => {
    grid[Math.floor(place / BINS)] |= 1 << (place % BINS);
  };
  const placeAt = (ix: number, iz: number, bin: number) => (iz * side + ix) * BINS + bin;

  function around(place: number): readonly [x: number, z: number, bin: number] {
    const cell = Math.floor(place / BINS);
    return [cell % side, Math.floor(cell / side), place % BINS];
  }

  function floorBy(ix: number, iz: number, bin: number): number {
    const floors = floorsOf(ix, iz) & spanOf(Math.max(0, bin - STEP.down), Math.min(BINS - 1, bin + STEP.up));
    return floors ? placeAt(ix, iz, BINS - 1 - Math.clz32(floors)) : -1;
  }

  function* search(grid: Uint32Array, start: number, reach: (place: number, join: (next: number) => void) => void) {
    const next: number[] = [];
    const join = (place: number) => {
      if (has(grid, place)) return;
      mark(grid, place);
      next.push(place);
    };
    join(start);
    let done = 0;
    for (let place = next.pop(); place !== undefined; place = next.pop()) {
      reach(place, join);
      if (++done % PLACES_BETWEEN_LOOKS === 0) yield;
    }
  }

  function walkOn(place: number, join: (next: number) => void) {
    const [x, z, bin] = around(place);
    for (const [dx, dz] of ALL_ROUND) {
      const next = floorBy(x + dx, z + dz, bin);
      if (next < 0 || has(onFoot, next) || has(crowded, next)) continue;
      if (crowdingAt(...around(next)) === 0) join(next);
      else mark(crowded, next);
    }
  }

  function leads(ix: number, iz: number, bin: number, px: number, pz: number, from: number): boolean {
    if (from > bin) return (floorsOf(ix, iz) & spanOf(bin + 1, Math.min(BINS - 1, from + STEP.up))) === 0;
    const hop = bin - from - STEP.up;
    return hop <= 0 || roomOver(px, pz, from) >= JUMPS_UNDER + hop;
  }

  function comeFrom(place: number, join: (next: number) => void) {
    const [ix, iz, bin] = around(place);
    function ask(px: number, pz: number, mx = px, mz = pz) {
      const cell = pz * side + px;
      let floors = floorsOf(px, pz) & spanOf(Math.max(0, bin - HOP), BINS - 1);
      if (floors) floors &= ~back[cell] & ~crowded[cell];
      while (floors) {
        const from = BINS - 1 - Math.clz32(floors);
        floors ^= 1 << from;
        if (crowdingAt(px, pz, from) > 0) crowded[cell] |= 1 << from;
        else if (
          leads(ix, iz, bin, px, pz, from) &&
          floorsOf(mx, mz) & spanOf(0, Math.min(BINS - 1, Math.max(from, bin) + STEP.up))
        )
          join(cell * BINS + from);
      }
    }
    for (const [dx, dz] of STRAIGHT) ask(ix + dx, iz + dz);
    for (const [dx, dz] of ALL_ROUND) ask(ix + 2 * dx, iz + 2 * dz, ix + dx, iz + dz);
  }

  function waysOut(start: number): number[] {
    const been = new Set([start]);
    const free: number[] = [];
    for (const place of been) {
      const [x, z, bin] = around(place);
      const crowding = crowdingAt(x, z, bin);
      if (crowding === 0) free.push(place);
      if (crowding === 0 || been.size > NEARBY) continue;
      for (const [dx, dz] of ALL_ROUND) {
        const next = floorBy(x + dx, z + dz, bin);
        if (next >= 0 && crowdingAt(...around(next)) <= crowding) been.add(next);
      }
    }
    return free;
  }

  /** Must not ask for room: a body gets through gaps that look too narrow in a grid. */
  function staysSmall(start: number): boolean {
    const known = isNook.get(start);
    if (known !== undefined) return known;
    const been = new Set([start]);
    let small = true;
    for (const place of been) {
      const [x, z, bin] = around(place);
      for (const [dx, dz] of ALL_ROUND) {
        if (Math.min(x + dx, z + dz) < 0 || Math.max(x + dx, z + dz) >= side) small = false;
        const next = floorBy(x + dx, z + dz, bin);
        if (next < 0 || has(onFoot, next)) continue;
        if (isNook.get(next) === false) small = false;
        been.add(next);
      }
      small &&= been.size <= LARGEST_NOOK;
      if (!small) break;
    }
    for (const place of been) isNook.set(place, small);
    return small;
  }

  return {
    *find(ix, iz, bin) {
      const start = placeAt(ix, iz, bin);
      yield* search(onFoot, start, walkOn);
      yield* search(back, start, comeFrom);
    },
    allow(ix, iz, bin) {
      const free = waysOut(placeAt(ix, iz, bin));
      return free.length > 0 && free.every((place) => has(onFoot, place) || (has(back, place) && staysSmall(place)));
    },
  };
}
