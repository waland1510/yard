import * as THREE from 'three';
import type { Interior } from '../interior';
import { rider } from '../room-people';
import { between, ceilingLamp, METAL, type Paint, SEAT, type SeatLook, SITTING, seat, WOOD } from '../saloon-kit';
import { seated, stillFigure } from '../still-figure';
import { type Spot, type TubeKit, type TubeLight, tubeLight } from '../tube-light';
import { block, type Entrance, type Room } from '../vehicle-kit';
import { every } from '../vehicle-shell';
import { HUNG } from './room-adverts';
import { bring, CREW, LOCALS } from './room-company';
import { type StreetcarPrint, streetcarPrints } from './room-streetcar-prints';
import { seatedRaccoon } from './vehicle-critters';
import {
  BACK_WINDOWS,
  DOOR_HEAD,
  DOORS,
  DOORWAYS,
  FLOOR,
  LIGHT,
  LINING,
  openings,
  SIDES,
  SLITS,
  STEP,
  WINDOWS,
  WINDSCREEN,
} from './vehicle-streetcar-plan';
import {
  CAR,
  cuts,
  dome,
  FLANK,
  onBody,
  onRoof,
  type Ring,
  reveal,
  rim,
  roundTrip,
  sheet,
  skin,
} from './vehicle-streetcar-shell';

type Span = readonly [from: number, to: number];

const WALL = CAR.half + LINING;
/** Nearer than `WALL`, or whoever leans on the lining is off the floor and out of `bounds`. */
const SHOULDER = 1.04;
const CAB = 3.24;
const TAIL = -4.05;
const PITCH = 0.74;
const STRAIGHT: Span = [-3.38, 3.38];
/** `STRAIGHT_X / 2 + ARC` in vehicle-streetcar-shell.ts. */
const CURVE = 1.725;

const PAIR = { x: 0.7, wide: 0.8 };
const LONE = { x: -0.87, wide: 0.46 };
const AISLE = (PAIR.x - PAIR.wide / 2 + LONE.x + LONE.wide / 2) / 2;
const REAR_ROWS = every(-3.1, -3.1 + 2 * PITCH, PITCH);
const FRONT_ROWS = [0.5, 0.5 + PITCH];
const BENCH = { from: 0.56, to: 2.08, front: -0.6, back: -0.98 };
const LAST = { front: -3.52, back: -3.96, half: 0.98 };
const SCREENS = [-0.66, 0.45, 2.14];
const SCREEN_TOP = 1.24;

interface Place {
  x: number;
  z: number;
  wide: number;
  aisle: number;
}

const SEATS: readonly Place[] = [
  ...[...REAR_ROWS, ...FRONT_ROWS].map((z) => ({ ...PAIR, z, aisle: -1 })),
  ...REAR_ROWS.map((z) => ({ ...LONE, z, aisle: 1 })),
];

const WINDOW_PLACE = 0.9;
const RIDERS = [
  { who: 1, x: LONE.x, z: REAR_ROWS[1] },
  { who: 3, x: WINDOW_PLACE, z: FRONT_ROWS[0] },
] as const;
const ON_THE_BENCH = { who: 2, z: 1.72 };
const ON_THE_LAST = { who: 4, x: -0.62 };
const RACCOON = { x: WINDOW_PLACE, z: FRONT_ROWS[1] };

const inWalls = between([-4.5, 4.5], DOORWAYS);

export const STREETCAR_ROOM: Room = {
  bounds: block(-STEP.edge, FLOOR - 0.12, -4.3, STEP.edge, 3, CAB + 0.1),
  solids: [
    block(-STEP.edge, 0, -4.3, STEP.edge, FLOOR, 4.3),
    ...SIDES.flatMap((side) => inWalls.map(([z0, z1]) => block(side * SHOULDER, 0, z0, side * 1.4, 3, z1))),
    block(-1.4, 0, -4.6, 1.4, 3, TAIL + 0.08),
    block(-1.4, 0, CAB - 0.03, 1.4, 3, 4.6),
    ...SCREENS.flatMap((z) => [
      block(PAIR.x - PAIR.wide / 2, FLOOR, z - 0.03, 1.4, SCREEN_TOP, z + 0.03),
      block(LONE.x + LONE.wide / 2, FLOOR, z - 0.03, -1.4, SCREEN_TOP, z + 0.03),
    ]),
    ...SEATS.map(({ x, z, wide }) => block(x - wide / 2, FLOOR, z - 0.05, x + wide / 2, FLOOR + SEAT.back, z + 0.07)),
    ...[...RIDERS, { ...RACCOON }].map(({ x, z }) => block(x - 0.18, FLOOR, z + 0.1, x + 0.3, FLOOR + 1.3, z + 0.6)),
    block(BENCH.back, FLOOR, BENCH.from, -1.4, 1.4, BENCH.to),
    block(BENCH.back, FLOOR, ON_THE_BENCH.z - 0.24, BENCH.front, FLOOR + 1.3, ON_THE_BENCH.z + 0.24),
    block(-1.4, FLOOR, -4.4, 1.4, FLOOR + SEAT.back, LAST.back + 0.06),
    block(ON_THE_LAST.x - 0.24, FLOOR, LAST.back, ON_THE_LAST.x + 0.24, FLOOR + 1.3, LAST.front),
  ],
  seats: [
    ...SEATS.map(({ x, z, wide }) =>
      block(x - wide / 2, FLOOR, z + 0.07, x + wide / 2, FLOOR + SITTING, z + PITCH - 0.06)
    ),
    block(BENCH.back, FLOOR, BENCH.from, BENCH.front, FLOOR + SITTING, BENCH.to),
    block(-LAST.half, FLOOR, LAST.back, LAST.half, FLOOR + SITTING, LAST.front),
  ],
  gates: SIDES.flatMap((side) =>
    DOORWAYS.map(([z0, z1]) => block(side * 0.92, 0, z0 - 0.1, side * 1.4, DOOR_HEAD, z1 + 0.1))
  ),
};

const OUTSIDE = 2.05;
const [FRONT_DOOR, REAR_DOOR] = [2.7, -0.1];
const doorFor = (z: number) => (z > (FRONT_DOOR + REAR_DOOR) / 2 ? FRONT_DOOR : REAR_DOOR);

export const STREETCAR_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const side = x < 0 ? -1 : 1;
    const door = new THREE.Vector3(side * OUTSIDE, 1.7, doorFor(z));
    if (Math.abs(x) > 1.6 || Math.abs(z) < CAR.long) return [door];
    return [new THREE.Vector3(side * OUTSIDE, 1.7, Math.sign(z) * (CAR.long + 0.5)), door];
  },
  inside: ({ x, z }) => [
    new THREE.Vector3((x < 0 ? -1 : 1) * 0.7, FLOOR + 1.68, doorFor(z)),
    new THREE.Vector3(AISLE, FLOOR + 1.7, doorFor(z)),
  ],
  solids: [
    block(-STEP.edge + 0.01, 0, -4.29, STEP.edge - 0.01, FLOOR, 4.29),
    ...SIDES.flatMap((side) => [
      ...between([-4.29, 4.29], DOORWAYS).map(([z0, z1]) =>
        block(side * 1.01, 0, z0 === -4.29 ? z0 : z0 + 0.01, side * 1.19, 3, z1 === 4.29 ? z1 : z1 - 0.01)
      ),
      ...DOORWAYS.map(([z0, z1]) => block(side * STEP.edge, 0, z0 + 0.01, side * 1.19, STEP.height, z1 - 0.01)),
    ]),
    block(-1.19, 0, 4.0, 1.19, 3, 4.29),
    block(-1.19, 0, -4.29, 1.19, 3, -4.0),
  ],
  roof: block(-1.2, 0, -CAR.long, 1.2, 2.9, CAR.long),
};

const TEAL = 0x2c655d;
const CREAM = 0xefe2c4;
const CHROME = 0xb2b7ba;
const LEATHER = 0xa3202a;
const INK = 0x14110f;
const YELLOW = 0xf0b429;
const LINO = 0x8a5444;
const RIBBED = 0x7d746c;

const DADO: Paint = { colour: TEAL, gloss: 0.42 };
const UPPER: Paint = { colour: CREAM, gloss: 0.4 };
const ROOF: Paint = { colour: 0xf4ecd6, gloss: 0.34 };
const RUBBER = { ground: 'tread', gloss: 0.2 } as const;
const SEAT_LOOK: SeatLook = {
  cloth: { colour: LEATHER, gloss: 0.42 },
  shell: { colour: 0xe4d5b2, gloss: 0.42 },
  rail: CHROME,
};

/** Has to stay this low over the ends: the boxes of the blinds hang into the car there. */
const CEILING: readonly Ring[] = [
  [CAR.eaves, 0, 0],
  [2.555, 0.02, 0.36],
  [2.62, 0.07, 0.46],
  [2.69, 0.18, 0.62],
  [2.75, 0.4, 0.95],
  [2.785, 0.72, 1.5],
];
const TOP = CEILING[CEILING.length - 1];
export const ceilingAt = (x: number) => {
  const inset = CAR.half - 0.05 + LINING - Math.abs(x);
  const above = CEILING.findIndex(([, side]) => side > inset);
  if (above < 0) return TOP[0];
  const [[y0, s0], [y1, s1]] = [CEILING[above - 1], CEILING[above]];
  return y0 + ((y1 - y0) * (inset - s0)) / (s1 - s0);
};

/** `outline` has to be convex. */
function flat(outline: readonly (readonly [x: number, z: number])[], y: number) {
  const made = new THREE.BufferGeometry();
  made.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      outline.flatMap(([x, z]) => [x, y, z]),
      3
    )
  );
  made.setIndex(outline.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  made.computeVertexNormals();
  return made;
}

function lining(kit: TubeKit, fine: boolean) {
  const [stops, holes] = [roundTrip(fine), openings(fine)];
  const wall = ({ colour, ...look }: Paint, ...heights: number[]) =>
    kit.shape(skin(heights, holes, stops, LINING), colour, [0, 0, 0], look);
  wall(DADO, FLOOR, LIGHT[0] - 0.05);
  wall(UPPER, LIGHT[0] - 0.05, 1.52, LIGHT[1], CAR.eaves);
  kit.shape(dome(CEILING, stops, LINING), ROOF.colour, [0, 0, 0], { gloss: ROOF.gloss });
  const cap = stops.map((along) => {
    const [x, , z] = onRoof(TOP, along, LINING);
    return [x, z] as const;
  });
  kit.shape(flat(cap, TOP[0]), ROOF.colour, [0, 0, 0], { gloss: ROOF.gloss });

  for (const hole of [...WINDOWS, ...BACK_WINDOWS, ...WINDSCREEN]) {
    kit.shape(reveal(hole, [0.004, LINING], fine), CREAM, [0, 0, 0], { gloss: 0.4 });
    for (const strip of rim(hole, 0.018, LINING - 0.004, fine)) kit.shape(strip, CHROME, [0, 0, 0], METAL);
  }
  for (const hole of DOORS) {
    const inside = { ...hole, low: FLOOR };
    kit.shape(reveal(inside, [0, LINING], fine), 0x6d141c, [0, 0, 0], { gloss: 0.4 });
    for (const strip of rim(inside, 0.024, LINING - 0.005, fine).slice(1)) kit.shape(strip, CHROME, [0, 0, 0], METAL);
  }
  if (fine) for (const slit of SLITS) kit.shape(reveal(slit, [0.004, LINING], fine), CREAM, [0, 0, 0], { gloss: 0.4 });
  for (const { from, to } of WINDOWS)
    kit.shape(sheet([from, to], [1.945, 1.975], LINING / 2, [1, 1]), CHROME, [0, 0, 0], METAL);

  for (const side of SIDES)
    for (const [z0, z1] of between(STRAIGHT, DOORWAYS)) {
      const at = (x: number, y: number): Spot => [side * x, y, (z0 + z1) / 2];
      kit.box([0.05, 0.026, z1 - z0 - 0.05], 0x8a5a30, at(WALL - 0.02, LIGHT[0] - 0.05), WOOD);
      kit.box([0.02, 0.09, z1 - z0 - 0.05], CHROME, at(WALL - 0.008, FLOOR + 0.045), METAL);
    }
}

function floor(kit: TubeKit, fine: boolean) {
  const lino = { gloss: 0.3 };
  const [y, edge] = [FLOOR, STEP.edge];
  const patch = (x0: number, x1: number, [z0, z1]: Span) =>
    kit.shape(
      flat(
        [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
        ],
        y
      ),
      LINO,
      [0, 0, 0],
      lino
    );
  patch(-edge, edge, STRAIGHT);
  for (const side of SIDES) for (const span of between(STRAIGHT, DOORWAYS)) patch(side * edge, side * WALL, span);
  for (const middle of [0, FLANK.tail]) {
    const outline = cuts(middle - CURVE, middle + CURVE, fine ? 16 : 8).map((along) => {
      const { x, z } = onBody(along, FLOOR, LINING);
      return [x, z] as const;
    });
    kit.shape(flat(outline, y), LINO, [0, 0, 0], lino);
  }

  const [from, to] = [LONE.x + LONE.wide / 2 + 0.02, PAIR.x - PAIR.wide / 2 - 0.02];
  kit.box([to - from, 0.012, CAB + 3.5], RIBBED, [(from + to) / 2, y, (CAB - 3.5) / 2], RUBBER);
  for (const [z0, z1] of DOORWAYS) {
    const [middle, wide] = [(z0 + z1) / 2, z1 - z0];
    for (const [side, inner] of [
      [1, to],
      [-1, -from],
    ]) {
      kit.box([edge - inner - 0.05, 0.012, wide], RIBBED, [(side * (edge + inner - 0.05)) / 2, y, middle], RUBBER);
      kit.box([0.05, 0.02, wide], YELLOW, [side * (edge - 0.025), y - 0.001, middle], { gloss: 0.3 });
      kit.box([0.012, y - STEP.height, wide], 0x5b2a26, [side * (edge + 0.004), (y + STEP.height) / 2, middle], lino);
      const [well, deep] = [(edge + CAR.half) / 2 - 0.01, CAR.half - edge - 0.02];
      kit.box([deep, 0.03, wide], RIBBED, [side * well, STEP.height - 0.015, middle], RUBBER);
      kit.box([0.04, 0.034, wide], YELLOW, [side * (CAR.half - 0.045), STEP.height - 0.014, middle], { gloss: 0.3 });
      for (const z of [z0 + 0.004, z1 - 0.004])
        kit.box([deep, y - STEP.height + 0.02, 0.008], 0x6d141c, [side * well, (y + STEP.height) / 2, z], {
          gloss: 0.4,
        });
    }
  }
}

function rail(kit: TubeKit, points: readonly Spot[], radius = 0.016, steps = 4) {
  kit.pipe(points, radius, CHROME, METAL, points.length === 2 ? 7 : 6, steps);
}

function screens(kit: TubeKit) {
  for (const z of SCREENS)
    for (const [side, inner] of [
      [1, PAIR.x - PAIR.wide / 2],
      [-1, -(LONE.x + LONE.wide / 2)],
    ]) {
      const wide = WALL - inner;
      const middle = side * (inner + wide / 2);
      kit.box([wide - 0.03, SCREEN_TOP - FLOOR - 0.12, 0.022], TEAL, [middle, (SCREEN_TOP + FLOOR) / 2 + 0.02, z], {
        gloss: 0.42,
      });
      rail(kit, [
        [side * inner, SCREEN_TOP, z],
        [side * WALL, SCREEN_TOP, z],
      ]);
      rail(kit, [
        [side * inner, FLOOR, z],
        [side * inner, ceilingAt(inner), z],
      ]);
      kit.box([0.05, 0.07, 0.05], LEATHER, [side * inner, 1.62, z], { gloss: 0.5 });
      kit.shape(
        new THREE.CylinderGeometry(0.013, 0.013, 0.012, 10),
        YELLOW,
        [side * inner, 1.625, z - 0.03],
        { gloss: 0.4 },
        [Math.PI / 2, 0, 0]
      );
    }
}

function lastSeat(kit: TubeKit, fine: boolean) {
  const { colour, ...hide } = SEAT_LOOK.cloth;
  const across = fine ? 14 : 6;
  const reach = 1.5;
  const [low, high] = [FLOOR + SEAT.high - 0.04, FLOOR + SEAT.back];
  const span: Span = [FLANK.tail - reach, FLANK.tail + reach];
  kit.shape(sheet(span, [low, high], -0.17, [across, 1]), colour, [0, 0, 0], hide);
  const ledge = sheet(span, [0, 1], 0, [across, 1]);
  const { position } = ledge.attributes;
  for (let i = 0; i < position.count; i++) {
    const { x, z } = onBody(
      span[0] + ((span[1] - span[0]) * (i % (across + 1))) / across,
      high,
      i > across ? -0.17 : LINING
    );
    position.setXYZ(i, x, high, z);
  }
  ledge.computeVertexNormals();
  kit.shape(ledge, 0xe4d5b2, [0, 0, 0], { gloss: 0.42 });
  rail(
    kit,
    Array.from({ length: 9 }, (_, i) => onBody(span[0] + ((span[1] - span[0]) * i) / 8, high + 0.02, -0.17).toArray()),
    0.012,
    2
  );
  const { front } = LAST;
  for (const third of [-1, 0, 1]) {
    const wide = (LAST.half * 2) / 3;
    kit.block(
      [wide - 0.012, 0.13, 0.3],
      colour,
      [third * wide, FLOOR + SEAT.high - 0.065, front - 0.15],
      hide,
      undefined,
      0.04
    );
    kit.block(
      [third === 0 ? wide - 0.012 : wide - 0.2, 0.12, 0.42],
      colour,
      [third * (wide - 0.09), FLOOR + SEAT.high - 0.068, front - 0.42],
      hide,
      undefined,
      0.03
    );
  }
  kit.box([LAST.half * 2 - 0.02, SEAT.high - 0.12, 0.02], TEAL, [0, FLOOR + (SEAT.high - 0.12) / 2, front - 0.05], {
    gloss: 0.4,
  });
}

function sideBench(kit: TubeKit) {
  const { from, to, front, back } = BENCH;
  const { colour, ...hide } = SEAT_LOOK.cloth;
  const [middle, long] = [(from + to) / 2, to - from];
  kit.box(
    [front - back - 0.06, SEAT.high - 0.13, long],
    TEAL,
    [(front + back) / 2 - 0.05, FLOOR + (SEAT.high - 0.13) / 2, middle],
    {
      gloss: 0.4,
    }
  );
  for (const third of [-1, 0, 1]) {
    const z = middle + (third * long) / 3;
    kit.block(
      [front - back + 0.06, 0.13, long / 3 - 0.012],
      colour,
      [(front + back) / 2, FLOOR + SEAT.high - 0.065, z],
      hide,
      undefined,
      0.045
    );
    kit.block(
      [0.09, 0.48, long / 3 - 0.012],
      colour,
      [back - 0.045, FLOOR + SEAT.high + 0.23, z],
      hide,
      [0, 0, 0.12],
      0.036
    );
  }
  for (const z of [from + long / 3, from + (2 * long) / 3])
    rail(
      kit,
      [
        [back, FLOOR + SEAT.high + 0.02, z],
        [back + 0.02, FLOOR + 0.66, z],
        [front - 0.08, FLOOR + 0.66, z],
        [front - 0.02, FLOOR + SEAT.high - 0.02, z],
      ],
      0.012
    );
}

function strapsAndCords(kit: TubeKit, fine: boolean) {
  const [from, to] = [-3.3, 2.1];
  for (const x of [PAIR.x - PAIR.wide / 2 - 0.03, LONE.x + LONE.wide / 2 + 0.03]) {
    const [y, roof] = [2.56, ceilingAt(x)];
    rail(
      kit,
      [
        [x, y, from],
        [x, y, to],
      ],
      0.014
    );
    for (const z of every(from + 0.05, to - 0.05, (to - from - 0.1) / 4))
      kit.box([0.014, roof - y, 0.014], CHROME, [x, (roof + y) / 2, z], METAL);
    for (const z of every(from + 0.35, to - 0.3, fine ? 0.47 : 0.94)) {
      const sway = 0.05 * Math.sin(z * 7);
      kit.box([0.03, 0.27, 0.006], LEATHER, [x, y - 0.14, z + sway * 0.13], { gloss: 0.35 }, [sway, 0, 0]);
      kit.shape(
        new THREE.TorusGeometry(0.052, 0.0085, 3, fine ? 12 : 7),
        CREAM,
        [x, y - 0.325, z - sway * 0.32],
        { gloss: 0.6 },
        [sway, Math.PI / 2, 0]
      );
    }
  }
  if (!fine) return;
  for (const side of SIDES)
    for (const [z0, z1] of between([-3.32, 2.1], DOORWAYS)) {
      const hooks = every(z0 + 0.04, z1 - 0.04, (z1 - z0 - 0.08) / Math.round((z1 - z0) / 0.62));
      const x = side * (WALL - 0.075);
      const cord = hooks.flatMap((z, i): Spot[] =>
        i === 0
          ? [[x, 2.27, z]]
          : [
              [x, 2.245, (hooks[i - 1] + z) / 2],
              [x, 2.27, z],
            ]
      );
      kit.pipe(cord, 0.0055, YELLOW, { gloss: 0.4 }, 4, 2);
      for (const z of hooks) kit.box([0.05, 0.012, 0.012], CHROME, [side * (WALL - 0.05), 2.27, z], METAL);
    }
}

const COVE = { top: 0.852, foot: 1.074, card: { x: 0.9675, y: 2.6235, lean: 0.934 } } as const;

function lamps(kit: TubeKit) {
  for (const side of SIDES)
    for (const z of LAMPS) {
      const x = side * ACROSS;
      ceilingLamp(kit, [x, ceilingAt(ACROSS) - 0.006, z], 0.075, CHROME, 0xffe6b8, 1.5);
      kit.shape(new THREE.RingGeometry(0.042, 0.05, 11), CHROME, [x, ceilingAt(ACROSS) - 0.0255, z], METAL, [
        Math.PI / 2,
        0,
        0,
      ]);
    }
  for (const z of [-2.62, -1.87, -1.12, 0.87, 1.62]) {
    const points = [COVE.top, 0.72, 0.5, 0.2, -0.2, -0.5, -0.72, -COVE.top].map(
      (x): Spot => [x, ceilingAt(x) - 0.004, z]
    );
    kit.pipe(points, 0.012, CREAM, { gloss: 0.4 }, 4, 1);
  }
  for (const side of SIDES)
    for (const x of [COVE.top, COVE.foot]) {
      const y = ceilingAt(x) - 0.006;
      rail(
        kit,
        [
          [side * x, y, -3.3],
          [side * x, y, 2.36],
        ],
        0.009
      );
    }
}

function cab(kit: TubeKit) {
  const [left, right] = [WALL - 0.03, -0.2];
  const middle = (left + right) / 2;
  kit.block([left - right, SCREEN_TOP + 0.12 - FLOOR, 0.03], TEAL, [middle, (SCREEN_TOP + 0.12 + FLOOR) / 2, CAB], {
    gloss: 0.42,
  });
  rail(kit, [
    [left, SCREEN_TOP + 0.14, CAB],
    [right, SCREEN_TOP + 0.14, CAB],
  ]);
  rail(
    kit,
    [
      [right, FLOOR, CAB],
      [right, ceilingAt(right), CAB],
    ],
    0.02
  );
  rail(
    kit,
    [
      [left - 0.2, SCREEN_TOP + 0.14, CAB],
      [left - 0.2, 2.5, CAB],
    ],
    0.01
  );
  rail(
    kit,
    [
      [right, 2.1, CAB],
      [left, 2.1, CAB],
    ],
    0.01
  );

  const box: Spot = [-0.52, FLOOR, CAB + 0.18];
  kit.box([0.12, 0.72, 0.12], CHROME, [box[0], FLOOR + 0.36, box[2]], METAL);
  kit.block([0.24, 0.3, 0.22], 0x8b9094, [box[0], FLOOR + 0.86, box[2]], METAL, undefined, 0.02);
  kit.block([0.2, 0.2, 0.18], 0xbfd3cf, [box[0], FLOOR + 1.11, box[2]], { gloss: 0.9 }, undefined, 0.02);
  kit.shape(new THREE.CylinderGeometry(0.1, 0.06, 0.07, 12, 1, true), CHROME, [box[0], FLOOR + 1.25, box[2]], METAL);
  const dash = 3.86;
  kit.block([1.9, 0.22, 0.34], 0x22383a, [0, 1.24, dash], { gloss: 0.35 }, [0.16, 0, 0], 0.05);
  kit.box([1.7, 0.7, 0.04], TEAL, [0, 0.8, dash + 0.08], { gloss: 0.35 });
  const wheelman: Spot = [0.36, FLOOR, 3.42];
  for (const [i, x] of [0.14, 0.36, 0.58].entries()) {
    kit.shape(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 14), CHROME, [x, 1.36, dash - 0.09], METAL, [0.5, 0, 0]);
    kit.glow(new THREE.CircleGeometry(0.048, 14), 0xf6e8bb, 0.62, [x, 1.371, dash - 0.084], [0.5 - Math.PI / 2, 0, 0]);
    kit.box([0.006, 0.004, 0.04], 0xb3202a, [x, 1.374, dash - 0.088], undefined, [0.5, i * 0.9 - 1, 0]);
  }
  for (const [i, x] of every(-0.6, 0.0, 0.1).entries()) {
    kit.shape(new THREE.CylinderGeometry(0.014, 0.018, 0.03, 6), i % 3 ? INK : 0xb3202a, [x, 1.37, dash - 0.06], {
      gloss: 0.6,
    });
  }
  rail(
    kit,
    [
      [0.72, 1.34, dash - 0.1],
      [0.72, 1.5, dash - 0.18],
    ],
    0.013
  );
  kit.shape(new THREE.SphereGeometry(0.03, 10, 7), INK, [0.72, 1.51, dash - 0.185], { gloss: 0.7 });
  kit.block([0.46, 0.11, 0.42], INK, [wheelman[0], FLOOR + 0.42, wheelman[2]], { gloss: 0.35 }, undefined, 0.04);
  kit.pipe(
    [
      [wheelman[0], FLOOR, wheelman[2]],
      [wheelman[0], FLOOR + 0.38, wheelman[2]],
    ],
    0.05,
    CHROME,
    METAL,
    10
  );
  const { body, head } = stillFigure(
    CREW,
    seated(0.44, {
      hands: [
        [0.34, 0.98, 0.32],
        [-0.1, 0.96, 0.32],
      ],
      glance: 0.12,
    }),
    'far'
  );
  const place = new THREE.Matrix4().setPosition(...wheelman);
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });

  kit.shape(
    new THREE.SphereGeometry(0.13, 14, 3, 0, Math.PI * 2, 0, 0.9),
    0x77909c,
    [-0.3, 2.36, 3.62],
    { ground: 'steel', gloss: 0.5 },
    [-1.35, 0, 0.15]
  );
  kit.shape(new THREE.TorusGeometry(0.102, 0.009, 4, 16), 0x2a2d30, [-0.3, 2.378, 3.54], { gloss: 0.5 }, [0.22, 0, 0]);
  rail(
    kit,
    [
      [-0.3, 2.36, 3.68],
      [-0.3, 2.56, 3.7],
    ],
    0.008
  );
}

function belongings(kit: TubeKit, fine: boolean) {
  const { x } = LONE;
  const z = REAR_ROWS[2] + 0.72;
  kit.block(
    [0.38, 0.27, 0.34],
    0x23344c,
    [x - 0.02, FLOOR + 0.14, z],
    { ground: 'cloth', gloss: 0.1 },
    [0, 0.1, 0],
    0.08
  );
  kit.box([0.39, 0.02, 0.06], 0xe9dcbd, [x - 0.02, FLOOR + 0.27, z], { ground: 'cloth', gloss: 0.1 }, [0, 0.1, 0]);
  const [heel, top]: Spot[] = [
    [x + 0.1, FLOOR + 0.03, z + 0.14],
    [x - 0.17, 1.98, z + 0.17],
  ];
  kit.pipe([heel, top], 0.014, 0xc99a5c, WOOD, 6);
  kit.box([0.2, 0.05, 0.014], 0xc99a5c, [x + 0.19, FLOOR + 0.035, z + 0.13], WOOD, [0, 0.1, 0.12]);
  kit.box([0.12, 0.055, 0.018], INK, [x + 0.23, FLOOR + 0.04, z + 0.13], { gloss: 0.1 }, [0, 0.1, 0.12]);
  kit.pipe(
    [
      [x - 0.14, 1.78, z + 0.166],
      [x - 0.17, 1.98, z + 0.17],
    ],
    0.017,
    0xf4f0e6,
    { ground: 'cloth', gloss: 0.1 },
    6
  );
  if (!fine) return;
  const bag: Spot = [BENCH.front - 0.16, FLOOR + SEAT.high, ON_THE_BENCH.z - 0.42];
  kit.block([0.2, 0.26, 0.24], 0xd9b77c, [bag[0], bag[1] + 0.13, bag[2]], { gloss: 0.08 }, [0, 0.3, 0], 0.012);
  kit.shape(
    new THREE.CylinderGeometry(0.028, 0.034, 0.34, 7),
    0xc98a4a,
    [bag[0] + 0.03, bag[1] + 0.32, bag[2] + 0.02],
    { ground: 'cloth', gloss: 0.1 },
    [0.25, 0, 0.3]
  );
  for (const [dx, dz] of [
    [-0.05, -0.05],
    [-0.02, 0.05],
    [0.05, -0.04],
  ])
    kit.shape(
      new THREE.ConeGeometry(0.05, 0.18, 5),
      0x4f7f3a,
      [bag[0] + dx, bag[1] + 0.31, bag[2] + dz],
      { ground: 'cloth', gloss: 0.1 },
      [dx * 6, 0, -dz * 6]
    );
}

function company(kit: TubeKit, fine: boolean) {
  for (const { x, z, wide, aisle } of SEATS) seat(kit, [x, FLOOR, z], wide, aisle, SEAT_LOOK, fine);
  const grain = fine ? 'near' : 'far';
  for (const { who, x, z } of RIDERS) rider(kit, who, SEAT.high, [x, FLOOR, z + 0.22], 0, LOCALS, grain);
  rider(kit, ON_THE_BENCH.who, SEAT.high, [BENCH.back + 0.12, FLOOR, ON_THE_BENCH.z], Math.PI / 2, LOCALS);
  rider(kit, ON_THE_LAST.who, SEAT.high, [ON_THE_LAST.x, FLOOR, LAST.back + 0.14], 0.12, LOCALS);
  bring(kit, fine, [RACCOON.x - 0.06, FLOOR + SEAT.high, RACCOON.z + 0.24], -0.25, seatedRaccoon);
}

const ACROSS = 0.6;
const LAMPS = every(-3, 3, 0.75);

const lit = (row: { at: readonly [number, number]; gap: number; first: number; span: Span }) => ({
  ...row,
  colour: 0xffdcaa,
  power: 0.74,
  reach: 1.35,
});
const rows = SIDES.map((side) =>
  lit({ at: [side * ACROSS, 2.72], gap: 0.75, first: LAMPS[0], span: [LAMPS[0], LAMPS[LAMPS.length - 1]] })
);
const DIM = 0x6b5b45;
const AXIS: Spot = [0, 100, 1];
const passing = SIDES.map((side) => ({
  at: [side * 2.5, 2.3] as const,
  gap: 17,
  first: 0,
  span: [-40, 40] as const,
  colour: 0xffb868,
  power: 0.5,
  reach: 1.7,
}));

export const saloonLight = (): TubeLight => tubeLight(rows, DIM, AXIS);

function prints(): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  const hang = (name: StreetcarPrint, [x, y, z]: Spot, turn: number, lean = 0) =>
    made.push(streetcarPrints.printSheet(name).translate(0, 0, 0.004).rotateX(lean).rotateY(turn).translate(x, y, z));
  const cove = (name: StreetcarPrint, side: number, z: number) =>
    hang(name, [side * COVE.card.x, COVE.card.y, z], (-side * Math.PI) / 2, COVE.card.lean);
  const places = every(-2.72, -1.0, 0.98);
  let next = 0;
  for (const side of SIDES) {
    for (const z of places) cove(HUNG[next++ % HUNG.length], side, z);
    if (side > 0) for (const z of [0.86, 1.84]) cove(HUNG[next++ % HUNG.length], side, z);
    else cove('map', side, 1.3);
  }
  const [near, far] = [WALL - 0.004, Math.PI / 2];
  for (const side of SIDES) {
    hang('doors', [side * (near - 0.045), 2.4, 2.7], -side * far);
    hang('down', [side * (near - 0.045), 2.4, -0.1], -side * far);
    hang('pull', [side * near, 2.262, side > 0 ? -2.3 : -1.7], -side * far);
  }
  hang('quiet', [0.52, SCREEN_TOP - 0.18, CAB - 0.018], Math.PI);
  hang('stop', [0.12, 2.44, CAB - 0.06], Math.PI);
  hang('fares', [0.02, SCREEN_TOP - 0.22, CAB - 0.018], Math.PI);
  hang('back', [0.72, 0.95, SCREENS[0] + 0.014], 0);
  hang('lost', [0.72, 0.94, SCREENS[1] - 0.014], Math.PI);
  return made;
}

export const streetcarInterior: Interior = {
  key: 'toronto-streetcar',
  reach: 9,
  print: { picture: streetcarPrints.picture, gloss: 0.3 },
  parts: [
    {
      light: () => tubeLight([...rows, ...passing], DIM, AXIS),
      outside: [2, 3],
      build: (kit, fine) => {
        lining(kit, fine);
        floor(kit, fine);
        lamps(kit);
        screens(kit);
        strapsAndCords(kit, fine);
        sideBench(kit);
        lastSeat(kit, fine);
        cab(kit);
        belongings(kit, fine);
        company(kit, fine);
      },
      prints,
    },
  ],
};
