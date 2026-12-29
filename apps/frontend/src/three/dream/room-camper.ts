import * as THREE from 'three';
import type { Interior } from '../interior';
import { SITTING, type Span, vaulted } from '../saloon-kit';
import { seated } from '../still-figure';
import { type Spot, type TubeKit, tubeLight } from '../tube-light';
import { block, type Entrance, type Room } from '../vehicle-kit';
import { every, type ShellFace } from '../vehicle-shell';
import { closeDoll } from './close-doll';
import { inOpening, leadAround } from './room-bodywork';
import { CAMPER, CAMPER_BODY, CAMPER_PANES } from './room-camper-plan';
import {
  boards,
  CLOTH,
  casing,
  chequers,
  DOLLS,
  discoBall,
  doll,
  fairyLights,
  type Look,
  lining,
  PLASTIC,
  type Place,
  puffyHeart,
  rolls,
  SILVER,
  SUGAR,
  slab,
  tiles,
} from './room-kit';
import { dreamPrints } from './room-prints';
import {
  cakeStand,
  couch,
  curtainRail,
  cushion,
  frock,
  handbag,
  hatBox,
  heartWheel,
  heels,
  hung,
  kettle,
  papered,
  posy,
  printedDrape,
  sideCurtains,
  teacup,
  teddy,
} from './room-toys';

const { floor: FLOOR, ceiling: CEILING, door: DOOR, light: LIGHT, step: STEP } = CAMPER;
const WALL = 1.1;
const INSET = 0.1;
const TAIL = -3.42;
const NOSE = 2.76;
const ARCH = 1.76;
const SEAT = 0.44;

const BUNK = { front: -2.66, bed: FLOOR + 0.42, board: 1.94, top: 2.12, ladder: 0.72 };
const FRIDGE = { from: -2.5, to: -1.97, front: -0.55, top: 2.2 };
const COUNTER = { from: -1.96, to: -0.12, front: -0.58, top: 1.36 };
const WARDROBE = { from: -2.5, to: -1.17, front: 0.62, top: 2.6 };
const SOFA = { from: 0, to: 1.62, front: 0.46, back: 0.98 };
const TABLE = { from: 0.62, to: 1.06, edge: -0.47, top: FLOOR + 0.72 };
const BERTH = { under: 2.31, top: 2.45 };
const CAB_SEAT = { x: 0.56, back: 1.86, wide: 0.54 };

const furniture = [
  block(-WALL, 0, FRIDGE.from, FRIDGE.front, FRIDGE.top, FRIDGE.to),
  block(-WALL, 0, COUNTER.from, COUNTER.front, COUNTER.top, COUNTER.to),
  block(WARDROBE.front, 0, WARDROBE.from, WALL, WARDROBE.top, WARDROBE.to),
];
const sofaBack = block(SOFA.back, 0, SOFA.from, WALL, 1.36, SOFA.to);

export const CAMPER_ROOM: Room = {
  bounds: block(-1.25, FLOOR - 0.12, -3.6, 1.25, 3.2, 3.5),
  solids: [
    block(-1.25, 0, -3.6, 1.25, FLOOR, 3.5),
    block(WALL - 0.03, 0, -3.6, 1.3, 3.2, DOOR.rear),
    block(WALL - 0.03, 0, DOOR.front, 1.3, 3.2, 3.5),
    block(WALL - 0.03, DOOR.head, DOOR.rear, 1.3, 3.2, DOOR.front),
    block(-1.3, 0, -3.6, 0.03 - WALL, 3.2, 3.5),
    ...furniture,
    block(-1.25, 0, -3.7, 1.25, 1.7, TAIL + 0.26),
    block(-1.25, BUNK.board, TAIL, 1.25, BUNK.top + 0.2, BUNK.front),
    block(-1.25, BUNK.board - 0.09, BUNK.front - 0.03, 1.25, BUNK.top + 0.2, BUNK.front + 0.03),
    block(BUNK.ladder, 0, BUNK.front - 0.04, WALL, 2.4, WARDROBE.from),
    block(SOFA.front, 0, SOFA.from, WALL, FLOOR + 0.6, SOFA.from + 0.12),
    sofaBack,
    block(0.3, 0, 1.06, WALL, 1.8, SOFA.to),
    block(-WALL, 0, COUNTER.to, TABLE.edge, 1.36, 0.07),
    block(-WALL, 0, TABLE.from, TABLE.edge, TABLE.top, TABLE.to),
    block(-WALL, 0, 1.12, TABLE.edge, 1.8, 1.74),
    block(CAB_SEAT.x - 0.27, 0, CAB_SEAT.back - 0.04, CAB_SEAT.x + 0.27, 1.5, CAB_SEAT.back + 0.12),
    block(-0.84, 0, CAB_SEAT.back - 0.04, -0.27, 1.85, NOSE),
    block(-1.25, 0, NOSE, 1.25, 1.5, 3.6),
    block(-1.25, BERTH.under, ARCH, 1.25, 3.2, 3.6),
    block(-1.25, CEILING, -3.6, 1.25, 3.2, 3.6),
  ],
  seats: [
    block(-1.06, FLOOR, TAIL + 0.26, BUNK.ladder, FLOOR + SITTING, BUNK.front + 0.1),
    block(0.36, FLOOR, SOFA.from + 0.12, SOFA.back, FLOOR + SITTING, 1.06),
    block(-1.06, FLOOR, 0.07, TABLE.edge + 0.05, FLOOR + SITTING, TABLE.from),
    block(CAB_SEAT.x - 0.28, FLOOR, CAB_SEAT.back + 0.12, CAB_SEAT.x + 0.28, FLOOR + SITTING, NOSE),
  ],
  apron: [DOOR.rear + 0.03, DOOR.front - 0.03].map((z) =>
    block(WALL - 0.48, FLOOR, z - 0.03, WALL, DOOR.head, z + 0.03)
  ),
  gates: [block(WALL - 0.03, 0, DOOR.rear - 0.05, 1.3, DOOR.head, DOOR.front + 0.05)],
};

const DOORSTEP = new THREE.Vector3(1.95, 1.7, (DOOR.rear + DOOR.front) / 2);
const HALF_WIDTH = 1.25;

export const CAMPER_ENTRANCE: Entrance = {
  way: leadAround([-4.3, 4.2], 1.9, DOORSTEP),
  inside: () => [new THREE.Vector3(1.35, 1.98, DOORSTEP.z), new THREE.Vector3(0.1, FLOOR + 1.7, DOORSTEP.z + 0.12)],
  solids: [
    block(-HALF_WIDTH, 0, -3.6, HALF_WIDTH, 3.2, DOOR.rear),
    block(-HALF_WIDTH, 0, DOOR.front, HALF_WIDTH, 3.2, 3.5),
    block(-HALF_WIDTH, 0, DOOR.rear, HALF_WIDTH, FLOOR, DOOR.front),
    block(-HALF_WIDTH, 0, DOOR.rear, COUNTER.front, 3.2, DOOR.front),
    block(HALF_WIDTH, 0, DOOR.rear, HALF_WIDTH + 0.6, STEP.top, DOOR.front),
  ],
  roof: block(-HALF_WIDTH, 0, -3.6, HALF_WIDTH, 3.2, 3.5),
};

const on =
  (face: ShellFace, inset = INSET): Place =>
  (along, up) =>
    CAMPER_BODY.at(face, along, up, -inset).toArray();
const tail: Place = (x, y) => [x, y, TAIL];

const SIDES = [
  [1, 'left'],
  [-1, 'right'],
] as const;
const panesOf = (face: ShellFace) => CAMPER_PANES.filter((pane) => pane.face === face);
const isDoor = (z: number, y: number) => z > DOOR.rear && z < DOOR.front && y < DOOR.head;
const DOOR_HOLE = { along: [DOOR.rear, DOOR.front] as const, up: [0, DOOR.head] as const };
const DADO = 1.16;
const COVE = 2.5;
const SHINY: Look = { gloss: 0.75 };

const VAULT = [
  [1.078, COVE],
  [1.05, 2.66],
  [0.96, 2.79],
  [0.8, 2.87],
  [0.5, 2.91],
  [0, CEILING],
] as const;

function walls(kit: TubeKit, fine: boolean) {
  for (const [side, face] of SIDES) {
    const panes = panesOf(face);
    const inDoor = (z: number, y: number) => side > 0 && isDoor(z, y);
    const open = (z: number, y: number) => inDoor(z, y) || panes.some((pane) => inOpening(pane, z, y));
    lining(kit, {
      along: [TAIL, DOOR.rear, DOOR.front, ARCH, 2.2, 2.6, 3, 3.3, 3.42],
      up: [FLOOR, 0.62, DADO],
      at: on(face),
      hole: open,
      colour: SUGAR.blush,
      tone: (_, y) => (y < 0.6 ? 0.62 : 1),
    });
    lining(kit, {
      along: [ARCH, 1.86, 2.2, 2.45, 2.7, 3, 3.3, 3.42],
      up: [DADO, LIGHT[0], 1.575, 1.75, 1.925, 2.1, 2.3, COVE],
      at: on(face),
      hole: open,
      colour: SUGAR.petal,
    });
    for (const { along, up } of panes) {
      const bent = along[1] > 2;
      casing(kit, along, up, on(face), on(face, 0.012), {
        colour: SUGAR.pearl,
        rim: SUGAR.rose,
        pieces: bent ? 3 : 1,
        sides: fine ? 5 : 4,
      });
    }
    const rail = (y: number, from: number, to: number, thick: number, colour: number) =>
      kit.pipe([on(face)(from, y), on(face)(to, y)], thick, colour, PLASTIC, 6);
    const runs: Span[] = side > 0 ? [[-0.1, ARCH]] : [[-0.12, ARCH]];
    for (const [from, to] of runs) rail(DADO, from, to, 0.02, SUGAR.pearl);
    rail(COVE, TAIL, ARCH, 0.018, SUGAR.rose);
    boards(kit, on(face, INSET + 0.006), [0, ARCH], [FLOOR, DADO], SUGAR.petal, 0.11);
  }
  casing(kit, [-0.72, 0.72], LIGHT, tail, on('rear', 0.012), { colour: SUGAR.pearl, rim: SUGAR.rose });
  const front = panesOf('front');
  lining(kit, {
    along: [-1.16, -1, -0.92, -0.7, 0, 0.7, 0.92, 1, 1.16],
    up: [FLOOR, LIGHT[0], 1.575, 1.75, 1.925, 2.1, 2.3, 2.5, 2.67, 2.84, 2.96],
    at: on('front'),
    hole: (x, y) => front.some((pane) => inOpening(pane, x, y)),
    colour: SUGAR.petal,
  });
  for (const [side, face] of SIDES)
    kit.pipe(
      [DADO, 1.4, 1.575, 1.75, 1.925, 2.1, 2.3, COVE].map((y): Spot => {
        const [a, b] = [on('front')(side * 1.16, y), on(face)(3.42, y)];
        return [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2];
      }),
      0.05,
      SUGAR.pearl,
      PLASTIC,
      5,
      1
    );
  for (const { along, up } of front)
    casing(kit, along, up, on('front'), on('front', 0.01), {
      colour: SUGAR.pearl,
      rim: SUGAR.rose,
      pieces: 3,
      sides: fine ? 5 : 4,
    });
  vaulted(
    kit,
    [
      ...VAULT,
      ...VAULT.slice(0, -1)
        .reverse()
        .map(([x, y]) => [-x, y] as const),
    ],
    [TAIL, 3.42],
    {
      colour: SUGAR.pearl,
      gloss: 0.3,
    }
  );
}

function doorway(kit: TubeKit) {
  const { rear, front, head } = DOOR;
  const [inner, outer] = [WALL, 1.192];
  const jamb = (z: number) =>
    ({
      corners: [
        [inner, FLOOR, z],
        [outer, FLOOR, z],
        [outer, head, z],
        [inner, head, z],
      ],
      colour: SUGAR.pearl,
    }) as const;
  tiles(kit, [
    jamb(rear),
    jamb(front),
    {
      corners: [
        [inner, head, rear],
        [outer, head, rear],
        [outer, head, front],
        [inner, head, front],
      ],
      colour: SUGAR.pearl,
    },
  ]);
  for (const z of [rear, front])
    kit.pipe(
      [
        [inner, FLOOR, z],
        [inner, head, z],
      ],
      0.022,
      SUGAR.rose,
      PLASTIC,
      6
    );
  kit.pipe(
    [
      [inner, head, rear - 0.02],
      [inner, head, front + 0.02],
    ],
    0.022,
    SUGAR.rose,
    PLASTIC,
    6
  );
  kit.box([0.16, 0.014, front - rear], SUGAR.silver, [1.13, FLOOR + 0.004, (rear + front) / 2], {
    ground: 'tread',
    gloss: 0.7,
  });
  slab(kit, [0.42, 0.02, 0.66], SUGAR.aqua, [0.78, FLOOR + 0.01, (rear + front) / 2], CLOTH, 0.008);
  kit.shape(puffyHeart(0.24, 0.02, 16, 2, false), SUGAR.pearl, [0.78, FLOOR + 0.02, (rear + front) / 2], CLOTH, [
    -Math.PI / 2,
    0,
    -Math.PI / 2,
  ]);
}

const stands = [
  ...furniture,
  block(SOFA.front, 0, SOFA.from, WALL, 1, SOFA.to),
  block(-WALL, 0, COUNTER.to, TABLE.edge - 0.03, 1, 0.5),
  block(-WALL, 0, 1.18, TABLE.edge - 0.03, 1, 1.74),
  ...[1, -1].map((side) => block(side * CAB_SEAT.x - 0.26, 0, CAB_SEAT.back, side * CAB_SEAT.x + 0.26, 1, 2.4)),
  block(-WALL, 0, NOSE, WALL, 1, 3),
  block(-WALL, 0, TAIL, WALL, 1, BUNK.front),
];

function ground(kit: TubeKit, fine: boolean) {
  kit.box([WALL * 2, 0.02, 0.8], SUGAR.plum, [0, FLOOR - 0.012, 3.08], CLOTH);
  chequers(kit, [-1.08, 1.08], [BUNK.front, NOSE], FLOOR, fine ? 0.18 : 0.36, [0xfff4f8, 0xf79cc6], stands);
  kit.shape(puffyHeart(0.86, 0.05, 26, 2, false), SUGAR.hot, [0.0, FLOOR + 0.004, 0.78], CLOTH, [
    -Math.PI / 2,
    0,
    Math.PI,
  ]);
  kit.shape(puffyHeart(0.62, 0.052, 22, 2, false), SUGAR.blush, [0.0, FLOOR + 0.008, 0.78], CLOTH, [
    -Math.PI / 2,
    0,
    Math.PI,
  ]);
}

function bunks(kit: TubeKit, fine: boolean) {
  const [wide, deep] = [WALL * 2 - 0.02, BUNK.front - TAIL];
  const middle = (BUNK.front + TAIL) / 2;
  kit.box([wide, 0.28, deep - 0.02], SUGAR.petal, [0, FLOOR + 0.14, middle], PLASTIC);
  for (const x of [-0.66, 0, 0.62]) {
    slab(kit, [0.56, 0.2, 0.02], SUGAR.pearl, [x, FLOOR + 0.14, BUNK.front - 0.004], PLASTIC, 0.008);
    kit.shape(puffyHeart(0.06, 0.03, 10, 1, false), SUGAR.gold, [x, FLOOR + 0.16, BUNK.front + 0.006], SHINY);
  }
  slab(kit, [wide, 0.15, deep], SUGAR.pearl, [0, BUNK.bed - 0.075, middle], CLOTH, 0.05);
  for (const [x, colour] of [
    [-0.78, SUGAR.lilac],
    [-0.36, SUGAR.lemon],
    [0.08, SUGAR.rose],
    [0.5, SUGAR.aqua],
  ] as const)
    cushion(kit, [x, BUNK.bed + 0.19, TAIL + 0.14], 0.42, colour, [-0.22, 0, x * 0.12]);
  teddy(kit, [0.86, BUNK.bed, TAIL + 0.3], 0.2, 0xf0b98a, -0.35, SUGAR.hot);

  slab(kit, [wide, 0.05, deep], SUGAR.petal, [0, BUNK.board + 0.025, middle], PLASTIC, 0.012);
  slab(kit, [wide - 0.04, 0.13, deep - 0.03], SUGAR.pearl, [0, BUNK.board + 0.11, middle], CLOTH, 0.04);
  cushion(kit, [-0.8, BUNK.top + 0.08, middle - 0.05], 0.4, SUGAR.pearl, [-Math.PI / 2 + 0.3, 0, 0]);
  const rail = BUNK.top + 0.19;
  kit.pipe(
    [
      [-WALL, rail, BUNK.front],
      [BUNK.ladder - 0.05, rail, BUNK.front],
    ],
    0.018,
    SUGAR.hot,
    PLASTIC,
    8
  );
  for (const x of every(-0.96, 0.66, 0.27))
    kit.pipe(
      [
        [x, BUNK.board + 0.04, BUNK.front],
        [x, rail, BUNK.front],
      ],
      0.011,
      SUGAR.pearl,
      PLASTIC,
      6
    );
  const [low, high] = [BUNK.front + 0.1, BUNK.front + 0.02];
  for (const x of [BUNK.ladder + 0.04, WALL - 0.08])
    kit.pipe(
      [
        [x, FLOOR, low],
        [x, rail + 0.06, high],
      ],
      0.018,
      SUGAR.hot,
      PLASTIC,
      8
    );
  for (const share of every(0.14, 0.86, 0.18)) {
    const [y, z] = [FLOOR + (rail + 0.06 - FLOOR) * share, low + (high - low) * share];
    kit.box([WALL - BUNK.ladder - 0.1, 0.026, 0.06], SUGAR.pearl, [(WALL + BUNK.ladder - 0.04) / 2, y, z], PLASTIC);
  }
  if (fine)
    fairyLights(
      kit,
      [-1.06, -0.36, 0.34, 1.04].map((x): Spot => [x, BUNK.board - 0.015, BUNK.front + 0.012]),
      5,
      0.05
    );
}

function door(kit: TubeKit, [x, y, z]: Spot, [tall, wide]: readonly [number, number], colour: number, side: number) {
  slab(kit, [0.022, tall, wide], colour, [x, y, z], PLASTIC, 0.01);
  kit.box([0.012, tall - 0.1, wide - 0.1], SUGAR.pearl, [x + side * 0.009, y, z], PLASTIC);
  kit.shape(
    puffyHeart(0.055, 0.03, 10, 1, false),
    SUGAR.gold,
    [x + side * 0.018, y + tall * 0.3, z + (wide / 2 - 0.09)],
    SHINY,
    [0, (side * Math.PI) / 2, 0]
  );
}

function kitchen(kit: TubeKit, fine: boolean) {
  const { from, to, front, top } = COUNTER;
  const [long, middle, deep] = [to - from, (from + to) / 2, WALL + front];
  const x = (front - WALL) / 2;
  kit.box([deep, top - FLOOR - 0.1, long], SUGAR.rose, [x, (top + FLOOR) / 2 + 0.03, middle], PLASTIC);
  kit.box([deep - 0.06, 0.08, long], SUGAR.plum, [x - 0.02, FLOOR + 0.04, middle], PLASTIC);
  slab(kit, [deep + 0.03, 0.045, long + 0.01], SUGAR.pearl, [x + 0.012, top, middle], SHINY, 0.016);
  for (const [z, colour] of [
    [-1.71, SUGAR.aqua],
    [-1.23, SUGAR.lemon],
    [-0.75, SUGAR.aqua],
  ] as const)
    door(kit, [front + 0.006, FLOOR + 0.42, z], [0.62, 0.44], colour, 1);

  const oven = -0.33;
  slab(kit, [0.024, 0.66, 0.42], SUGAR.pearl, [front + 0.007, FLOOR + 0.42, oven], SHINY, 0.012);
  slab(kit, [0.012, 0.32, 0.31], 0x3a1530, [front + 0.02, FLOOR + 0.35, oven], SHINY, 0.01);
  kit.glow(
    new THREE.PlaneGeometry(0.24, 0.24),
    0xffb070,
    0.72,
    [front + 0.0275, FLOOR + 0.35, oven],
    [0, Math.PI / 2, 0]
  );
  kit.pipe(
    [
      [front + 0.045, FLOOR + 0.55, oven - 0.16],
      [front + 0.045, FLOOR + 0.55, oven + 0.16],
    ],
    0.01,
    SUGAR.silver,
    SILVER,
    6
  );
  for (const [i, z] of every(oven - 0.15, oven + 0.15, 0.1).entries())
    kit.shape(
      new THREE.CylinderGeometry(0.019, 0.023, 0.026, 7),
      [SUGAR.hot, SUGAR.aqua, SUGAR.lemon, SUGAR.lilac][i],
      [front + 0.03, FLOOR + 0.67, z],
      SHINY,
      [0, 0, Math.PI / 2]
    );
  if (fine)
    for (const z of [oven - 0.07, oven + 0.07])
      kit.shape(new THREE.CylinderGeometry(0.03, 0.024, 0.04, 7), SUGAR.hot, [front + 0.03, FLOOR + 0.26, z], PLASTIC);

  const surface = top + 0.024;
  const sink = -1.36;
  const flat: Spot = [-Math.PI / 2, 0, 0];
  kit.shape(new THREE.CircleGeometry(0.15, 18), 0x9aa3b4, [x, surface + 0.001, sink], SILVER, flat, [1, 1.28, 1]);
  kit.shape(
    new THREE.CircleGeometry(0.11, 14),
    0x69718a,
    [x - 0.012, surface + 0.002, sink],
    SILVER,
    flat,
    [1, 1.3, 1]
  );
  kit.shape(new THREE.CircleGeometry(0.02, 6), 0x2b2f3d, [x - 0.012, surface + 0.003, sink], SILVER, flat);
  kit.shape(new THREE.TorusGeometry(0.152, 0.012, 4, 18), SUGAR.silver, [x, surface, sink], SILVER, flat, [1, 1.28, 1]);
  kit.pipe(
    [
      [x - 0.2, surface, sink],
      [x - 0.2, surface + 0.2, sink],
      [x - 0.14, surface + 0.27, sink],
      [x - 0.07, surface + 0.24, sink],
      [x - 0.06, surface + 0.17, sink],
    ],
    0.012,
    SUGAR.gold,
    SILVER,
    5,
    2
  );
  for (const [z, colour] of [
    [sink - 0.09, SUGAR.hot],
    [sink + 0.09, SUGAR.aqua],
  ] as const)
    kit.shape(puffyHeart(0.05, 0.02, 8, 1), colour, [x - 0.2, surface + 0.06, z], SHINY, [0, Math.PI / 2, 0]);
  for (const z of [oven - 0.12, oven + 0.12]) {
    kit.shape(new THREE.CylinderGeometry(0.085, 0.09, 0.012, 14), 0x4a2540, [x, surface + 0.006, z], SHINY);
    kit.shape(new THREE.TorusGeometry(0.058, 0.006, 3, 14), SUGAR.hot, [x, surface + 0.014, z], SHINY, flat);
  }
  kettle(kit, [x, surface + 0.016, oven + 0.12], SUGAR.aqua, -0.6);
  cakeStand(kit, [x + 0.02, surface, -0.84], fine);
  posy(kit, [x - 0.12, surface, -1.8], SUGAR.lilac, fine);

  const [under, over, face] = [2.33, 2.74, -0.76];
  const [shelfLong, shelfMiddle] = [long - 0.14, middle];
  slab(
    kit,
    [WALL + face, over - under, shelfLong],
    SUGAR.rose,
    [(face - WALL) / 2, (under + over) / 2, shelfMiddle],
    PLASTIC,

    0.03
  );
  for (const [i, z] of every(-1.67, -0.41, 0.42).entries())
    door(
      kit,
      [face + 0.004, (under + over) / 2, z],
      [0.33, 0.38],
      [SUGAR.lemon, SUGAR.aqua, SUGAR.lilac, SUGAR.lemon][i],
      1
    );
  kit.glow(new THREE.BoxGeometry(0.03, 0.012, long - 0.5), 0xfff2dc, 1.15, [-0.98, under - 0.012, middle]);
  for (const [i, z] of every(-0.92, -0.22, 0.14).entries()) {
    if (!fine && i % 2) continue;
    const colour = [SUGAR.hot, SUGAR.aqua, SUGAR.lemon, SUGAR.lilac, SUGAR.pearl, SUGAR.rose][i];
    kit.pipe(
      [
        [-0.83, under, z],
        [-0.83, under - 0.035, z],
      ],
      0.004,
      SUGAR.gold,
      SILVER,
      4
    );
    kit.shape(new THREE.TorusGeometry(0.02, 0.006, 3, 6), colour, [-0.83, under - 0.05, z], SHINY, [0, Math.PI / 2, 0]);
    kit.shape(
      new THREE.CylinderGeometry(0.033, 0.03, 0.07, 7),
      colour,
      [-0.83, under - 0.1, z + 0.005],
      SHINY,
      [0.25, 0, 0]
    );
  }
}

function fridge(kit: TubeKit) {
  const { from, to, front, top } = FRIDGE;
  const [x, z] = [(front - WALL) / 2, (from + to) / 2];
  const [deep, wide] = [WALL + front, to - from];
  slab(kit, [deep, top - FLOOR - 0.04, wide], SUGAR.aqua, [x, (top + FLOOR) / 2 + 0.02, z], SHINY, 0.07);
  const seam = FLOOR + 1.16;
  kit.box([deep + 0.004, 0.012, wide - 0.06], 0x3f9d92, [x, seam, z], PLASTIC);
  for (const [y, tall] of [
    [seam - 0.3, 0.4],
    [seam + 0.24, 0.24],
  ] as const)
    kit.pipe(
      [
        [front + 0.004, y - tall / 2, from + 0.1],
        [front + 0.05, y - tall / 2 + 0.05, from + 0.1],
        [front + 0.05, y + tall / 2 - 0.05, from + 0.1],
        [front + 0.004, y + tall / 2, from + 0.1],
      ],
      0.012,
      SUGAR.silver,
      SILVER,
      5,
      2
    );
  for (const [y, along, colour] of [
    [seam + 0.36, -2.1, SUGAR.hot],
    [seam + 0.12, -2.06, SUGAR.lemon],
    [seam - 0.12, -2.26, SUGAR.hot],
    [seam - 0.52, -2.1, SUGAR.lilac],
  ] as const)
    kit.shape(puffyHeart(0.05, 0.02, 10, 1, false), colour, [front + 0.006, y, along], SHINY, [0, Math.PI / 2, 0]);
  hatBox(kit, [x + 0.02, top, z], 0.17, 0.17, SUGAR.lemon, SUGAR.hot);
}

function wardrobe(kit: TubeKit, fine: boolean) {
  const { from, to, front, top } = WARDROBE;
  const [x, deep] = [(front + WALL) / 2, WALL - front];
  const split = -1.88;
  const shelf = 2.24;
  const panel = (z: number) => kit.box([deep, top - FLOOR, 0.03], SUGAR.pearl, [x, (top + FLOOR) / 2, z], PLASTIC);
  for (const z of [from + 0.015, split, to - 0.015]) panel(z);
  slab(
    kit,
    [deep + 0.03, 0.05, to - from + 0.03],
    SUGAR.rose,
    [x - 0.01, top, (from + to) / 2],
    PLASTIC,

    0.02
  );
  kit.box([0.012, top - FLOOR, to - split], SUGAR.petal, [WALL - 0.012, (top + FLOOR) / 2, (split + to) / 2], CLOTH);
  kit.box([deep - 0.02, 0.025, to - split - 0.04], SUGAR.pearl, [x, shelf, (split + to) / 2], PLASTIC);
  const base = FLOOR + 0.52;
  kit.box([deep, base - FLOOR, to - split - 0.03], SUGAR.petal, [x, (base + FLOOR) / 2, (split + to) / 2], PLASTIC);
  for (const y of [FLOOR + 0.15, FLOOR + 0.38]) {
    slab(
      kit,
      [0.022, 0.2, to - split - 0.08],
      SUGAR.rose,
      [front - 0.004, y, (split + to) / 2],
      PLASTIC,

      0.01
    );
    for (const z of [split + 0.2, to - 0.2])
      kit.shape(puffyHeart(0.05, 0.03, 10, 1, false), SUGAR.gold, [front - 0.018, y, z], SHINY, [0, -Math.PI / 2, 0]);
  }
  const rail = shelf - 0.07;
  kit.pipe(
    [
      [x, rail, split],
      [x, rail, to],
    ],
    0.011,
    SUGAR.gold,
    SILVER,
    6
  );
  const frocks: [number, number, number][] = [
    [SUGAR.hot, SUGAR.pearl, 1.18],
    [SUGAR.lemon, SUGAR.aqua, 0.95],
    [SUGAR.pearl, SUGAR.hot, 1.22],
    [SUGAR.lilac, SUGAR.lemon, 1],
    [SUGAR.aqua, SUGAR.pearl, 1.1],
  ];
  for (const [i, [colour, sash, long]] of frocks.entries())
    if (fine || i % 2 === 0) frock(kit, [x - 0.01, rail, split + 0.1 + i * 0.125], colour, sash, long);
  for (const [i, colour] of [SUGAR.hot, SUGAR.lemon, SUGAR.lilac].entries())
    if (fine || i === 0) heels(kit, [front + 0.12, base, split + 0.14 + i * 0.21], colour, -Math.PI / 2 + 0.2);
  hatBox(kit, [x, shelf + 0.012, split + 0.2], 0.15, 0.15, SUGAR.aqua, SUGAR.hot);
  handbag(kit, [x - 0.06, shelf + 0.012, to - 0.18], SUGAR.hot, -Math.PI / 2, 1);

  const [glass, wide] = [(from + split) / 2, split - from - 0.02];
  slab(
    kit,
    [0.03, top - FLOOR - 0.06, wide],
    SUGAR.rose,
    [front - 0.004, (top + FLOOR) / 2, glass],
    PLASTIC,

    0.014
  );
  kit.shape(new THREE.OctahedronGeometry(0.02), SUGAR.gold, [front - 0.036, 1.5, split - 0.05], SHINY);
  for (const y of every(1.0, 2.44, 0.24))
    for (const side of [-1, 1])
      kit.glow(new THREE.IcosahedronGeometry(0.02), 0xfff0cf, 1.5, [front - 0.026, y, glass + side * 0.245]);
}

function sofa(kit: TubeKit, fine: boolean) {
  const { back } = SOFA;
  couch(kit, { ...SOFA, wall: WALL, floor: FLOOR, seat: SEAT }, fine);
  kit.shape(puffyHeart(0.36, 0.16, fine ? 18 : 12, 2), SUGAR.hot, [back - 0.15, FLOOR + SEAT + 0.19, 0.3], CLOTH, [
    0.1,
    -Math.PI / 2 + 0.2,
    0.18,
  ]);
  cushion(kit, [back - 0.16, FLOOR + SEAT + 0.18, 0.72], 0.36, SUGAR.lemon, [0, -Math.PI / 2 - 0.1, 0.3]);
}

function dinette(kit: TubeKit, fine: boolean) {
  const [x, wide] = [-0.78, 0.6];
  for (const [z, way, colour] of [
    [0.28, 1, SUGAR.aqua],
    [1.39, -1, SUGAR.aqua],
  ] as const) {
    slab(kit, [wide, 0.32, 0.42], SUGAR.pearl, [x, FLOOR + 0.16, z], PLASTIC, 0.02);
    slab(kit, [wide + 0.02, 0.13, 0.46], colour, [x, FLOOR + SEAT - 0.065, z], SHINY, 0.05);
    const back = z - way * 0.24;
    slab(kit, [wide, 0.56, 0.09], SUGAR.pearl, [x, FLOOR + SEAT + 0.24, back - way * 0.02], PLASTIC, 0.04, [
      -way * 0.08,
      0,
      0,
    ]);
    kit.shape(
      rolls(wide - 0.05, 0.48, 0.05, 6, fine ? 4 : 2),
      colour,
      [x, FLOOR + SEAT + 0.25, back + way * 0.026],
      SHINY,
      [-way * 0.08, way > 0 ? 0 : Math.PI, 0]
    );
  }
  const { from, to, edge, top } = TABLE;
  const [z, long] = [(from + to) / 2, edge + WALL - 0.02];
  slab(kit, [long, 0.03, to - from + 0.04], SUGAR.pearl, [(edge - WALL) / 2, top, z], SHINY, 0.014);
  slab(
    kit,
    [long + 0.012, 0.018, to - from + 0.052],
    SUGAR.silver,
    [(edge - WALL) / 2, top - 0.004, z],
    SILVER,

    0.008
  );
  kit.pipe(
    [
      [-0.72, FLOOR, z],
      [-0.72, top, z],
    ],
    0.03,
    SUGAR.silver,
    SILVER,
    10
  );
  kit.shape(new THREE.CylinderGeometry(0.1, 0.17, 0.035, 14), SUGAR.silver, [-0.72, FLOOR + 0.018, z], SILVER);
  const plate = top + 0.016;
  teacup(kit, [-0.62, plate, z - 0.12], SUGAR.rose, 0.4);
  teacup(kit, [-0.7, plate, z + 0.13], SUGAR.lemon, 2.4);
  posy(kit, [-0.98, plate, z], SUGAR.hot, fine, 0.85);
}

function armchair(kit: TubeKit, x: number, fine: boolean) {
  const { back, wide } = CAB_SEAT;
  const z = back + 0.12;
  slab(kit, [wide - 0.1, 0.24, 0.36], SUGAR.plum, [x, FLOOR + 0.12, z + 0.2], PLASTIC, 0.03);
  slab(kit, [wide, 0.17, 0.5], SUGAR.pearl, [x, FLOOR + SEAT - 0.09, z + 0.2], SHINY, 0.06);
  slab(kit, [wide - 0.16, 0.05, 0.38], SUGAR.rose, [x, FLOOR + SEAT, z + 0.21], CLOTH, 0.022);
  slab(kit, [wide, 0.62, 0.13], SUGAR.pearl, [x, FLOOR + SEAT + 0.26, back + 0.03], SHINY, 0.055, [-0.1, 0, 0]);
  kit.shape(
    rolls(wide - 0.14, 0.5, 0.045, 5, fine ? 4 : 2),
    SUGAR.rose,
    [x, FLOOR + SEAT + 0.28, back + 0.092],
    CLOTH,
    [-0.1, 0, 0]
  );
  kit.shape(
    puffyHeart(0.3, 0.13, fine ? 16 : 12, 2),
    SUGAR.hot,
    [x, FLOOR + SEAT + 0.72, back - 0.02],
    CLOTH,
    [-0.1, 0, 0]
  );
  kit.shape(puffyHeart(0.22, 0.03, 14, 1, false), SUGAR.rose, [x, FLOOR + SEAT + 0.3, back - 0.045], PLASTIC, [
    0.1,
    Math.PI,
    0,
  ]);
}

function cab(kit: TubeKit, fine: boolean) {
  for (const side of [1, -1]) {
    armchair(kit, side * CAB_SEAT.x, fine);
    slab(
      kit,
      [WALL - 0.8, 0.5, NOSE - ARCH + 0.02],
      SUGAR.rose,
      [side * 0.96, FLOOR + 0.25, (NOSE + ARCH) / 2],
      PLASTIC,

      0.05
    );
  }
  const [face, lip] = [NOSE + 0.06, 1.37];
  slab(kit, [WALL * 2 - 0.02, 0.3, 0.62], SUGAR.hot, [0, lip - 0.15, face + 0.32], PLASTIC, 0.07);
  slab(kit, [WALL * 2 - 0.06, 0.5, 0.4], SUGAR.rose, [0, FLOOR + 0.3, face + 0.3], PLASTIC, 0.05);
  slab(kit, [0.34, 0.6, 0.3], SUGAR.rose, [0.03, FLOOR + 0.42, face + 0.12], PLASTIC, 0.05);
  slab(kit, [0.76, 0.2, 0.08], SUGAR.pearl, [-0.56, lip - 0.12, face - 0.005], SHINY, 0.035, [-0.22, 0, 0]);
  slab(kit, [0.46, 0.2, 0.05], SUGAR.pearl, [0.6, lip - 0.15, face + 0.002], SHINY, 0.022);
  kit.shape(puffyHeart(0.055, 0.03, 10, 1, false), SUGAR.gold, [0.6, lip - 0.1, face - 0.024], SHINY, [0, Math.PI, 0]);
  for (const x of [-1.0, -0.12, 0.3, 0.94]) {
    kit.shape(new THREE.TorusGeometry(0.045, 0.01, 4, 12), SUGAR.gold, [x, lip - 0.09, face], SILVER);
    kit.shape(new THREE.CircleGeometry(0.044, 10), SUGAR.plum, [x, lip - 0.09, face + 0.002], PLASTIC, [0, Math.PI, 0]);
  }
  const wheel: Spot = [-CAB_SEAT.x, FLOOR + 0.84, NOSE - 0.13];
  heartWheel(kit, wheel, 0.19, 0.75, SUGAR.pearl, fine);
  kit.pipe([wheel, [-CAB_SEAT.x, FLOOR + 0.52, face + 0.18]], 0.028, SUGAR.pearl, SHINY, 6);
  kit.pipe(
    [
      [-0.03, FLOOR + 0.62, face - 0.02],
      [-0.03, FLOOR + 0.72, face - 0.14],
    ],
    0.01,
    SUGAR.silver,
    SILVER,
    6
  );
  kit.shape(puffyHeart(0.08, 0.05, 12, 1), SUGAR.hot, [-0.03, FLOOR + 0.75, face - 0.16], SHINY, [0.4, 0, 0]);
  posy(kit, [0.24, lip, face + 0.34], SUGAR.aqua, fine, 0.9);

  const glass = on('front', 0.09);
  const [mx, my, mz] = glass(0, 2.06);
  kit.shape(puffyHeart(0.17, 0.035, 18, 1), SUGAR.hot, [mx, my, mz - 0.07], PLASTIC, [0.2, 0, 0]);
  kit.shape(puffyHeart(0.125, 0.02, 18, 1, false), 0xdfeaf2, [mx, my + 0.002, mz - 0.088], SILVER, [0.2, Math.PI, 0]);
  for (const [dx, drop, colour] of [
    [-0.02, 0.2, SUGAR.hot],
    [0.035, 0.26, SUGAR.pearl],
  ] as const) {
    kit.pipe(
      [
        [mx, my - 0.05, mz - 0.075],
        [mx + dx, my - drop + 0.03, mz - 0.075],
      ],
      0.003,
      SUGAR.pearl,
      CLOTH,
      4
    );
    kit.shape(puffyHeart(0.075, 0.05, 12, 1), colour, [mx + dx, my - drop, mz - 0.075], CLOTH, [0, 0.4, 0]);
  }
  for (const x of [-0.52, 0.52]) {
    const [, y, z] = glass(x, 2.16);
    slab(kit, [0.42, 0.018, 0.16], SUGAR.rose, [x, y - 0.03, z - 0.08], CLOTH, 0.008, [0.35, 0, 0]);
  }
}

const PLEA = { x: -0.54, y: 2.2, z: 1.95 };

function berth(kit: TubeKit) {
  const [under, top] = [BERTH.under, BERTH.top];
  const depth = 3.1 - ARCH;
  kit.box([WALL * 2 - 0.02, 0.03, depth - 0.06], SUGAR.pearl, [0, under + 0.015, (ARCH + 3.1) / 2 + 0.03], PLASTIC);
  slab(
    kit,
    [WALL * 2 - 0.08, 0.1, depth],
    SUGAR.pearl,
    [0, top - 0.05, (ARCH + 3.1) / 2 + 0.05],
    CLOTH,

    0.04
  );
  for (const x of [-0.5, 0.5]) {
    kit.shape(puffyHeart(0.2, 0.03, 16, 1, false), SUGAR.gold, [x, under - 0.001, 2.3], SHINY, [Math.PI / 2, 0, 0]);
    kit.glow(new THREE.CircleGeometry(0.05, 10), 0xfff3dc, 1.3, [x, under - 0.018, 2.3], [Math.PI / 2, 0, 0]);
  }
  for (const [x, colour] of [
    [-0.62, SUGAR.rose],
    [0.62, SUGAR.aqua],
  ] as const)
    cushion(kit, [x, top + 0.12, 2.6], 0.42, colour, [-1.0, 0, 0]);
  teddy(kit, [0.05, top - 0.01, 2.25], 0.17, SUGAR.pearl, Math.PI - 0.2, SUGAR.hot);

  kit.box([0.72, 0.096, 0.014], SUGAR.hot, [PLEA.x, PLEA.y, PLEA.z + 0.009], PLASTIC);
  for (const dx of [-0.3, 0.3])
    kit.pipe(
      [
        [PLEA.x + dx, PLEA.y + 0.04, PLEA.z + 0.009],
        [PLEA.x + dx, under + 0.004, PLEA.z + 0.009],
      ],
      0.005,
      SUGAR.gold,
      SILVER,
      4
    );

  const [post, high, rise] = [0.94, BERTH.under + 0.02, 0.32];
  const arch = new THREE.Shape()
    .moveTo(-WALL, FLOOR)
    .lineTo(-post, FLOOR)
    .lineTo(-post, high - rise)
    .bezierCurveTo(-post, high - 0.08, -0.8, high, -0.62, high)
    .lineTo(0.62, high)
    .bezierCurveTo(0.8, high, post, high - 0.08, post, high - rise)
    .lineTo(post, FLOOR)
    .lineTo(WALL, FLOOR)
    .lineTo(WALL, COVE)
    .lineTo(-WALL, COVE)
    .lineTo(-WALL, FLOOR);
  for (const z of [ARCH, ARCH + 0.05]) kit.shape(new THREE.ShapeGeometry(arch, 6), SUGAR.hot, [0, 0, z], PLASTIC);
  const edge = arch
    .getPoints(6)
    .filter(([x, y]) => Math.abs(x) <= post + 0.001 && y <= high + 0.001)
    .map(({ x, y }): Spot => [x, y, ARCH + 0.025]);
  for (let i = 0; i + 1 < edge.length; i++) kit.pipe([edge[i], edge[i + 1]], 0.032, SUGAR.pearl, PLASTIC, 6);
  kit.pipe(
    [
      [-WALL + 0.02, COVE, ARCH + 0.025],
      [WALL - 0.02, COVE, ARCH + 0.025],
    ],
    0.03,
    SUGAR.pearl,
    PLASTIC,
    8
  );
}

function sparkle(kit: TubeKit, fine: boolean) {
  const ball: Spot = [0, CEILING - 0.27, 0.72];
  discoBall(kit, ball, 0.13, CEILING, fine);
  const inks = [0xffd0e6, 0xfff3c4, 0xcdf5ee, 0xe2d4ff];
  if (fine)
    for (let i = 0; i < 26; i++) {
      const turn = i * 2.39996;
      const out = 0.22 + 0.024 * i;
      const [x, z] = [Math.cos(turn) * out, ball[2] + Math.sin(turn) * out * 1.6];
      if (Math.abs(x) > 0.92 || z > ARCH - 0.05) continue;
      const y = THREE.MathUtils.lerp(CEILING, 2.87, (x / 0.8) ** 2) - 0.004;
      const size = 0.018 + out * 0.02;
      kit.glow(
        new THREE.CircleGeometry(size, 8).scale(1, 1.4, 1),
        inks[i % 4],
        1.06,
        [x, y, z],
        [Math.PI / 2, 0, -turn]
      );
    }
  const hatch: Spot = [0, CEILING - 0.012, -1.4];
  kit.glow(new THREE.PlaneGeometry(0.56, 0.56), 0xe9f7ff, 1.25, hatch, [Math.PI / 2, 0, 0]);
  for (const [dx, dz, wide, long] of [
    [-0.3, 0, 0.05, 0.65],
    [0.3, 0, 0.05, 0.65],
    [0, -0.3, 0.65, 0.05],
    [0, 0.3, 0.65, 0.05],
    [0, 0, 0.02, 0.6],
    [0, 0, 0.6, 0.02],
  ])
    kit.box([wide, 0.04, long], SUGAR.rose, [hatch[0] + dx, hatch[1] - 0.008, hatch[2] + dz], PLASTIC);
  for (const side of [1, -1]) {
    const from = TAIL + 0.05;
    fairyLights(
      kit,
      every(from, 1.67, (1.67 - from) / 7).map((z): Spot => [side * 1.035, 2.62, z]),
      fine ? 4 : 2,
      0.06
    );
  }
}

function people(kit: TubeKit, fine: boolean) {
  doll(
    kit,
    DOLLS.driver,
    seated(SEAT, {
      hands: [
        [0.16, 0.92, 0.5],
        [-0.17, 0.88, 0.52],
      ],
    }),
    [-CAB_SEAT.x, FLOOR, 2.1]
  );
  doll(
    kit,
    DOLLS.ruby,
    seated(SEAT, {
      nod: 0.05,
      glance: 0.35,
      hands: [
        [0.12, 0.8, 0.34],
        [-0.14, 0.8, 0.36],
      ],
      feet: [
        [0.1, 0.08, 0.36],
        [-0.1, 0.08, 0.32],
      ],
    }),
    [-0.8, FLOOR, 1.4],
    Math.PI,
    fine ? 'near' : 'far'
  );
  const visit = seated(SEAT, { nod: 0.08, glance: 0.5, turn: 0.2 });
  (fine ? closeDoll : doll)(kit, DOLLS.coral, visit, [0.84, FLOOR, 1.32], -Math.PI / 2);
}

function printsOf(fine: boolean) {
  const paper = (face: 'left' | 'right', along: Span) =>
    papered('wallpaper', [0.48, 0.4], on(face), { along, up: [DADO, COVE] }, [
      ...panesOf(face),
      ...(face === 'left' ? [DOOR_HOLE] : []),
    ]);
  const made = [
    paper('left', [TAIL, ARCH]),
    paper('right', [TAIL, ARCH]),
    papered('wallpaper', [0.48, 0.4], tail, { along: [-WALL, WALL], up: [FLOOR, CEILING] }, [
      { along: [-0.72, 0.72], up: LIGHT },
    ]),
  ];
  for (const [side, face] of SIDES)
    for (const { along, up } of panesOf(face))
      if (along[0] < 1.8) made.push(...sideCurtains('gingham', { side, x: WALL - 0.045, along, up }, fine));
  for (const [from, to] of [
    [-0.8, 0.02],
    [0.8, -0.02],
  ])
    made.push(
      printedDrape('gingham', { from, to, hem: LIGHT[0] - 0.06, top: LIGHT[1] + 0.05 }, 0, [0, 0, TAIL + 0.045], fine)
    );
  const [bed, front] = [BUNK.bed + 0.008, BUNK.front + 0.012];
  const spread = (name: 'quilt', x: number, y: number, over: number, wide: number, drop: number) => {
    const top = new THREE.PlaneGeometry(wide, over).rotateX(-Math.PI / 2).translate(x, y, front - over / 2);
    made.push(dreamPrints.printed(top, name, [0, drop / (over + drop), 1, 1]));
    const flap = new THREE.PlaneGeometry(wide, drop).translate(x, y - drop / 2, front);
    made.push(dreamPrints.printed(flap, name, [0, 0, 1, drop / (over + drop)]));
  };
  spread('quilt', -0.45, bed, 0.5, 1.02, 0.2);
  spread('quilt', 0.57, bed, 0.5, 1.02, 0.2);
  spread('quilt', 0.18, BUNK.top + 0.012, 0.62, 1.1, 0.14);
  made.push(
    hung('home', [0.2, 2.52, TAIL + 0.012]),
    hung('heels', [WALL - 0.016, 2.43, (DOOR.rear + DOOR.front) / 2], -Math.PI / 2),
    hung('wanted', [0.012 - WALL, 1.87, -0.125], Math.PI / 2, 0, 0.85),
    hung('tiara', [0, BERTH.under + 0.045, ARCH - 0.012], Math.PI),
    hung('todo', [FRIDGE.front + 0.004, 1.42, -2.12], Math.PI / 2),
    hung('postcard', [FRIDGE.front + 0.004, 1.86, -2.2], Math.PI / 2),
    hung('spare', [WARDROBE.front - 0.012, FLOOR + 0.485, (WARDROBE.to - 1.88) / 2], -Math.PI / 2),
    hung('dials', [-0.56, 1.165, NOSE + 0.008], Math.PI, -0.22),
    hung('radio', [0.09, 1.21, NOSE + 0.052], Math.PI)
  );
  const mirror = dreamPrints
    .printSheet('mirror')
    .rotateZ(-Math.PI / 2)
    .rotateY(-Math.PI / 2);
  made.push(mirror.translate(WARDROBE.front - 0.0205, 1.6, (WARDROBE.from - 1.88) / 2));
  made.push(hung('driver', [PLEA.x, PLEA.y, PLEA.z], Math.PI, 0, 0.95));
  return made;
}

const light = () =>
  tubeLight(
    [
      { at: [1.9, 1.9], gap: 0, first: 0, span: [-3.4, 3], colour: 0xfff1e6, power: 0.5, reach: 1.7 },
      { at: [-1.9, 2.1], gap: 0, first: 0, span: [-3.4, 3], colour: 0xe6f0ff, power: 0.36, reach: 1.7 },
      { at: [0, 2.62], gap: 1.05, first: -2.45, span: [-2.45, 1.75], colour: 0xffd9e8, power: 0.36, reach: 1.15 },
    ],
    0x5d4a58,
    [0, 100, 1]
  );

export const camperInterior: Interior = {
  key: 'dream-camper',
  reach: 10,
  print: { picture: dreamPrints.picture, gloss: 0.3 },
  parts: [
    {
      light,
      daylight: 0x9d8f97,
      build: (kit, fine) => {
        walls(kit, fine);
        doorway(kit);
        ground(kit, fine);
        bunks(kit, fine);
        fridge(kit);
        kitchen(kit, fine);
        wardrobe(kit, fine);
        sofa(kit, fine);
        dinette(kit, fine);
        cab(kit, fine);
        berth(kit);
        sparkle(kit, fine);
        people(kit, fine);
        for (const [side, face] of SIDES)
          for (const { along, up } of panesOf(face))
            if (along[0] < 1.8) curtainRail(kit, { side, x: WALL - 0.045, along, up }, SUGAR.rose, fine);
      },
      prints: () => printsOf(true),
    },
  ],
};
