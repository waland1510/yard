import * as THREE from 'three';
import type { Interior } from '../interior';
import { BERTH } from '../river-pier';
import { SITTING, vaulted } from '../saloon-kit';
import { seated } from '../still-figure';
import { type Spot, type TubeKit, tubeLight } from '../tube-light';
import { block, type Entrance, type Room } from '../vehicle-kit';
import { every, type ShellFace } from '../vehicle-shell';
import { inOpening } from './room-bodywork';
import {
  boards,
  casing,
  chequers,
  DOLLS,
  doll,
  fairyLights,
  lining,
  PLASTIC,
  type Place,
  puffyHeart,
  rolls,
  SILVER,
  SUGAR,
  slab,
} from './room-kit';
import { dreamPrints } from './room-prints';
import { bottle, cocktail, couch, cushion, hatBox, hung, posy, stool, teddy } from './room-toys';
import { DECK_SOLIDS } from './room-yacht-deck';
import { stepsBetween, YACHT, YACHT_CABIN, YACHT_PANES } from './room-yacht-plan';

const { deck: DECK, floor: FLOOR, ceiling: CEILING, sundeck: SUN, aft: AFT, fore: FORE } = YACHT;
const { stairs: STAIRS, hatch: HATCH, gate: GATE, rail: RAIL } = YACHT;
const SHINY = { gloss: 0.75 };
const [SIDE, WALL] = [1.45, 1.06];
const LOW = -0.3;
const SEAT = 0.44;
const BAR = { from: -0.95, to: 0.5, back: -0.66, front: -0.36, top: FLOOR + 1.02 };
const SOFA = { from: -0.95, to: 1.24, front: 0.56, back: 0.96 };
const JUKEBOX = { x: -0.7, z: 1.12, wide: 0.6, deep: 0.36, tall: 1.34 };

const [HATCH_LEFT, HATCH_RIGHT] = HATCH.x;
const landing = HATCH.from + HATCH.steps * HATCH.tread;

export const YACHT_ROOM: Room = {
  bounds: block(-1.42, LOW, -3.92, 1.42, 4.6, 1.7),
  solids: [
    block(-SIDE, LOW, -4, SIDE, DECK, HATCH.from),
    block(-SIDE, LOW, HATCH.from, HATCH_LEFT, DECK, AFT),
    block(HATCH_RIGHT, LOW, HATCH.from, SIDE, DECK + 0.65, AFT),
    ...stepsBetween(DECK, FLOOR, HATCH.steps).map((top, i) => {
      const z = HATCH.from + i * HATCH.tread;
      return block(HATCH_LEFT, LOW, z, HATCH_RIGHT, top, z + HATCH.tread);
    }),
    block(-WALL - 0.1, LOW, landing, WALL + 0.1, FLOOR, 1.7),
    ...stepsBetween(DECK, SUN, STAIRS.steps).map((top, i) => {
      const z = STAIRS.from + i * STAIRS.tread;
      return block(-SIDE, LOW, z, HATCH_LEFT - 0.05, top, z + STAIRS.tread);
    }),
    block(HATCH_LEFT - 0.05, DECK, HATCH.from, HATCH_LEFT, SUN + RAIL, AFT),
    block(-SIDE, DECK, STAIRS.from, STAIRS.x[0] + 0.02, SUN + RAIL, AFT),

    block(-1.6, LOW, AFT, -WALL, CEILING, 1.8),
    block(WALL, LOW, AFT, 1.6, CEILING, 1.8),
    block(-1.6, LOW, FORE, 1.6, CEILING, 1.8),
    block(-WALL, LOW, BAR.from, BAR.front, FLOOR + 1.3, BAR.to),
    block(-WALL, LOW, JUKEBOX.z - 0.2, JUKEBOX.x + 0.32, FLOOR + JUKEBOX.tall, FORE),
    block(SOFA.back, LOW, SOFA.from, WALL, FLOOR + 1, SOFA.to),
    block(SOFA.front, LOW, SOFA.from, WALL, FLOOR + 0.6, SOFA.from + 0.13),
    block(0.46, LOW, 0.7, WALL, FLOOR + 1.35, SOFA.to),

    block(-1.25, CEILING, AFT, 1.25, SUN, 1.8),
    block(HATCH_LEFT, CEILING - 0.14, AFT - 0.03, HATCH_RIGHT, CEILING, AFT + 0.12),
    block(1.08, SUN, AFT - 0.1, 1.5, SUN + RAIL, 1.8),
    block(-1.5, SUN, AFT, -1.08, SUN + RAIL, 1.8),
    block(-1.5, SUN, 1.02, 1.5, SUN + RAIL, 1.8),
    block(HATCH_LEFT - 0.05, SUN, AFT - 0.1, 1.5, SUN + RAIL, AFT + 0.08),

    block(-SIDE - 0.1, DECK, -4.1, -1.18, DECK + RAIL, STAIRS.from),
    block(-SIDE, DECK, -4.1, SIDE, DECK + RAIL, -3.8),
    block(1.2, DECK, -4.1, 1.6, DECK + RAIL, GATE[0]),
    block(1.24, DECK, GATE[1], 1.6, DECK + RAIL, AFT),
    ...DECK_SOLIDS,
  ],
  seats: [
    block(-1.16, DECK, -3.7, -0.04, DECK + SITTING, -3.3),
    block(-0.12, SUN, -1.0, 0.42, SUN + 1.12, 0.5),
    block(SOFA.front - 0.06, FLOOR, SOFA.from + 0.13, SOFA.back, FLOOR + SITTING, 0.7),
    ...[-0.6, 0.06].map((z) => block(-0.36, FLOOR, z - 0.17, -0.03, FLOOR + 1.52, z + 0.17)),
  ],
  gates: [block(1.2, DECK, GATE[0] - 0.05, 1.6, DECK + RAIL, GATE[1] + 0.05)],
  gait: 'water',
};

const STANDING = 1.7;

export const YACHT_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const gate = new THREE.Vector3(3.2, 1.96, -3.2);
    const onPier = Math.abs(x + BERTH.x) < 1.3 && z > -BERTH.z;
    return onPier ? [gate] : [new THREE.Vector3(-BERTH.x, 1.8, -BERTH.z), new THREE.Vector3(3.3, 1.96, -4.2), gate];
  },
  inside: () => [
    new THREE.Vector3(1.35, DECK + STANDING, -3.15),
    new THREE.Vector3(0.62, DECK + STANDING, -2.92),
    new THREE.Vector3(-0.1, DECK + STANDING, -2.88),
  ],
  solids: [
    block(-SIDE, LOW, -3.95, SIDE, DECK + 0.02, HATCH.from),
    block(-1.6, LOW, HATCH.from, 1.6, 3.1, 4.4),
    block(-1.2, DECK, -3.95, 0, DECK + 0.9, -3.4),
    block(-SIDE, DECK, -3.95, -1.25, DECK + RAIL, HATCH.from),
  ],
  roof: block(-1.15, 0, AFT, 1.15, CEILING, FORE),
};

const on =
  (face: ShellFace, inset = 0.07): Place =>
  (along, up) => {
    const [x, , z] = YACHT_CABIN.at(face, along, Math.max(up, DECK), -inset).toArray();
    return [x, up, z];
  };

const [TAIL, NOSE] = [AFT + 0.02, 1.5];

const beside = (face: 'left' | 'right'): Place => {
  const [wall, front, side] = [on(face), on('front'), face === 'left' ? 1 : -1];
  return (along, up) => {
    if (along >= NOSE) return front(side * 1.06, up);
    const [x, , z] = wall(along, up);
    return [x, up, along <= TAIL ? TAIL : z];
  };
};

const FACES = [
  [1, 'left'],
  [-1, 'right'],
] as const;

const stands = [
  block(-WALL, 0, BAR.from, BAR.front - 0.04, 1, BAR.to),
  block(-0.98, 0, 0.96, -0.42, 1, 1.28),
  block(SOFA.front + 0.02, 0, SOFA.from, WALL, 1, SOFA.to),
];

function walls(kit: TubeKit, fine: boolean) {
  const lengths = [TAIL, -1.55, -1.4, -0.86, -0.3, -0.12, 0.46, 1.05, 1.3, NOSE];
  for (const [side, face] of FACES) {
    const panes = YACHT_PANES.filter((pane) => pane.face === face);
    lining(kit, {
      along: lengths,
      up: [DECK, 1.24, 1.54, 1.84, 1.95, CEILING + 0.02],
      at: beside(face),
      hole: (z, y) => panes.some((pane) => inOpening(pane, z, y)),
      colour: SUGAR.petal,
    });
    boards(kit, beside(face), [TAIL, NOSE], [FLOOR, DECK], SUGAR.rose, fine ? 0.15 : 0.6);
    for (const { along, up } of panes)
      casing(kit, along, up, on(face), on(face, 0.01), { colour: SUGAR.pearl, rim: SUGAR.gold, sides: fine ? 5 : 4 });
    const rail = [AFT + 0.02, 1.48].map((z) => on(face, 0.08)(z, DECK + 0.02));
    kit.pipe(rail, 0.022, SUGAR.gold, SILVER, 6);
    kit.glow(new THREE.BoxGeometry(0.018, 0.022, 2.9), side > 0 ? 0xff8ccb : 0xffb0da, 1.35, [
      side * 0.955,
      1.925,
      -0.12,
    ]);
  }

  const front = YACHT_PANES.filter((pane) => pane.face === 'front');
  lining(kit, {
    along: [-1.06, -0.82, -0.4, 0, 0.4, 0.82, 1.06],
    up: [FLOOR, DECK, 1.24, 1.54, 1.84, CEILING + 0.02],
    at: on('front'),
    hole: (x, y) => front.some((pane) => inOpening(pane, x, y)),
    colour: SUGAR.petal,
  });
  for (const { along, up } of front)
    casing(kit, along, up, on('front'), on('front', 0.01), {
      colour: SUGAR.pearl,
      rim: SUGAR.gold,
      sides: fine ? 5 : 4,
    });

  const tail: Place = (x, y) => [x, y, TAIL];
  lining(kit, {
    along: [-1.1, HATCH_LEFT, HATCH_RIGHT, 1.1],
    up: [FLOOR, DECK, CEILING + 0.02],
    at: tail,
    hole: (x) => x > HATCH_LEFT && x < HATCH_RIGHT,
    colour: SUGAR.blush,
  });
  const frame: Spot[] = [
    [HATCH_LEFT, FLOOR, AFT + 0.02],
    [HATCH_LEFT, CEILING - 0.02, AFT + 0.02],
    [HATCH_RIGHT, CEILING - 0.02, AFT + 0.02],
    [HATCH_RIGHT, FLOOR, AFT + 0.02],
  ];
  for (let i = 0; i < 3; i++) kit.pipe([frame[i], frame[i + 1]], 0.03, SUGAR.hot, PLASTIC, 7);
  const vault = [
    [1.03, 1.84],
    [1.0, 1.93],
    [0.92, 1.98],
    [0.6, CEILING - 0.006],
    [0, CEILING],
  ] as const;
  const across = [
    ...vault,
    ...vault
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y] as const),
  ];
  vaulted(kit, across, [AFT + 0.01, 1.55], { colour: SUGAR.pearl, gloss: 0.35 });
  for (const z of fine ? [-1.36, -0.43, 0.52, 1.36] : [-0.43, 0.52]) {
    const rib = across.map(([x, y]): Spot => [x * 0.985, y - 0.012, z]);
    kit.pipe(rib, 0.02, SUGAR.rose, PLASTIC, 4);
  }
}

function ground(kit: TubeKit, fine: boolean) {
  chequers(kit, [-1.1, 1.1], [AFT, 1.6], FLOOR, fine ? 0.2 : 0.4, [0xfff4f8, 0x9fe0d8], stands);
  for (const [z, x] of [
    [-0.9, 0.12],
    [0.05, 0.12],
    [1.0, 0.12],
  ] as const) {
    kit.shape(puffyHeart(0.3, 0.03, 16, 1, false), SUGAR.gold, [x, CEILING - 0.004, z], SHINY, [Math.PI / 2, 0, 0]);
    const lamp = puffyHeart(0.23, 0.02, 14, 1, false);
    kit.glow(lamp, 0xffe9f2, 1.35, [x, CEILING - 0.02, z], [Math.PI / 2, 0, 0]);
  }
}

function bar(kit: TubeKit, fine: boolean) {
  const { from, to, back, front, top } = BAR;
  const [long, middle, deep] = [to - from, (from + to) / 2, front - back];
  slab(
    kit,
    [deep - 0.04, top - FLOOR - 0.05, long - 0.02],
    SUGAR.pearl,
    [(front + back) / 2 - 0.02, (top + FLOOR) / 2, middle],
    PLASTIC,
    0.03
  );
  const padding = rolls(long - 0.1, 0.72, 0.05, 11, fine ? 4 : 2);
  kit.shape(padding, SUGAR.aqua, [front - 0.045, FLOOR + 0.54, middle], SHINY, [0, Math.PI / 2, 0]);
  slab(kit, [deep + 0.08, 0.05, long + 0.04], SUGAR.pearl, [(front + back) / 2 + 0.01, top, middle], SHINY, 0.02);
  kit.box([deep + 0.09, 0.014, long + 0.05], SUGAR.gold, [(front + back) / 2 + 0.01, top - 0.032, middle], SILVER);
  kit.glow(new THREE.BoxGeometry(0.014, 0.014, long - 0.06), 0xff8ccb, 1.4, [front + 0.012, top - 0.052, middle]);
  kit.pipe(
    [
      [front + 0.06, FLOOR + 0.17, from + 0.06],
      [front + 0.06, FLOOR + 0.17, to - 0.06],
    ],
    0.018,
    SUGAR.gold,
    SILVER,
    7
  );
  for (const z of [from + 0.12, middle, to - 0.12])
    kit.pipe(
      [
        [front - 0.02, FLOOR + 0.17, z],
        [front + 0.06, FLOOR + 0.17, z],
      ],
      0.011,
      SUGAR.gold,
      SILVER,
      5
    );
  kit.shape(puffyHeart(0.3, 0.06, 18, 2, false), SUGAR.hot, [front + 0.004, FLOOR + 0.56, middle], SHINY, [
    0,
    Math.PI / 2,
    0,
  ]);
  for (const z of [-0.6, 0.06]) stool(kit, [front + 0.17, FLOOR, z], 0.7, SUGAR.hot);

  const counter = top + 0.026;
  const [x, inks] = [(front + back) / 2, [SUGAR.rose, SUGAR.lemon, SUGAR.aqua, SUGAR.lilac]] as const;
  cocktail(kit, [x + 0.06, counter, -0.52], SUGAR.rose, SUGAR.lemon, 0.8);
  cocktail(kit, [x + 0.02, counter, 0.02], SUGAR.lemon, SUGAR.hot, 2.2);
  for (const [i, z] of [0.26, 0.36].entries())
    kit.shape(new THREE.CylinderGeometry(0.03, 0.024, 0.085, 9), inks[i + 2], [x + 0.05, counter + 0.042, z], SHINY);
  kit.shape(
    new THREE.CylinderGeometry(0.105, 0.075, 0.17, 14, 1, true),
    SUGAR.gold,
    [x, counter + 0.085, -0.8],
    SILVER
  );
  bottle(kit, [x - 0.02, counter + 0.03, -0.81], SUGAR.rose, 1.25);
  bottle(kit, [x + 0.035, counter + 0.03, -0.77], SUGAR.lemon, 1.1);

  const sill = -0.99;
  slab(kit, [0.17, 0.03, 1.5], SUGAR.pearl, [sill - 0.005, 1.2, middle], SHINY, 0.01);
  for (const [i, z] of every(from + 0.06, to - 0.06, fine ? 0.13 : 0.33).entries())
    bottle(
      kit,
      [sill + 0.01, 1.215, z],
      [SUGAR.hot, SUGAR.aqua, SUGAR.lemon, SUGAR.lilac, SUGAR.rose][i % 5],
      [1, 1.2, 0.85, 1.1][i % 4]
    );
}

function jukebox(kit: TubeKit, fine: boolean) {
  const { x, z, wide, deep, tall } = JUKEBOX;
  const half = wide / 2;
  const arch = (inset: number, foot: number) => {
    const r = half - inset;
    return new THREE.Shape()
      .moveTo(-r, foot)
      .lineTo(r, foot)
      .lineTo(r, tall - half)
      .absarc(0, tall - half, r, 0, Math.PI, false)
      .lineTo(-r, foot);
  };
  const turn: Spot = [0, Math.PI, 0];
  const face = z - deep / 2;
  const body = new THREE.ExtrudeGeometry(arch(0, 0), { depth: deep, bevelEnabled: false, curveSegments: fine ? 9 : 4 });
  kit.shape(body, SUGAR.hot, [x, FLOOR, z + deep / 2], SHINY, turn);
  kit.shape(new THREE.ShapeGeometry(arch(0.05, 0.05), 8), SUGAR.pearl, [x, FLOOR, face - 0.003], SHINY, turn);
  for (const [i, ink] of [0xff8ccb, 0xffe08a, 0x8ff0e2].entries()) {
    const r = half - 0.05 - i * 0.052;
    const tube = new THREE.TorusGeometry(r, 0.014, 5, fine ? 18 : 8, Math.PI);
    kit.glow(tube, ink, 1.45, [x, FLOOR + tall - half, face - 0.012]);
    for (const side of [1, -1])
      kit.glow(new THREE.BoxGeometry(0.026, 0.42, 0.02), ink, 1.45, [
        x + side * r,
        FLOOR + tall - half - 0.21,
        face - 0.012,
      ]);
  }
  const dark = arch(0.21, 0.62);
  kit.shape(new THREE.ShapeGeometry(dark, 6), SUGAR.plum, [x, FLOOR, face - 0.006], SHINY, turn);
  kit.shape(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 18), 0x2b1022, [x, FLOOR + 1.0, face - 0.012], SHINY, [
    Math.PI / 2,
    0,
    0,
  ]);
  kit.shape(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 12), SUGAR.lemon, [x, FLOOR + 1.0, face - 0.012], PLASTIC, [
    Math.PI / 2,
    0,
    0,
  ]);
  slab(kit, [0.46, 0.05, 0.12], SUGAR.silver, [x, FLOOR + 0.6, face - 0.05], SILVER, 0.012, [0.3, 0, 0]);
  kit.shape(rolls(0.36, 0.34, 0.03, 7, 2), SUGAR.gold, [x, FLOOR + 0.3, face - 0.004], SILVER, turn);
  kit.shape(puffyHeart(0.2, 0.05, 16, 2, false), SUGAR.hot, [x, FLOOR + 0.3, face - 0.036], SHINY, turn);
}

function seating(kit: TubeKit, fine: boolean) {
  couch(kit, { ...SOFA, wall: WALL, floor: FLOOR, seat: SEAT }, fine);
  const lean = SOFA.back - 0.16;
  cushion(kit, [lean, FLOOR + SEAT + 0.18, -0.6], 0.36, SUGAR.aqua, [0, -Math.PI / 2 + 0.2, 0.2]);
  cushion(kit, [lean, FLOOR + SEAT + 0.18, 0.5], 0.34, SUGAR.lemon, [0, -Math.PI / 2 - 0.15, -0.25]);
  const shelf = DECK + 0.05;
  slab(kit, [2.08, 0.04, 0.24], SUGAR.pearl, [0, shelf - 0.02, 1.48], SHINY, 0.012);
  posy(kit, [0.84, shelf, 1.46], SUGAR.hot, fine, 1.05);
  teddy(kit, [0.5, shelf, 1.46], 0.13, SUGAR.lemon, Math.PI + 0.2, SUGAR.aqua);
  hatBox(kit, [0.18, shelf, 1.47], 0.1, 0.11, SUGAR.aqua, SUGAR.hot);
  hatBox(kit, [0.18, shelf + 0.125, 1.47], 0.075, 0.08, SUGAR.rose, SUGAR.lemon);
}

function people(kit: TubeKit, fine: boolean) {
  const sip = [
    [0.13, 0.98, 0.3],
    [-0.14, 0.68, 0.3],
  ] as const;
  doll(
    kit,
    DOLLS.jet,
    seated(SEAT, { glance: 0.35, nod: 0.06, hands: sip }),
    [0.84, FLOOR, 0.98],
    -Math.PI / 2 - 0.25,
    fine ? 'near' : 'far'
  );
  const pour = {
    hips: 0.94,
    lean: 0.05,
    glance: -0.2,
    nod: 0.1,
    feet: [
      [0.1, 0.08, 0.02],
      [-0.1, 0.08, -0.03],
    ],
    hands: [
      [0.2, 1.06, 0.3],
      [-0.2, 1.08, 0.28],
    ],
  } as const;
  doll(kit, DOLLS.ruby, pour, [-0.83, FLOOR, -0.22], Math.PI / 2, fine ? 'near' : 'far');
}

const light = () =>
  tubeLight(
    [
      { at: [1.9, 1.7], gap: 0, first: 0, span: [-1.6, 1.5], colour: 0xfff1e6, power: 0.5, reach: 1.6 },
      { at: [-1.9, 1.7], gap: 0, first: 0, span: [-1.6, 1.5], colour: 0xe6f0ff, power: 0.42, reach: 1.6 },
      { at: [0.12, 1.95], gap: 0.95, first: -0.9, span: [-0.9, 1], colour: 0xffd9e8, power: 0.42, reach: 1 },
    ],
    0x5d4a58,
    [0, 100, 1]
  );

export const yachtInterior: Interior = {
  key: 'pink-yacht',
  reach: 9,
  print: { picture: dreamPrints.picture, gloss: 0.3 },
  parts: [
    {
      light,
      daylight: 0x9d8f97,
      build: (kit, fine) => {
        walls(kit, fine);
        ground(kit, fine);
        bar(kit, fine);
        jukebox(kit, fine);
        seating(kit, fine);
        people(kit, fine);
        const corner = AFT + 0.05;
        fairyLights(
          kit,
          [
            [-1.0, 1.9, corner],
            [0, 1.94, corner + 0.05],
            [1.0, 1.9, corner],
          ],
          fine ? 7 : 3,
          0.03
        );
      },
      prints: () => [
        dreamPrints
          .printed(new THREE.CircleGeometry(0.42, 26), 'rug')
          .rotateX(-Math.PI / 2)
          .translate(0.08, FLOOR + 0.006, 0.98),
        hung('chart', [0.76, 1.42, AFT + 0.032], 0, 0, 0.94),
        hung('tiara', [-0.76, 1.62, AFT + 0.032], 0, 0, 0.75),
        hung('towels', [-0.76, 1.42, AFT + 0.032], 0, 0, 0.95),
        hung('jukebox', [JUKEBOX.x, FLOOR + 0.78, JUKEBOX.z - JUKEBOX.deep / 2 - 0.012], Math.PI, 0, 0.62),
      ],
    },
  ],
};
