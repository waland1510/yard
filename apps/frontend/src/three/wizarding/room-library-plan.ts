import type * as THREE from 'three';
import { DOORWAY, FRONT, PLATFORM_SOLIDS, REAR, STAIR, TREADS } from '../bus-plan';
import { overVault, SITTING } from '../saloon-kit';
import { block, type Room } from '../vehicle-kit';

export const DECKS = [
  { floor: DOORWAY.step, ceiling: 2.15 },
  { floor: 2.24, ceiling: 3.87 },
  { floor: 3.94, ceiling: 5.645 },
] as const;
export type Deck = 0 | 1 | 2;
const [LOWER, MIDDLE, TOP] = DECKS;

export const DOOR = DOORWAY.front;
export const BULKHEAD = 2.5;
export const WALL = 1.16;
/** 6 cm inside of `busShell`, which narrows towards the roof. */
export const halfAt = (y: number) => WALL - 0.052 * Math.min(1, Math.max(0, (y - 2.4) / 3.2)) ** 2;
export const VAULT = [
  [halfAt(5.36), 5.36],
  [0.99, 5.51],
  [0.72, 5.6],
  [0.32, 5.645],
  [0, 5.65],
  [-0.32, 5.645],
  [-0.72, 5.6],
  [-0.99, 5.51],
  [-halfAt(5.36), 5.36],
] as const;
const HANGING = 0.07;
export const NOSE = [BULKHEAD, 3.9, 3.7] as const;
export const TAIL = [DOOR, REAR + 0.13, REAR + 0.28] as const;

/** The upper decks are cut off here, or they would stick out of the round corners of the body. */
export const CORNER = 0.24;

export const WELL = { half: 0.42, end: 0.62 };
export const RAIL = 0.86;

const RISE = (TOP.floor - MIDDLE.floor) / 7;
const RUN = 0.165;
export const FLIGHT = { side: 0.42, foot: -2.56, back: REAR + 0.14, rise: RISE, landing: 0.42 - 3 * RUN };
export const STEPS = [
  { x0: FLIGHT.side, x1: 1.14, z0: -2.77, z1: FLIGHT.foot },
  { x0: FLIGHT.side, x1: 1.14, z0: DOOR, z1: -2.77 },
  { x0: FLIGHT.side, x1: 1.14, z0: FLIGHT.back, z1: DOOR },
  ...[0, 1, 2].map((i) => ({
    x0: FLIGHT.side - (i + 1) * RUN,
    x1: FLIGHT.side - i * RUN,
    z0: FLIGHT.back,
    z1: DOOR,
  })),
].map((step, i) => ({ ...step, y: MIDDLE.floor + (i + 1) * RISE }));
export const HATCH = { x: FLIGHT.landing, z: -2.4 };

export const HOUSINGS = [
  { x: 0.71, z0: -2.7, z1: -1.44 },
  { x: 0.71, z0: 2.02, z1: BULKHEAD },
] as const;
export const LEDGE = 1.12;
export const [ARCH_IN, ARCH_END] = [0.71, 3.24];

export const COCOON = { hook: 5.6, top: 5.36, tip: 2.02, half: 0.17 };

export const BOOKCASE = { front: 0.9, z0: -1.4, z1: 1.28, posts: [-0.58, 0.94], reach: 0.8 };
export const LADDER = { foot: 0.47, z: 0.52, wide: 0.36, roll: 0.05 };
export const DRAWERS = { z0: -0.485, z1: 0.135, low: 0.94, high: 1.6, out: 0.19, open: -0.175 };
export const COUNTER = { x: 0.06, z0: 1.32, z1: 1.7, top: 1.4 };
export const LIBRARIAN = { x: -0.52, z: 2.04 };
export const DRIVER = { x: 0.42, z: 3.12, seat: 0.5 };
export const TEA = { z: 2.24, urn: [0.93, 2.27] } as const;
export const BASKET = { z: 1.32, deep: 0.32, half: 0.15 };
export const TORTOISE = { x: -0.92, z: -2.02 };

export interface Bench {
  deck: Deck;
  side: 1 | -1;
  z0: number;
  z1: number;
  deep: number;
}
export const BENCHES: readonly Bench[] = [
  { deck: 0, side: 1, z0: -1.38, z1: 1.12, deep: 0.46 },
  { deck: 1, side: -1, z0: -2.26, z1: -1.27, deep: 0.48 },
  { deck: 1, side: 1, z0: 1.28, z1: 2.78, deep: 0.48 },
];

export const TROLLEYS = [
  { x: 0.92, z: -1.63, long: 0.6 },
  { x: -0.94, z: 2.5, long: 0.5 },
] as const;
export const TROLLEY = { deep: 0.34, high: 0.86, roll: 0.09 };
export const MAP_TABLE = { x: 0.6, z0: 1.28, z1: 2.12, high: 0.76 };
export const CHAIRS = [-0.66, 0.66].map((x) => ({ x, z: 3.24, wide: 0.66, deep: 0.64 }));
export const TABLE = { x: 0, z: 3.58, high: 0.52, half: 0.2 };

interface Sofa {
  side: 1 | -1;
  z0: number;
  z1: number;
  taken: readonly [from: number, to: number];
}
export const SOFA = { deep: 0.62, knees: 0.86 };
export const SOFAS: readonly Sofa[] = [
  { side: -1, z0: -2.26, z1: -1.27, taken: [-2.26, -1.76] },
  { side: -1, z0: 1.28, z1: 2.66, taken: [1.94, 2.66] },
  { side: 1, z0: 1.28, z1: 2.66, taken: [1.28, 2.0] },
];
export const READERS = SOFAS.map(({ side, taken: [from, to] }) => ({ side, z: (from + to) / 2 }));
export const DESK = { x: 0.66, z0: -2.2, z1: -1.28, high: 0.74 };
export const STOOL = { x: 0.42, z: -1.72, half: 0.18 };
export const TELESCOPE = { x: 0.5, z: 3.14, foot: 0.25, high: 0.95, tilt: 0.2 };
export const POUFFES = [
  { x: -0.66, z: 3.0 },
  { x: -0.16, z: 3.34 },
] as const;

export interface Lamps {
  side: 1 | -1;
  x: number;
  first: number;
  gap: number;
  span: readonly [from: number, to: number];
}
export const LAMP_AT = 1.24;
const PILLARS = { first: -2.57, gap: 2.12 };
export const LAMPS: readonly (readonly Lamps[])[] = [
  [
    { side: 1, x: 1.04, first: -1.73, gap: 2.12, span: [-1.73, 2.4] },
    { side: -1, x: 0.84, first: -2.1, gap: 1.52, span: [-2.1, 2.46] },
  ],
  [
    { side: 1, x: 1.04, ...PILLARS, span: [-3.7, 3.72] },
    { side: -1, x: 1.04, ...PILLARS, span: [-2.57, 3.72] },
  ],
  [
    { side: 1, x: 1.0, ...PILLARS, span: [-3.56, 3.52] },
    { side: -1, x: 1.0, ...PILLARS, span: [-3.56, 3.52] },
  ],
];
export function lampsAlong({ first, gap, span: [from, to] }: Lamps): number[] {
  const all: number[] = [];
  for (let z = first - gap; z < to + gap; z += gap) all.push(Math.min(to, Math.max(from, z)));
  return all.filter((z, i) => i === 0 || z > all[i - 1]);
}

const LEFT = 1.3;
const HIGH = 5.9;
const planks = (under: number, floor: number, from: number) => [
  block(-LEFT, under, from, LEFT, floor, -WELL.end),
  block(-LEFT, under, WELL.end, LEFT, floor, FRONT),
  ...[-1, 1].map((side) => block(side * WELL.half, under, -WELL.end, side * LEFT, floor, WELL.end)),
];
const railing = (floor: number) => {
  const [half, end] = [WELL.half + 0.03, WELL.end + 0.03];
  return block(-half, floor - 0.08, -end, half, floor + RAIL, end);
};
const beside = (side: number, deep: number, [z0, z1]: readonly [number, number], floor: number, high: number) =>
  block(side * (WALL - deep), floor, z0, side * WALL, floor + high, z1);

const FURNITURE: THREE.Box3[] = [
  block(-LEFT, 0, BOOKCASE.z0, -BOOKCASE.reach, LOWER.ceiling, COUNTER.z0),
  block(-WALL, 0, DRAWERS.open - 0.1, -BOOKCASE.front + DRAWERS.out + 0.03, LOWER.ceiling, DRAWERS.open + 0.1),
  block(
    -WALL,
    0,
    LADDER.z - LADDER.wide / 2 - LADDER.roll,
    -LADDER.foot,
    LOWER.ceiling,
    LADDER.z + LADDER.wide / 2 + LADDER.roll
  ),
  block(-WALL, 0, COUNTER.z0, COUNTER.x, LOWER.ceiling, BULKHEAD),
  block(COUNTER.x, 0, TEA.z, WALL, LEDGE + 0.62, BULKHEAD),
  block(WALL - BASKET.deep, 0, BASKET.z - BASKET.half, WALL, LOWER.floor + 0.9, BASKET.z + BASKET.half),
  block(-COCOON.half, COCOON.tip, -COCOON.half, COCOON.half, COCOON.tip + 0.6, COCOON.half),

  ...TROLLEYS.map(({ x, z, long }) =>
    block(
      Math.sign(x) * (Math.abs(x) - TROLLEY.deep / 2),
      MIDDLE.floor,
      z - long / 2 - TROLLEY.roll,
      Math.sign(x) * WALL,
      MIDDLE.floor + 1.2,
      z + long / 2 + TROLLEY.roll
    )
  ),
  block(-WALL, MIDDLE.floor, MAP_TABLE.z0, -MAP_TABLE.x, MIDDLE.floor + 1, MAP_TABLE.z1),
  ...CHAIRS.map(({ x, z, wide, deep }) =>
    block(x - wide / 2, MIDDLE.floor, z - deep / 2 - 0.06, x + wide / 2, MIDDLE.floor + 1.16, z - deep / 2 + 0.06)
  ),
  block(-TABLE.half, MIDDLE.floor, TABLE.z - TABLE.half, TABLE.half, MIDDLE.floor + TABLE.high, NOSE[1]),

  ...SOFAS.map(({ side, taken }) => beside(side, SOFA.knees, taken, TOP.floor, 1.25)),
  block(DESK.x, TOP.floor, DESK.z0, WALL, TOP.floor + 1.2, DESK.z1),
  block(
    TELESCOPE.x - TELESCOPE.foot,
    TOP.floor,
    TELESCOPE.z - 0.44,
    TELESCOPE.x + TELESCOPE.foot,
    TOP.floor + 1.3,
    NOSE[2]
  ),
];

const ON_THE_FLOOR = 1.02;

export const LIBRARY_ROOM: Room = {
  bounds: block(-1.25, LOWER.floor - 0.12, REAR, 1.25, HIGH, FRONT),
  solids: [
    block(-1.25, 0, REAR, 1.25, LOWER.floor, FRONT),
    block(WALL - 0.04, 0, DOOR, LEFT, HIGH, FRONT),
    block(WALL - 0.04, LOWER.ceiling + 0.05, REAR, LEFT, HIGH, DOOR),
    block(-LEFT, 0, REAR, 0.06 - WALL, HIGH, FRONT),
    block(-1.25, 0, REAR - 0.1, DOORWAY.inner, HIGH, REAR + 0.16),
    block(-1.25, LOWER.ceiling + 0.05, REAR - 0.1, 1.25, HIGH, REAR + 0.2),
    ...overVault(VAULT, [REAR, FRONT], HIGH, HANGING),
    block(-1.25, 0, DOOR - 0.04, DOORWAY.inner - 0.02, LOWER.ceiling, DOOR + 0.04),
    block(-1.25, 0, BULKHEAD - 0.04, 1.25, LOWER.ceiling, FRONT),
    block(-1.25, MIDDLE.floor, NOSE[1] - 0.06, 1.25, MIDDLE.ceiling, FRONT),
    block(-1.25, TOP.floor, NOSE[2] - 0.06, 1.25, HIGH, FRONT),

    ...planks(LOWER.ceiling, MIDDLE.floor, DOOR),
    block(STAIR.well, LOWER.ceiling + 0.05, REAR, 1.25, MIDDLE.floor, DOOR),
    ...planks(MIDDLE.ceiling, TOP.floor, HATCH.z),
    block(-LEFT, MIDDLE.ceiling, REAR, HATCH.x, TOP.floor, HATCH.z),
    block(HATCH.x, MIDDLE.ceiling, DOOR, FLIGHT.side, TOP.floor, HATCH.z),
    ...[MIDDLE.floor, TOP.floor].map(railing),

    ...TREADS.map(({ x, y, deep }) => block(x - deep, 0, REAR, x, y, DOOR)),
    ...PLATFORM_SOLIDS,
    block(STAIR.well - 0.03, LOWER.ceiling + 0.05, REAR, STAIR.well + 0.03, MIDDLE.ceiling, DOOR),
    block(-0.42, MIDDLE.floor - 0.1, DOOR - 0.03, STAIR.well, MIDDLE.floor + RAIL, DOOR + 0.03),
    ...STEPS.map(({ x0, x1, z0, z1, y }) => block(x0, LOWER.ceiling + 0.05, z0, x1, y, z1)),
    block(FLIGHT.side - 0.05, MIDDLE.floor, DOOR, FLIGHT.side, MIDDLE.floor + RAIL + 0.3, FLIGHT.foot),
    block(STAIR.well, MIDDLE.floor, DOOR - 0.03, FLIGHT.side, TOP.floor + RAIL, DOOR + 0.03),
    block(FLIGHT.side - 0.03, TOP.floor - 0.1, DOOR, FLIGHT.side + 0.03, TOP.floor + RAIL, HATCH.z),
    block(FLIGHT.side - 0.03, TOP.floor - 0.1, HATCH.z - 0.03, LEFT, TOP.floor + RAIL, HATCH.z + 0.03),

    ...HOUSINGS.flatMap(({ x, z0, z1 }) =>
      [-1, 1].map((side) => block(side * x, 0, z0, side * WALL, LOWER.ceiling, z1))
    ),
    ...FURNITURE,
  ],
  seats: [
    ...BENCHES.map(({ deck, side, z0, z1, deep }) => beside(side, deep, [z0, z1], DECKS[deck].floor, SITTING)),
    ...CHAIRS.map(({ x, z, wide, deep }) =>
      block(x - wide / 2, MIDDLE.floor, z - deep / 2, x + wide / 2, MIDDLE.floor + SITTING, z + deep / 2)
    ),
    ...SOFAS.map(({ side, z0, z1, taken: [from, to] }) =>
      beside(side, SOFA.deep, from > z0 ? [z0, from] : [to, z1], TOP.floor, SITTING)
    ),
    block(
      STOOL.x - STOOL.half,
      TOP.floor,
      STOOL.z - STOOL.half,
      STOOL.x + STOOL.half,
      TOP.floor + SITTING,
      STOOL.z + STOOL.half
    ),
    ...POUFFES.map(({ x, z }) => block(x - 0.24, TOP.floor, z - 0.24, x + 0.24, TOP.floor + ON_THE_FLOOR, z + 0.24)),
  ],
  gates: [
    block(1.2, 0, REAR - 0.1, 1.4, LOWER.ceiling, DOOR),
    block(DOORWAY.inner, 0, REAR - 0.3, 1.4, LOWER.ceiling, REAR + 0.06),
  ],
};
