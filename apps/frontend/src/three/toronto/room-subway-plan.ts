import { between, SITTING, type Span } from '../saloon-kit';
import { block, type Room } from '../vehicle-kit';

export const CAR = { half: 1.165, skin: 1.262, end: 5.6, doors: [-4.2, 0, 4.2], leaf: 0.65, head: 1.9 } as const;
const { half: HALF, end: END, doors: DOORS, leaf: LEAF, head: HEAD } = CAR;
export const WINDOW: Span = [0.95, 1.8];
export const RIM = [
  [HALF, 0],
  [HALF, WINDOW[0]],
  [HALF, WINDOW[1]],
  [1.155, HEAD],
  [1.02, 2.2],
  [0.86, 2.3],
  [0.62, 2.335],
  [0, 2.34],
] as const;

const DOOR_SPANS = DOORS.map((z): Span => [z - LEAF, z + LEAF]);
export const BAYS = between([-END, END], DOOR_SPANS);

const ahead = (way: number, near: number, far: number): Span => (way > 0 ? [near, far] : [-far, -near]);
const NEAR = LEAF + 0.06;
const FAR = DOORS[2] - LEAF - 0.08;
const LAST: Span = [DOORS[2] + LEAF + 0.06, END - 0.04];

export const BENCH = { high: 0.44, front: 0.64, back: 1.08 };
export interface Bench {
  side: number;
  span: Span;
  places: number;
}
export const LONG_BENCHES: readonly Bench[] = [1, -1].map((way) => ({
  side: 1,
  span: ahead(way, NEAR, FAR),
  places: 5,
}));
export const PRIORITY: readonly Bench[] = [1, -1].map((way) => ({ side: -1, span: ahead(way, 2.86, FAR), places: 1 }));
export const END_SEATS: readonly Bench[] = [
  { side: 1, span: LAST, places: 1 },
  { side: -1, span: LAST, places: 1 },
  { side: -1, span: [-LAST[1], -LAST[0]], places: 1 },
];
export const placesOn = ({ span: [from, to], places }: Bench) =>
  Array.from({ length: places }, (_, i) => from + ((i + 0.5) * (to - from)) / places);

export const PAIR = { x: -0.75, wide: 0.82, high: 0.44, deep: 0.42, top: 0.95 };
export const PAIRS = [1, -1].flatMap((way) => [
  { z: way * 0.75, way },
  { z: way * 2.02, way: -way },
  { z: way * 2.13, way },
]);
const EDGE = PAIR.x + PAIR.wide / 2;
export const STRAPS = { x: [BENCH.front + 0.02, EDGE - 0.02], y: 1.99, span: [0.76, 3.44] as Span };

const [EAST, WEST] = LONG_BENCHES;
export const RIDERS = [
  { who: 0, x: BENCH.back - 0.21, z: placesOn(EAST)[1], turn: -Math.PI / 2 },
  { who: 3, x: BENCH.back - 0.21, z: placesOn(EAST)[4], turn: -Math.PI / 2 },
  { who: 2, x: BENCH.back - 0.21, z: placesOn(WEST)[2], turn: -Math.PI / 2 },
  { who: 4, x: PAIR.x - 0.2, z: 0.75 + 0.23, turn: 0 },
  { who: 1, x: PAIR.x - 0.2, z: -2.13 - 0.23, turn: Math.PI },
] as const;
export const [RACCOON, BAG] = PRIORITY.map((bench) => ({ x: 0.2 - BENCH.back, z: placesOn(bench)[0] }));
export const STANDING = { x: -0.62, z: 3.88 };
export const GUARD = { x: 0.74, z: -5.18 };

export const SCREEN = { edge: 0.66, top: 1.46 };
export const SCREENS = LONG_BENCHES.flatMap(({ side, span: [from, to] }) =>
  [from - 0.03, to + 0.03].map((z) => ({ side, z }))
).concat([1, -1].map((way) => ({ side: -1, z: way * (FAR + 0.03) })));

const seatOf = ({ side, span: [from, to] }: Bench) =>
  block(side * (BENCH.front - 0.05), 0, from, side * BENCH.back, SITTING, to);
const [NEXT_TO_A, BEHIND_C] = [0.81, 2.19];

export const SUBWAY_ROOM: Room = {
  bounds: block(-1.3, -0.12, -END, 1.3, 2.4, END),
  solids: [
    block(-1.3, -0.3, -END - 0.1, 1.3, 0, END + 0.1),
    block(-1.4, -0.3, -END, 0.04 - HALF, 2.5, END),
    ...BAYS.map(([z0, z1]) => block(HALF - 0.04, -0.3, z0, 1.3, 2.5, z1)),
    ...[1, -1].map((end) => block(-1.3, -0.3, end * (END - 0.04), 1.3, 2.5, end * (END + 0.1))),
    ...[...LONG_BENCHES, ...PRIORITY, ...END_SEATS].map(({ side, span: [from, to] }) =>
      block(side * BENCH.back, 0, from, side * 1.2, 0.96, to)
    ),
    ...SCREENS.map(({ side, z }) =>
      block(side * (SCREEN.edge - 0.03), 0, z - 0.025, side * 1.2, SCREEN.top, z + 0.025)
    ),
    ...[1, -1].flatMap((way) => [
      block(-1.2, 0, way * 0.68, EDGE, PAIR.top, way * NEXT_TO_A),
      block(-1.2, 0, way * 1.96, EDGE, PAIR.top, way * BEHIND_C),
    ]),
    ...STRAPS.x.flatMap((x) =>
      [1, -1].map((way) =>
        block(x - 0.02, STRAPS.y - 0.29, way * STRAPS.span[0], x + 0.02, STRAPS.y + 0.02, way * STRAPS.span[1])
      )
    ),
    ...RIDERS.map(({ x, z, turn }) => {
      const [toX, toZ] = [Math.sin(turn) * 0.22, Math.cos(turn) * 0.22];
      return block(x + toX - 0.26, 0, z + toZ - 0.26, x + toX + 0.26, 1.34, z + toZ + 0.26);
    }),
    ...[RACCOON, BAG].map(({ x, z }) => block(-1.2, 0, z - 0.28, x + 0.3, 1.1, z + 0.28)),
    block(STANDING.x - 0.18, 0, STANDING.z - 0.18, STANDING.x + 0.18, 1.7, STANDING.z + 0.18),
    block(GUARD.x - 0.22, 0, GUARD.z - 0.4, 1.2, 1.7, GUARD.z + 0.22),
  ],
  seats: [
    ...[...LONG_BENCHES, ...PRIORITY, ...END_SEATS].map(seatOf),
    ...[1, -1].flatMap((way) => [
      block(-1.2, 0, way * NEXT_TO_A, EDGE + 0.02, SITTING, way * 1.96),
      block(-1.2, 0, way * BEHIND_C, EDGE + 0.02, SITTING, way * 2.8),
    ]),
  ],
  gates: DOOR_SPANS.map(([z0, z1]) => block(HALF - 0.04, 0, z0, 1.3, HEAD, z1)),
  gait: 'rail',
};
