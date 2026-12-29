import * as THREE from 'three';
import { BERTH } from '../river-pier';
import { between, SITTING } from '../saloon-kit';
import { block, type Entrance, type Room } from '../vehicle-kit';
import {
  BELL,
  CRATES,
  CUPOLA,
  DECK,
  DECK_BENCH,
  DECK_SLICES,
  DOWN,
  END_WALLS,
  FUNNEL,
  GAP,
  HOUSE,
  hullAt,
  LANDING,
  LIGHT,
  LINTEL,
  type Span,
  STAIR,
  treadAt,
  UPPER,
} from './vehicle-ferry-plan';

const SIDES = [-1, 1] as const;
/** `bounds` must end before the gangplank, which belongs to the pier and is no floor in here. */
const EDGE = 1.22;
const WALL = 1.5;

export const BENCHES = [
  { side: 1, z: [-1.92, 2.5] as Span },
  { side: -1, z: [-1.36, 1.5] as Span },
] as const;
export const BENCH = { front: 0.62, back: 1.02, high: 0.44 } as const;
export const RIDERS = [
  { side: 1, z: -0.62 },
  { side: 1, z: 1.28 },
  { side: -1, z: -0.86 },
] as const;
export const RACKS = BENCHES.map(({ side, z }) => ({
  side,
  span: [z[0] - (side > 0 ? 0.5 : 0), Math.min(z[1], 1.5) + (side < 0 ? 0.9 : 0.85)] as Span,
  y: LIGHT[1] + 0.065,
}));
export const GOOSE = { side: -1, z: 0.92 } as const;
export const KIOSK = { x: 0.6, z: [-2.56, -2.06] as Span, top: 1.42 } as const;
export const STERN_LOCKER = { x: [-0.52, 0.34] as Span, z: [-3.76, -3.44] as Span, high: 0.42 } as const;
export const BOW_LOCKER = { x: [0.1, 0.98] as Span, z: [2.66, 3.02] as Span, high: 0.42 } as const;
export const CAPSTAN = { z: 3.28, wide: 0.13, high: 0.42 } as const;
export const VIEWER = { x: -0.84, z: 2.74, wide: 0.09, high: 1.42 } as const;
export const OUTSIDE = { seated: { x: 0.3, z: 1.0 }, standing: { x: 0.12, z: 2.73 } } as const;
export const LOOKOUT = { x: [0.6, 1.16] as Span, z: [2.5, 2.92] as Span, high: 0.8 } as const;

const boat = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => block(x0, y0, z0, x1, y1, z1);

const walls = [
  ...SIDES.map((side) => boat(side * HOUSE.lining, 0, -HOUSE.end, side * WALL, UPPER.under, HOUSE.end)),
  ...END_WALLS.flatMap(({ end, door, from }) =>
    between([from, HOUSE.half], [door]).map(([x0, x1]) =>
      boat(x0, DECK, end * (HOUSE.end - 0.06), x1, UPPER.under, end * (HOUSE.end + 0.02))
    )
  ),
  ...END_WALLS.map(({ end, door }) =>
    boat(door[0], LINTEL, end * (HOUSE.end - 0.06), door[1], UPPER.under, end * (HOUSE.end + 0.02))
  ),
  boat(STAIR.x[1], DECK, -HOUSE.end, STAIR.x[1] + 0.05, UPPER.under, STAIR.top + 0.05),
  boat(-HOUSE.half, DECK, STAIR.top - 0.02, STAIR.x[1] + 0.05, UPPER.under, STAIR.top + 0.05),
  boat(-WALL, DECK, -HOUSE.end, STAIR.x[0], UPPER.y + UPPER.rail, STAIR.top),
];

const bulwarks = DECK_SLICES.flatMap(({ from, to, half }) =>
  SIDES.flatMap((side) => {
    const boarding = side > 0 && to > GAP[0] && from < GAP[1];
    return boarding ? [] : [boat(side * (half - 0.04), 0, from, side * WALL, 1.5, to)];
  })
);

const decks = [
  boat(-HOUSE.half, 0, -HOUSE.end - 0.01, HOUSE.half, DECK, HOUSE.end + 0.01),
  ...DECK_SLICES.map(({ from, to, half }) => boat(-half, 0, from, half, DECK, to)),
  boat(LANDING.x[0], 0, LANDING.z[0], LANDING.x[1], LANDING.y, LANDING.z[1]),
  boat(DOWN.x[0], 0, DOWN.z[0], DOWN.x[1], DOWN.y, DOWN.z[1]),
  ...Array.from({ length: STAIR.treads }, (_, i) =>
    boat(STAIR.x[0], 0, STAIR.foot + i * STAIR.tread, STAIR.x[1], treadAt(i + 1), STAIR.foot + (i + 1) * STAIR.tread)
  ),
  boat(-UPPER.half, UPPER.under, STAIR.top, UPPER.half, UPPER.y, UPPER.fore),
  boat(STAIR.x[1], UPPER.under, -HOUSE.end, UPPER.half, UPPER.y, STAIR.top),
];

const rail = UPPER.y + UPPER.rail;
const upstairs = [
  ...SIDES.map((side) => boat(side * 1.2, UPPER.y, -HOUSE.end, side * WALL, rail, UPPER.fore)),
  boat(-WALL, UPPER.y, UPPER.fore - 0.14, WALL, rail, UPPER.fore + 0.1),
  boat(STAIR.x[1], UPPER.y, -HOUSE.end - 0.1, WALL, rail, -HOUSE.end + 0.14),
  boat(STAIR.x[1], UPPER.y, -HOUSE.end, STAIR.x[1] + 0.04, rail, STAIR.top),
  ...SIDES.map((end) =>
    boat(-CUPOLA.half, UPPER.y, end * CUPOLA.z - CUPOLA.deep, CUPOLA.half, CUPOLA.roof, end * CUPOLA.z + CUPOLA.deep)
  ),
  boat(-FUNNEL.wide, UPPER.y, -FUNNEL.long, FUNNEL.wide, FUNNEL.top, FUNNEL.long),
  boat(-0.05, UPPER.y, DECK_BENCH[0], 0.05, UPPER.y + 0.86, DECK_BENCH[1]),
  boat(
    VIEWER.x - VIEWER.wide,
    UPPER.y,
    VIEWER.z - VIEWER.wide,
    VIEWER.x + VIEWER.wide,
    UPPER.y + VIEWER.high,
    VIEWER.z + VIEWER.wide
  ),
  ...[OUTSIDE.seated, OUTSIDE.standing].map(({ x, z }) =>
    boat(x - 0.2, UPPER.y, z - 0.22, x + 0.2, UPPER.y + 1.3, z + 0.2)
  ),
  boat(LOOKOUT.x[0], UPPER.y, LOOKOUT.z[0], LOOKOUT.x[1], UPPER.y + LOOKOUT.high, LOOKOUT.z[1]),
];

const things = [
  boat(BELL[0] - 0.09, BELL[1] - 0.28, HOUSE.end, BELL[0] + 0.09, BELL[1] + 0.15, BELL[2] + 0.09),
  boat(-CRATES.half, DECK, CRATES.from, CRATES.half, CRATES.top, CRATES.to),
  ...RACKS.map(({ side, span, y }) => boat(side * 0.77, y - 0.02, span[0], side * HOUSE.half, y + 0.12, span[1])),
  boat(KIOSK.x, DECK, KIOSK.z[0], HOUSE.half, KIOSK.top, KIOSK.z[1]),
  boat(-CAPSTAN.wide, DECK, CAPSTAN.z - CAPSTAN.wide, CAPSTAN.wide, DECK + CAPSTAN.high, CAPSTAN.z + CAPSTAN.wide),
  ...[...RIDERS, GOOSE].map(({ side, z }) => boat(side * 0.42, DECK, z - 0.22, side * HOUSE.half, 1.72, z + 0.22)),
];

const lid = ({ x, z }: { x: Span; z: Span }, floor: number) => block(x[0], floor, z[0], x[1], floor + SITTING, z[1]);

export const FERRY_ROOM: Room = {
  bounds: block(-EDGE, DECK - 0.12, -3.9, EDGE, UPPER.y + 2.4, 3.9),
  solids: [...decks, ...walls, ...bulwarks, ...upstairs, ...things],
  seats: [
    ...BENCHES.map(({ side, z }) => {
      const x = [side * BENCH.front, side * BENCH.back].sort((a, b) => a - b);
      return lid({ x: [x[0], x[1]], z }, DECK);
    }),
    lid({ x: [0.05, 0.46], z: DECK_BENCH }, UPPER.y),
    lid({ x: [-0.46, -0.05], z: DECK_BENCH }, UPPER.y),
    lid(STERN_LOCKER, DECK),
    lid(BOW_LOCKER, DECK),
  ],
  gates: [boat(LANDING.x[0] - 0.02, DECK, GAP[0] - 0.4, WALL, 2, GAP[1] + 0.06)],
  gait: 'water',
};

const EYES = 1.68;
const gate = new THREE.Vector3(3.2, 1.96, -3.2);

export const FERRY_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const onPier = Math.abs(x + BERTH.x) < 1.3 && z > -BERTH.z;
    return onPier
      ? [gate.clone()]
      : [new THREE.Vector3(-BERTH.x, 1.8, -BERTH.z), new THREE.Vector3(3.3, 1.96, -4.2), gate.clone()];
  },
  inside: () => [
    new THREE.Vector3(1.0, LANDING.y + EYES, -3.12),
    new THREE.Vector3(0.12, DECK + EYES, -3.06),
    new THREE.Vector3(0.02, DECK + 1.7, -1.7),
  ],
  solids: [
    block(LANDING.x[0], -0.3, LANDING.z[0], LANDING.x[1] + 0.03, LANDING.y, LANDING.z[1]),
    block(-hullAt(0, 0.8), -0.3, -HOUSE.end + 0.05, hullAt(0, 0.8), UPPER.under, 3.7),
  ],
  roof: block(-HOUSE.half, DECK, -HOUSE.end, HOUSE.half, UPPER.under, HOUSE.end),
};
