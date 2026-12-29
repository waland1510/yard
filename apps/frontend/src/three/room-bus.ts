import * as THREE from 'three';
import {
  CAB_PANE,
  DOORWAY,
  END_PANES,
  FRONT,
  LOWER_LIGHT,
  LOWER_PANES,
  PLATFORM_SOLIDS,
  REAR,
  STAIR,
  TREADS,
  UPPER_LIGHT,
  UPPER_PANES,
} from './bus-plan';
import { ADVERTS, type BusPrint, busPrints } from './bus-prints';
import { BUS_BODY, endLining, type Lining, sheetOver } from './bus-shell';
import type { Interior } from './interior';
import { rider } from './room-people';
import {
  between,
  ceilingLamp,
  METAL,
  overVault,
  type Paint,
  pierced,
  SEAT,
  type SeatLook,
  SITTING,
  type Span,
  seat,
  strip,
  vaulted,
  WOOD,
} from './saloon-kit';
import { reaching, type StillLook, seated, stillFigure } from './still-figure';
import { type Spot, type TubeKit, tubeLight } from './tube-light';
import { block, type Room } from './vehicle-kit';
import { every } from './vehicle-shell';

const { inner: INNER, front: DOOR, step: FLOOR } = DOORWAY;
const CEILING = 2.15;
const BULKHEAD = 2.5;
const LANDING = FLOOR + STAIR.count * STAIR.rise + 0.2;
const WELL = STAIR.well;
const RAILING = { from: -0.42, top: 3.16 };
const WALL = 1.16;
const PITCH = 0.76;
const WIDE = 0.82;
const PLACE = 0.735;

const LOWER_ROWS = every(-1.36, BULKHEAD - PITCH, PITCH);
const UPPER_ROWS = every(-1.64, 2.92, PITCH);
const EXTRA_ROW = -2.4;
const REAR_BENCH = { x: 0.53, z: -3.74, wide: 1.12 };

const LUGGAGE = { x0: 0.82, z0: -2.78, z1: -1.5, top: 1.06 };
const SIDE_BENCH = { from: -2.9, to: -1.5, front: -0.42, back: -0.86 };
const FOOT = { x: 0.86, from: 2.1, top: 1.06 };

interface Seating {
  x: number;
  z: number;
  floor: number;
  wide: number;
  aisle: number;
}

const pair = (floor: number, z: number): Seating[] =>
  [1, -1].map((side) => ({ x: side * PLACE, z, floor, wide: WIDE, aisle: -side }));
const SEATS: readonly Seating[] = [
  ...LOWER_ROWS.flatMap((z) => pair(FLOOR, z)),
  ...UPPER_ROWS.flatMap((z) => pair(LANDING, z)),
  { x: PLACE, z: EXTRA_ROW, floor: LANDING, wide: WIDE, aisle: -1 },
  { x: REAR_BENCH.x, z: REAR_BENCH.z, floor: LANDING, wide: REAR_BENCH.wide, aisle: 1 },
];

const RIDERS = [
  { floor: FLOOR, side: -1, z: LOWER_ROWS[1] },
  { floor: FLOOR, side: 1, z: LOWER_ROWS[3] },
  { floor: LANDING, side: 1, z: UPPER_ROWS[1] },
  { floor: LANDING, side: -1, z: UPPER_ROWS[2] },
  { floor: LANDING, side: 1, z: UPPER_ROWS[4] },
] as const;
const WINDOW_PLACE = 0.92;

const CORD = 0.55;
const RAIL = { x: 0.36, y: CEILING - 0.09, from: DOOR + 0.3, to: BULKHEAD - 0.2 };

const halfAt = (y: number) => WALL - 0.024 * THREE.MathUtils.clamp((y - 2.4) / 1.5, 0, 1);
const VAULT = [
  [halfAt(3.8), 3.8],
  [1.02, 3.95],
  [0.74, 4.04],
  [0.32, 4.085],
  [-0.32, 4.085],
  [-0.74, 4.04],
  [-1.02, 3.95],
  [-halfAt(3.8), 3.8],
] as const;

const TURN = 1.02;
const CORNER = [1, 2, 3].map((third) => TURN + third / 3);
const ACROSS = [0.035, 0.32, 0.74, 0.86, TURN, ...CORNER];
const NOSE_COLUMNS = [...ACROSS.map((x) => -x).reverse(), ...ACROSS];
const TAIL_PANE = [0.034, 0.816] as const;
const TAIL_LIGHT = [2.94, 3.54] as const;
const TAIL_COLUMNS = [WELL, TAIL_PANE[0], 0.32, 0.74, TAIL_PANE[1], TURN, ...CORNER];
const NOSE = { until: 3.5, cove: 3.42 };
const TAIL = { until: -3.53, cove: -3.42 };
const CAB_END = 3.78;
const thick = () => 0.05;
const nose = endLining({ shell: BUS_BODY, face: 'front', side: halfAt, until: NOSE.until, turn: TURN, thick });
const tail = endLining({ shell: BUS_BODY, face: 'rear', side: halfAt, until: TAIL.until, turn: TURN, thick });
const cabFront = endLining({
  shell: BUS_BODY,
  face: 'front',
  side: () => WALL,
  until: CAB_END,
  turn: TURN,
  thick,
});

function vaultAt(x: number): number {
  const away = Math.abs(x);
  const next = Math.max(
    1,
    VAULT.findIndex(([end]) => end <= away)
  );
  const [[x0, y0], [x1, y1]] = [VAULT[next - 1], VAULT[next]];
  return y0 + THREE.MathUtils.clamp((x0 - away) / (x0 - x1), 0, 1) * (y1 - y0);
}

const stairs = TREADS.map(({ x, y, deep }) => block(x - deep, 0, REAR, x, y, DOOR));

export const BUS_ROOM: Room = {
  bounds: block(-1.25, FLOOR - 0.12, REAR, 1.25, 4.3, FRONT),
  solids: [
    block(-1.25, 0, REAR, 1.25, FLOOR, FRONT),
    block(WALL - 0.04, 0, DOOR, 1.3, 4.3, FRONT),
    block(WALL - 0.04, CEILING + 0.05, REAR, 1.3, 4.3, DOOR),
    block(-1.3, 0, REAR, 0.06 - WALL, 4.3, FRONT),
    block(-1.25, 0, REAR - 0.1, INNER, 4.3, REAR + 0.16),
    block(-1.25, CEILING + 0.05, REAR - 0.1, 1.25, 4.3, REAR + 0.2),
    block(-1.25, CEILING + 0.02, DOOR, 1.25, LANDING, FRONT),
    block(WELL, CEILING + 0.05, REAR, 1.25, LANDING, DOOR),
    block(-1.25, 0, DOOR - 0.04, INNER - 0.02, CEILING, DOOR + 0.04),
    block(-1.25, 0, BULKHEAD - 0.04, 1.25, CEILING, FRONT),
    block(-1.25, LANDING, 3.72, 1.25, 4.3, FRONT),
    block(WELL - 0.03, CEILING + 0.05, REAR, WELL + 0.03, 4.3, DOOR),
    block(RAILING.from, LANDING - 0.1, DOOR - 0.03, WELL, RAILING.top, DOOR + 0.03),
    ...stairs,
    ...PLATFORM_SOLIDS,
    block(-1.25, STAIR.top - 0.02, REAR, WELL, 4.3, DOOR + 0.02),
    ...overVault(VAULT, [REAR, FRONT], 4.3),
    block(CORD - 0.03, CEILING - 0.06, DOOR, CORD + 0.03, CEILING, BULKHEAD),
    ...[1, -1].map((side) =>
      block(side * (RAIL.x - 0.05), RAIL.y - 0.015, RAIL.from, side * (RAIL.x + 0.05), CEILING, RAIL.to)
    ),
    block(LUGGAGE.x0, 0, LUGGAGE.z0, WALL, LUGGAGE.top, LUGGAGE.z1),
    block(SIDE_BENCH.back, 0, SIDE_BENCH.from, -WALL, 1.34, SIDE_BENCH.to),
    ...[1, -1].map((side) => block(side * FOOT.x, 0, FOOT.from, side * WALL, FOOT.top, BULKHEAD)),
    ...SEATS.map(({ x, z, floor, wide }) =>
      block(x - wide / 2, floor, z - 0.05, x + wide / 2, floor + SEAT.back, z + 0.07)
    ),
    ...RIDERS.map(({ floor, side, z }) => block(side * 0.76, floor, z + 0.1, side * WALL, floor + 1.3, z + 0.6)),
  ],
  seats: [
    ...SEATS.map(({ x, z, floor, wide }) =>
      block(x - wide / 2, floor, z + 0.07, x + wide / 2, floor + SITTING, z + PITCH - 0.06)
    ),
    block(SIDE_BENCH.back, FLOOR, SIDE_BENCH.from, SIDE_BENCH.front, FLOOR + SITTING, SIDE_BENCH.to),
  ],
  gates: [block(1.2, 0, REAR - 0.1, 1.4, CEILING, DOOR), block(INNER, 0, REAR - 0.3, 1.4, CEILING, REAR + 0.06)],
};

const CREAM = 0xe6d3a2;
const MAROON = 0x5e1f20;
const CHROME = 0xb4b7ba;
const OAK = 0x7a4a26;
const INK = 0x14110f;

const PANEL: Paint = { colour: MAROON, gloss: 0.34 };
const PILLAR: Paint = { colour: CREAM, gloss: 0.4 };
const FRAME: Paint = { colour: CHROME, ...METAL };
const ROOF: Paint = { colour: 0xe9dcb8, gloss: 0.32 };
const DARK: Paint = { colour: 0x1c2521, gloss: 0.3 };
const SEAT_LOOK: SeatLook = {
  cloth: { colour: 0x6b1a1e, ground: 'tartan', gloss: 0.04 },
  shell: { colour: 0x43191a, gloss: 0.35 },
  rail: CHROME,
};

const DRIVER: StillLook = {
  skin: 0xc98f6c,
  hair: 0x4a3a2c,
  hairstyle: 'crop',
  cut: 'jacket',
  coat: 0x23304a,
  legs: 0x1a1d26,
  shoes: 0x120f0d,
  shirt: 0xefe8d8,
  hat: { kind: 'cap', colour: 0x1a2338 },
};

function side(
  kit: TubeKit,
  which: number,
  along: Span,
  floor: number,
  light: Span,
  panes: readonly Span[],
  top: number
) {
  const at = (y: number) => [halfAt(y), y] as const;
  const sill = light[0] - 0.05;
  strip(kit, which, [at(floor), at(sill)], along, PANEL);
  strip(kit, which, [at(sill), at(light[0])], along, { colour: OAK, ...WOOD });
  kit.box(
    [0.03, 0.03, along[1] - along[0]],
    CHROME,
    [which * (halfAt(sill) - 0.012), sill, (along[0] + along[1]) / 2],
    METAL
  );
  pierced(kit, which, along, halfAt, { panes, light, deep: 0.048, pillar: PILLAR, frame: FRAME });
  strip(kit, which, [at(light[1]), at(top)], along, PILLAR);
}

function framed(kit: TubeKit, lining: Lining, [x0, x1]: Span, light: Span) {
  const out = lining === tail ? -0.008 : 0.008;
  const middle = (x0 + x1) / 2;
  for (const y of light) kit.box([x1 - x0 + 0.03, 0.024, 0.05], CHROME, [middle, y, lining(middle, y)[2] + out], METAL);
  for (const x of [x0, x1]) {
    const [low, high] = light.map((y) => lining(x, y)[2]);
    const [tall, run] = [light[1] - light[0], high - low];
    const at: Spot = [x, (light[0] + light[1]) / 2, (low + high) / 2 + out];
    kit.box([0.024, Math.hypot(tall, run), 0.05], CHROME, at, METAL, [Math.atan2(run, tall), 0, 0]);
  }
}

interface EndWall {
  lining: Lining;
  columns: readonly number[];
  floor: number;
  light: Span;
  panes: readonly Span[];
}

const isPane = ({ columns, panes }: EndWall, column: number) => {
  const middle = (columns[column] + columns[column + 1]) / 2;
  return panes.some(([x0, x1]) => middle > x0 && middle < x1);
};

function endWall(kit: TubeKit, end: EndWall, cove: number) {
  const { lining, columns, floor, light, panes } = end;
  const wall = sheetOver(
    columns.map((column) => {
      const top = vaultAt(lining(column, 3.8)[0]);
      const above = [0, 1, 2, 3].map((third) => light[1] + ((top - light[1]) * third) / 3);
      const [x, y] = lining(column, top);
      return [...[floor, light[0], ...above].map((height) => lining(column, height)), [x, y, cove]];
    })
  );
  const parts: [Paint, (column: number, row: number) => boolean][] = [
    [PANEL, (_, row) => row === 0],
    [PILLAR, (column, row) => row > 0 && row < 5 && !(row === 1 && isPane(end, column))],
    [ROOF, (_, row) => row === 5],
  ];
  for (const [{ colour, ...look }, wanted] of parts) kit.shape(wall(wanted), colour, [0, 0, 0], look);
  for (const pane of panes) framed(kit, lining, pane, light);
}

function apron(kit: TubeKit, lining: Lining, columns: readonly number[], y: number, from: number, paint: Paint) {
  const { colour, ...look } = paint;
  const sheet = sheetOver(
    columns.map((column) => {
      const [x, , z] = lining(column, y);
      return [
        [x, y, z],
        [x, y, from],
      ] as const;
    })
  );
  kit.shape(sheet(), colour, [0, 0, 0], look);
}

const clipped = (panes: readonly Span[], [from, to]: Span): Span[] =>
  panes.map(([z0, z1]): Span => [Math.max(z0, from), Math.min(z1, to)]).filter(([z0, z1]) => z1 - z0 > 0.1);

function bulkhead(kit: TubeKit, [floor, top]: Span, light: Span) {
  const { colour, ...look } = PANEL;
  const [z, half] = [BULKHEAD, WALL];
  const flat = (x0: number, x1: number, y0: number, y1: number, tone = colour) =>
    kit.box([x1 - x0, y1 - y0, 0.03], tone, [(x0 + x1) / 2, (y0 + y1) / 2, z], look);
  flat(-half, half, floor, light[0]);
  flat(-half, half, light[1], top, CREAM);
  for (const [x0, x1] of between([-half, half], END_PANES)) flat(x0, x1, light[0], light[1], CREAM);
  for (const [x0, x1] of END_PANES) {
    for (const y of light) kit.box([x1 - x0 + 0.03, 0.024, 0.06], CHROME, [(x0 + x1) / 2, y, z], METAL);
    for (const x of [x0, x1])
      kit.box([0.024, light[1] - light[0], 0.06], CHROME, [x, (light[0] + light[1]) / 2, z], METAL);
  }
}

function suitcase(kit: TubeKit, [w, h, d]: Spot, at: Spot, colour: number, turn = 0) {
  kit.block([w, h, d], colour, at, { ground: 'cloth', gloss: 0.18 }, [0, turn, 0], 0.03);
  for (const end of [-0.3, 0.3])
    kit.box([w + 0.008, h + 0.008, 0.03], 0x3b2415, [at[0], at[1], at[2] + end * d], { gloss: 0.3 }, [0, turn, 0]);
  kit.pipe(
    [
      [at[0] - w / 2 - 0.01, at[1] + 0.01, at[2] - 0.06],
      [at[0] - w / 2 - 0.035, at[1] + 0.03, at[2]],
      [at[0] - w / 2 - 0.01, at[1] + 0.01, at[2] + 0.06],
    ],
    0.008,
    0x3b2415,
    { gloss: 0.3 },
    5,
    3
  );
}

function lowerDeck(kit: TubeKit, fine: boolean) {
  const along: Span = [DOOR, BULKHEAD];
  const [middle, long] = [(DOOR + BULKHEAD) / 2, BULKHEAD - DOOR];
  kit.box([WALL * 2, 0.012, long], 0x7d5f3f, [0, FLOOR, middle], { ground: 'slats', gloss: 0.25 });
  for (const which of [1, -1]) side(kit, which, along, FLOOR, LOWER_LIGHT, clipped(LOWER_PANES, along), CEILING);
  kit.box([WALL * 2, 0.02, long], ROOF.colour, [0, CEILING + 0.01, middle], { gloss: ROOF.gloss });
  for (const z of every(-2.79, BULKHEAD, 1.06))
    kit.box([WALL * 2, 0.024, 0.05], CREAM, [0, CEILING - 0.012, z], { gloss: 0.4 });
  bulkhead(kit, [FLOOR, CEILING], [1.34, 2.04]);

  const back = DOOR + 0.03;
  kit.box([WALL + INNER - 0.02, 1.02, 0.02], MAROON, [(INNER - 0.02 - WALL) / 2, FLOOR + 0.51, back], { gloss: 0.34 });
  kit.box(
    [WALL + INNER - 0.02, CEILING - FLOOR - 1.02, 0.02],
    CREAM,
    [(INNER - 0.02 - WALL) / 2, (CEILING + FLOOR + 1.02) / 2, back],
    {
      gloss: 0.4,
    }
  );
  kit.box([WALL + INNER - 0.02, 0.04, 0.035], OAK, [(INNER - 0.02 - WALL) / 2, FLOOR + 1.03, back], WOOD);

  const { x0, z0, z1, top } = LUGGAGE;
  kit.box([WALL - x0, top - FLOOR, z1 - z0], MAROON, [(x0 + WALL) / 2, (top + FLOOR) / 2, (z0 + z1) / 2], {
    gloss: 0.3,
  });
  kit.box([WALL - x0 + 0.03, 0.024, z1 - z0 + 0.02], OAK, [(x0 + WALL) / 2, top, (z0 + z1) / 2], WOOD);
  kit.pipe(
    [
      [x0 + 0.02, top + 0.02, z0 + 0.03],
      [x0 + 0.02, top + 0.12, z0 + 0.05],
      [x0 + 0.02, top + 0.12, z1 - 0.05],
      [x0 + 0.02, top + 0.02, z1 - 0.03],
    ],
    0.011,
    CHROME,
    METAL,
    6,
    3
  );
  suitcase(kit, [0.26, 0.2, 0.52], [1.0, top + 0.114, -2.4], 0x8a5a30);
  suitcase(kit, [0.24, 0.24, 0.4], [1.01, top + 0.134, -1.84], 0x2f4a58, 0.08);

  const { from, to, front, back: rest } = SIDE_BENCH;
  const { colour, ...weave } = SEAT_LOOK.cloth;
  const [bench, benchLong] = [(from + to) / 2, to - from];
  kit.box(
    [front - rest, SEAT.high - 0.13, benchLong],
    0x43191a,
    [(front + rest) / 2, FLOOR + (SEAT.high - 0.13) / 2, bench],
    {
      gloss: 0.3,
    }
  );
  for (const third of [-1, 0, 1]) {
    const z = bench + (third * benchLong) / 3;
    kit.block(
      [front - rest + 0.05, 0.13, benchLong / 3 - 0.012],
      colour,
      [(front + rest) / 2, FLOOR + SEAT.high - 0.06, z],
      weave,
      undefined,
      0.045
    );
    kit.block(
      [0.1, 0.48, benchLong / 3 - 0.012],
      colour,
      [rest - 0.04, FLOOR + SEAT.high + 0.23, z],
      weave,
      [0, 0, 0.12],
      0.04
    );
  }
  kit.box([WALL + rest, 0.03, benchLong], OAK, [(rest - WALL) / 2, 1.33, bench], WOOD);
  kit.box([WALL + rest, 0.9, benchLong], MAROON, [(rest - WALL) / 2 - 0.02, FLOOR + 0.45, bench], { gloss: 0.3 });

  for (const which of [1, -1]) {
    const at: Spot = [(which * (FOOT.x + WALL)) / 2, (FOOT.top + FLOOR) / 2, (FOOT.from + BULKHEAD) / 2];
    kit.block([WALL - FOOT.x, FOOT.top - FLOOR, BULKHEAD - FOOT.from], MAROON, at, { gloss: 0.3 }, undefined, 0.03);
    kit.pipe(
      [
        [which * RAIL.x, RAIL.y, RAIL.from],
        [which * RAIL.x, RAIL.y, RAIL.to],
      ],
      0.014,
      CHROME,
      METAL,
      8
    );
    for (const z of every(DOOR + 0.42, BULKHEAD - 0.3, 1.06))
      kit.box([0.016, 0.09, 0.016], CHROME, [which * RAIL.x, CEILING - 0.045, z], METAL);
    for (const z of every(-2.26, 2, 1.06)) ceilingLamp(kit, [which * 0.68, CEILING, z], 0.06, CHROME, 0xffe3b4, 1.5);
    for (const i of [0, 2, 4])
      kit.pipe(
        [
          [which * (PLACE - WIDE / 2), FLOOR + SEAT.high, LOWER_ROWS[i] + 0.02],
          [which * (PLACE - WIDE / 2), CEILING, LOWER_ROWS[i] + 0.02],
        ],
        0.016,
        CHROME,
        METAL,
        8
      );
  }
  if (fine)
    kit.pipe(
      [
        [CORD, CEILING - 0.035, DOOR + 0.05],
        [CORD, CEILING - 0.055, -0.4],
        [CORD, CEILING - 0.035, BULKHEAD],
      ],
      0.005,
      0xa81f1c,
      { gloss: 0.3 },
      5,
      8
    );
}

function cab(kit: TubeKit) {
  const along: Span = [BULKHEAD + 0.02, CAB_END];
  const [middle, long] = [(along[0] + along[1]) / 2, along[1] - along[0]];
  const at = (y: number) => [WALL, y] as const;
  for (const which of [1, -1]) {
    strip(kit, which, [at(FLOOR), at(LOWER_LIGHT[0])], along, DARK);
    pierced(kit, which, along, () => WALL, {
      panes: [CAB_PANE],
      light: LOWER_LIGHT,
      deep: 0.06,
      pillar: DARK,
      frame: DARK,
    });
    strip(kit, which, [at(LOWER_LIGHT[1]), at(CEILING)], along, DARK);
  }
  const [boards, roof]: Paint[] = [{ colour: 0x1a1714 }, { colour: 0x3a4039 }];
  kit.box([WALL * 2, 0.012, long], boards.colour, [0, FLOOR, middle]);
  kit.box([WALL * 2, 0.02, long], roof.colour, [0, CEILING + 0.01, middle]);
  apron(kit, cabFront, NOSE_COLUMNS, FLOOR + 0.006, CAB_END, boards);
  apron(kit, cabFront, NOSE_COLUMNS, CEILING, CAB_END, roof);
  const light: Span = [1.34, 2.06];
  const end = { lining: cabFront, columns: NOSE_COLUMNS, floor: FLOOR, light, panes: END_PANES };
  const { colour, ...look } = DARK;
  const wall = sheetOver(NOSE_COLUMNS.map((column) => [FLOOR, ...light, CEILING].map((y) => cabFront(column, y))));
  kit.shape(
    wall((column, row) => !(row === 1 && isPane(end, column))),
    colour,
    [0, 0, 0],
    look
  );
  for (const pane of END_PANES) framed(kit, cabFront, pane, light);
  kit.block([TURN * 2, 0.34, 0.34], 0x20241f, [0, 1.16, 3.76], { gloss: 0.3 }, [0.12, 0, 0], 0.05);
  const [seatAt, wheel]: Spot[] = [
    [-0.52, FLOOR, 2.82],
    [-0.52, 1.38, 3.36],
  ];
  const tilt = 0.95;
  kit.shape(new THREE.TorusGeometry(0.27, 0.016, 6, 24), INK, wheel, { gloss: 0.6 }, [tilt, 0, 0]);
  kit.box([0.5, 0.02, 0.03], INK, wheel, { gloss: 0.5 }, [tilt, 0, 0]);
  kit.pipe([wheel, [-0.52, 0.9, 3.72]], 0.03, INK, { gloss: 0.4 }, 8);
  kit.block([0.5, 0.12, 0.44], 0x2b1a14, [seatAt[0], FLOOR + 0.44, seatAt[2] + 0.02], { gloss: 0.3 }, undefined, 0.04);
  kit.block([0.5, 0.5, 0.1], 0x2b1a14, [seatAt[0], FLOOR + 0.76, seatAt[2] - 0.22], { gloss: 0.3 }, [-0.1, 0, 0], 0.04);
  const rim = (side: number): Spot => {
    const [out, near] = [0.27 * Math.cos(0.8), -0.27 * Math.sin(0.8)];
    return [side * out, wheel[1] - FLOOR + near * Math.cos(tilt), wheel[2] - seatAt[2] + near * Math.sin(tilt)];
  };
  const hold = (side: number) => ({ round: 0.016, twist: -1.1, elbow: [side * 0.8, -0.6, -0.4] as const });
  const hands = [rim(1), rim(-1)] as const;
  const driving = reaching(seated(0.42, { hands, holds: [hold(1), hold(-1)] }), hands);
  const { body, head } = stillFigure(DRIVER, driving, 'far');
  const place = new THREE.Matrix4().setPosition(...seatAt);
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });
}

function shelf(kit: TubeKit) {
  const [top, tall, deep] = [UPPER_LIGHT[0] - 0.028, 0.045, 0.2];
  const edge = nose(0, top)[2] - deep;
  const sheet = sheetOver(
    NOSE_COLUMNS.slice(1, -1).map((column) => {
      const [x, , z] = nose(column, top);
      const front = Math.min(edge, z);
      return [
        [x, top - tall, z],
        [x, top - tall, front],
        [x, top, front],
        [x, top, z],
      ] as const;
    })
  );
  kit.shape(sheet(), OAK, [0, 0, 0], WOOD);
}

function upperDeck(kit: TubeKit, fine: boolean) {
  const wood = { ground: 'slats', gloss: 0.25 } as const;
  const boards: Paint = { colour: 0x7d5f3f, ...wood };
  const floor = LANDING + 0.004;
  kit.box([WALL * 2, 0.012, NOSE.until - DOOR], boards.colour, [0, floor, (DOOR + NOSE.until) / 2], wood);
  kit.box(
    [WALL - WELL, 0.012, DOOR - TAIL.until],
    boards.colour,
    [(WALL + WELL) / 2, floor, (DOOR + TAIL.until) / 2],
    wood
  );
  apron(kit, nose, NOSE_COLUMNS, floor + 0.006, NOSE.until, boards);
  apron(kit, tail, TAIL_COLUMNS, floor + 0.006, TAIL.until, boards);
  for (const [which, along] of [
    [1, [TAIL.until, NOSE.until]],
    [-1, [DOOR, NOSE.until]],
  ] as [number, Span][])
    side(kit, which, along, LANDING, UPPER_LIGHT, clipped(UPPER_PANES, [along[0] + 0.05, along[1] - 0.05]), 3.8);
  vaulted(kit, VAULT, [DOOR, NOSE.cove], ROOF);
  const past = VAULT.findIndex(([x]) => x < 0);
  vaulted(kit, [...VAULT.slice(0, past), [WELL, 4.085]], [TAIL.cove, DOOR], ROOF);
  for (const z of every(-1.51, 3, 1.06))
    if (fine)
      kit.pipe(
        VAULT.map(([x, y]): Spot => [x, y - 0.006, z]),
        0.012,
        CREAM,
        { gloss: 0.4 },
        5,
        1
      );
  const ahead = { lining: nose, columns: NOSE_COLUMNS, floor: LANDING, light: UPPER_LIGHT, panes: END_PANES };
  endWall(kit, ahead, NOSE.cove);
  const behind = { lining: tail, columns: TAIL_COLUMNS, floor: LANDING, light: TAIL_LIGHT, panes: [TAIL_PANE] };
  endWall(kit, behind, TAIL.cove);
  shelf(kit);
  const rail = UPPER_LIGHT[0] + 0.1;
  const before = (x: number, by: number): Spot => [x, rail, nose(x, rail)[2] - by];
  kit.pipe(
    [before(-0.99, 0), before(-0.92, 0.075), before(0, 0.1), before(0.92, 0.075), before(0.99, 0)],
    0.015,
    0xb08f4e,
    METAL,
    8,
    4
  );

  const wellFace = WELL + 0.026;
  const heights = [LANDING, LANDING + 0.9, 3.55, 3.85, 4.085];
  const partition = sheetOver(
    [1, 0].map((far) => heights.map((y) => [wellFace, y, far ? tail(wellFace, y)[2] : DOOR] as const))
  );
  for (const [{ colour, ...look }, rows] of [
    [PANEL, [0]],
    [PILLAR, [1, 2, 3]],
  ] as [Paint, number[]][])
    kit.shape(
      partition((_, row) => rows.includes(row)),
      colour,
      [0, 0, 0],
      look
    );
  const jamb = [WALL + 0.01, 1.075];
  kit.box(
    [jamb[0] - jamb[1], STAIR.top - LANDING, 0.02],
    CREAM,
    [-(jamb[0] + jamb[1]) / 2, (STAIR.top + LANDING) / 2, DOOR],
    { gloss: 0.4 }
  );
  const over = sheetOver(
    [-halfAt(3.8), -TURN, -0.74, -0.32, wellFace].map((x) => {
      const top = vaultAt(x);
      return [
        [x, Math.min(STAIR.top, top), DOOR],
        [x, top, DOOR],
      ] as const;
    })
  );
  kit.shape(over(), CREAM, [0, 0, 0], { gloss: 0.4 });
  const { from, top } = RAILING;
  kit.box(
    [WELL - from + 0.03, top - LANDING - 0.06, 0.02],
    MAROON,
    [(from + WELL) / 2, (top + LANDING) / 2 - 0.02, DOOR],
    { gloss: 0.34 }
  );
  kit.pipe(
    [
      [from, LANDING, DOOR],
      [from, top - 0.06, DOOR],
      [from + 0.05, top, DOOR],
      [WELL + 0.02, top, DOOR],
    ],
    0.018,
    CHROME,
    METAL,
    8,
    4
  );
  for (const which of [1, -1])
    for (const z of every(-2.3, 3.4, 1.4)) ceilingLamp(kit, [which * 0.52, 4.055, z], 0.06, CHROME, 0xffe3b4, 1.5);
}

const lamp = { colour: 0xffd6a0, gap: 1.06 };
const passing = (y: number) =>
  [1, -1].map((which) => ({
    at: [which * 2.5, y] as const,
    gap: 17,
    first: 0,
    span: [-40, 40] as const,
    colour: 0xffb868,
    power: 0.5,
    reach: 1.7,
  }));

function printsOf(level: 'lower' | 'upper'): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  const hang = (name: BusPrint, [x, y, z]: Spot, turn: number, size = 1) =>
    made.push(busPrints.printSheet(name).scale(size, size, 1).rotateY(turn).translate(x, y, z));
  if (level === 'lower') {
    hang('rules', [-0.62, 1.56, DOOR + 0.043], 0);
    hang('seats', [-0.1, 2.06, DOOR + 0.043], 0);
    hang('bell', [0, 2.075, BULKHEAD - 0.018], Math.PI);
    return made;
  }
  for (const [i, [from, to]] of UPPER_PANES.slice(1).entries())
    for (const which of [1, -1]) {
      const name = ADVERTS[(i * 2 + (which + 1) / 2) % ADVERTS.length];
      hang(name, [which * (halfAt(3.8) - 0.004), 3.688, (from + to) / 2], (-which * Math.PI) / 2, 0.92);
    }
  hang('mind', [(WELL - WALL) / 2 - 0.02, 3.93, DOOR + 0.014], 0);
  hang('bell', [0.62, 2.62, nose(0.62, 2.62)[2] - 0.012], Math.PI);
  return made;
}

export const busInterior: Interior = {
  key: 'bus',
  reach: 9,
  print: { picture: busPrints.picture, gloss: 0.3 },
  parts: [
    {
      light: () =>
        tubeLight(
          [
            ...[1, -1].map((which) => ({
              ...lamp,
              at: [which * 0.68, 2.1] as const,
              first: -2.26,
              span: [-2.26, 3] as const,
              power: 0.95,
              reach: 1.05,
            })),
            ...passing(2.1),
          ],
          0x63523e,
          [0, 100, 1]
        ),
      build: (kit, fine) => {
        lowerDeck(kit, fine);
        cab(kit);
        furnish(kit, FLOOR, fine);
      },
      prints: () => printsOf('lower'),
      outside: [2, 3],
    },
    {
      light: () =>
        tubeLight(
          [
            ...[1, -1].map((which) => ({
              ...lamp,
              gap: 1.4,
              at: [which * 0.52, 3.98] as const,
              first: -2.3,
              span: [-3.7, 3.4] as const,
              power: 0.95,
              reach: 1.1,
            })),
            ...passing(3.4),
          ],
          0x63523e,
          [0, 100, 1]
        ),
      build: (kit, fine) => {
        upperDeck(kit, fine);
        furnish(kit, LANDING, fine);
      },
      prints: () => printsOf('upper'),
      outside: [2, 3],
    },
  ],
};

function furnish(kit: TubeKit, deck: number, fine: boolean) {
  for (const { x, z, floor, wide, aisle } of SEATS)
    if (floor === deck) seat(kit, [x, floor, z], wide, aisle, SEAT_LOOK, fine);
  RIDERS.forEach(({ floor, side: which, z }, who) => {
    const grain = kit.fine && who < 3 ? 'near' : 'far';
    if (floor === deck) rider(kit, who, SEAT.high, [which * WINDOW_PLACE, floor, z + 0.22], 0, undefined, grain);
  });
}
