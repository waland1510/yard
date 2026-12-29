import * as THREE from 'three';
import type { Carriage, Interior } from '../interior';
import { rider } from '../room-people';
import { METAL, type Paint, pierced, type Span, strip, vaulted, WOOD } from '../saloon-kit';
import { reaching, type StillLook } from '../still-figure';
import { type Spot, type TubeKit, tubeLight } from '../tube-light';
import { every } from '../vehicle-shell';
import { bring, CREW, figure, LOCALS, upright } from './room-company';
import { dots } from './room-dots';
import {
  BAG,
  BAYS,
  BENCH,
  type Bench,
  CAR,
  END_SEATS,
  GUARD,
  LONG_BENCHES,
  PAIR,
  PAIRS,
  PRIORITY,
  placesOn,
  RACCOON,
  RIDERS,
  RIM,
  SCREEN,
  SCREENS,
  STANDING,
  STRAPS,
  SUBWAY_ROOM,
  WINDOW,
} from './room-subway-plan';
import { SUBWAY_ADVERTS, type SubwayPrint, subwayPrints } from './room-subway-prints';
import { seatedRaccoon } from './vehicle-critters';
import { long, middle } from './vehicle-subway-plan';

const STEEL = 0xaeb4b6;
const RED = 0xa81f2b;
const CREAM = 0xf1e6cc;
const DARK = 0x202327;
const YELLOW = 0xf0b323;
const NAVY = 0x1d2f52;

const { half: HALF, skin: SKIN, end: END, doors: DOORS, leaf: LEAF, head: HEAD } = CAR;
const SIDES = [1, -1] as const;
const LINING: Paint = { colour: CREAM, gloss: 0.36 };
const FRAME: Paint = { colour: STEEL, ...METAL };
const VELVET = { ground: 'cloth', gloss: 0.05 } as const;
const PLASTIC = { gloss: 0.45 } as const;
const COVE = { from: 3, to: 4 };

const LEAF_LOOK = {
  inside: { colour: 0xc3c9cb, ground: 'steel', gloss: 0.65 },
  outside: { colour: RED, gloss: 0.62 },
  frame: { colour: 0x7f888d, ...METAL },
  light: [0.95, 1.72],
} as const;
export const SUBWAY_LIVERY = { body: 0xb4babd, roof: 0x34393c, trim: 0xa5222b, doors: LEAF_LOOK };

const halfAt = (y: number) => {
  const next = Math.max(
    1,
    RIM.findIndex(([, high]) => high >= y)
  );
  const [[x0, y0], [x1, y1]] = [RIM[next - 1], RIM[next]];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
};
const at = (y: number) => [halfAt(y), y] as const;

function panes([from, to]: Span): Span[] {
  if (to - from < 1) return [[from + 0.1, to - 0.1]];
  const half = (from + to) / 2;
  return [
    [from + 0.1, half - 0.045],
    [half + 0.045, to - 0.1],
  ];
}

function sides(kit: TubeKit) {
  for (const side of SIDES) {
    for (const bay of BAYS) {
      const [z, deep] = [middle(bay), long(bay)];
      strip(kit, side, [at(0), at(WINDOW[0])], bay, LINING);
      kit.box([0.014, 0.13, deep], STEEL, [side * (HALF - 0.007), 0.068, z], METAL);
      kit.box([0.05, 0.028, deep], STEEL, [side * (HALF - 0.012), WINDOW[0] - 0.018, z], METAL);
      pierced(kit, side, bay, halfAt, { panes: panes(bay), light: WINDOW, deep: 0.09, pillar: LINING, frame: FRAME });
      strip(kit, side, [at(WINDOW[1]), at(HEAD)], bay, LINING);
      kit.box([0.012, 0.056, deep - 0.05], YELLOW, [side * (halfAt(1.85) - 0.006), 1.85, z], PLASTIC);
    }
    strip(kit, side, [RIM[COVE.from], RIM[COVE.to]], [-END, END], { colour: 0xe2d6ba, gloss: 0.3 });
    for (const [x, y] of [RIM[COVE.from], RIM[COVE.to]])
      kit.box([0.016, 0.016, 2 * END], STEEL, [side * (x - 0.006), y, 0], METAL);
    for (const door of DOORS) {
      for (const end of SIDES)
        kit.box([0.14, HEAD, 0.045], STEEL, [side * 1.19, HEAD / 2, door + end * (LEAF + 0.022)], METAL);
      kit.box([0.15, 0.045, LEAF * 2 + 0.09], STEEL, [side * 1.19, HEAD + 0.008, door], METAL);
      kit.box([0.24, 0.016, LEAF * 2], 0x8f979b, [side * 1.18, -0.001, door], { ground: 'tread', gloss: 0.6 });
      kit.box([0.05, 0.018, LEAF * 2], YELLOW, [side * 1.055, -0.001, door], { ground: 'tread', gloss: 0.3 });
    }
  }
}

function flank(kit: TubeKit) {
  const at = (y: number) => [SKIN, y] as const;
  const paint = { colour: SUBWAY_LIVERY.body, ...METAL };
  for (const bay of BAYS) {
    strip(kit, 1, [at(0.86), at(WINDOW[0])], bay, paint);
    strip(kit, 1, [at(WINDOW[1]), at(1.93)], bay, paint);
    let from = bay[0];
    for (const [z0, z1] of [...panes(bay), [bay[1], bay[1]]]) {
      strip(kit, 1, [at(WINDOW[0]), at(WINDOW[1])], [from, z0], paint);
      from = z1;
    }
  }
}

function shutDoors(kit: TubeKit) {
  const { inside, frame, light } = LEAF_LOOK;
  const [{ colour, ...look }, { colour: metal, ...sheen }] = [inside, frame];
  const [low, top] = light;
  const [x, wide, stile] = [-1.195, LEAF - 0.006, 0.09];
  const pane = wide - 2 * stile;
  for (const door of DOORS)
    for (const meets of SIDES) {
      const z = door + (meets * LEAF) / 2;
      kit.box([0.03, low, wide], colour, [x, low / 2, z], look);
      kit.box([0.03, HEAD - top, wide], colour, [x, (HEAD + top) / 2, z], look);
      for (const end of SIDES)
        kit.box([0.03, top - low, stile], colour, [x, (low + top) / 2, z + (end * (wide - stile)) / 2], look);
      for (const y of [low, top]) kit.box([0.044, 0.02, pane + 0.03], metal, [x, y, z], sheen);
      for (const end of SIDES)
        kit.box([0.044, top - low, 0.02], metal, [x, (low + top) / 2, z + (end * pane) / 2], sheen);
      kit.box([0.036, HEAD, 0.018], 0x141212, [x, HEAD / 2, z - meets * (wide / 2 - 0.006)], { gloss: 0.3 });
    }
}

const LAMP = { x: 0.5, long: 1.14, gap: 1.24, last: 4.96 };

function overhead(kit: TubeKit, fine: boolean) {
  const roof = RIM.slice(COVE.to);
  const mirrored = roof.slice(0, -1).map(([x, y]) => [-x, y] as const);
  vaulted(kit, [...roof, ...mirrored.reverse()], [-END, END], { colour: 0xf2ead6, gloss: 0.3 });
  for (const side of SIDES) {
    kit.box([0.25, 0.03, 2 * END - 0.2], 0xd9d5c8, [side * LAMP.x, 2.334, 0], PLASTIC);
    for (const z of every(-LAMP.last, LAMP.last, LAMP.gap))
      kit.glow(new THREE.BoxGeometry(0.17, 0.016, LAMP.long), 0xfff0d2, 1.45, [side * LAMP.x, 2.314, z]);
  }
  if (!fine) return;
  for (const z of every(-4.2, 4.2, 2.1)) {
    kit.box([0.32, 0.014, 0.5], 0xbdb8aa, [0, 2.334, z], PLASTIC);
    for (let i = -3; i <= 3; i++) kit.box([0.27, 0.006, 0.014], 0x2a2723, [0, 2.326, z + i * 0.06]);
  }
}

function floor(kit: TubeKit) {
  kit.box([2.36, 0.012, 2 * END], 0x6f5c50, [0, -0.005, 0], { ground: 'render', gloss: 0.42 });
  for (const x of [PAIR.x + PAIR.wide / 2 + 0.03, BENCH.front - 0.03])
    kit.box([0.02, 0.006, 2 * END - 0.1], 0x4c3d35, [x, 0.001, 0], { gloss: 0.3 });
}

const BOARD = { y: 2.055, off: 0.08 };
const HATCH = { half: 0.3, light: [1.02, 1.7] as Span, pane: 0.2 };

function endWall(kit: TubeKit, end: number) {
  const z = end * END;
  const inner = (off: number) => z - end * off;
  const outline = [
    ...RIM,
    ...RIM.slice(0, -1)
      .map(([x, y]) => [-x, y] as const)
      .reverse(),
  ];
  const wall = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const { half, light, pane } = HATCH;
  wall.holes.push(
    new THREE.Path(
      [
        [-pane, light[0]],
        [pane, light[0]],
        [pane, light[1]],
        [-pane, light[1]],
      ].map(([x, y]) => new THREE.Vector2(x, y))
    )
  );
  kit.shape(new THREE.ShapeGeometry(wall), 0xc3c9cb, [0, 0, z], METAL);
  const enamel = { gloss: 0.6 } as const;
  for (const side of SIDES) {
    const x = side * ((half + 0.06 + HALF) / 2);
    const wide = HALF - half - 0.07;
    kit.box([wide, 0.13, 0.012], RED, [x, 0.83, inner(0.008)], enamel);
    kit.box([wide, 0.03, 0.012], CREAM, [x, 0.92, inner(0.008)], enamel);
    kit.box([0.05, HEAD, 0.05], STEEL, [side * (half + 0.025), HEAD / 2, inner(0.012)], METAL);
    kit.box([half - pane, long(light), 0.026], RED, [(side * (half + pane)) / 2, middle(light), inner(0.012)], enamel);
    kit.box([0.022, long(light), 0.05], STEEL, [side * pane, middle(light), inner(0.014)], METAL);
  }
  kit.box([2 * half, light[0], 0.026], RED, [0, light[0] / 2, inner(0.012)], enamel);
  kit.box([2 * half, HEAD - light[1], 0.026], RED, [0, (HEAD + light[1]) / 2, inner(0.012)], enamel);
  for (const y of light) kit.box([2 * pane + 0.022, 0.022, 0.05], STEEL, [0, y, inner(0.014)], METAL);
  kit.box([2 * half + 0.1, 0.045, 0.05], STEEL, [0, HEAD + 0.01, inner(0.012)], METAL);
  kit.pipe(
    [
      [0.23, 0.98, inner(0.025)],
      [0.23, 0.98, inner(0.075)],
      [0.23, 0.8, inner(0.075)],
      [0.23, 0.8, inner(0.025)],
    ],
    0.011,
    STEEL,
    METAL,
    6,
    2
  );
  kit.block([1.42, 0.18, 0.07], DARK, [0, BOARD.y, inner(0.035)], { gloss: 0.4 }, undefined, 0.016);
  const words = end > 0 ? 'NEXT: NOT YET' : 'AFTER: LATER';
  kit.glow(dots(words), 0xffa02c, 1.25, [0, BOARD.y, inner(BOARD.off)], [0, end > 0 ? Math.PI : 0, 0]);
}

function guardsCorner(kit: TubeKit, fine: boolean) {
  const [x, z] = [0.78, 0.05 - END];
  kit.block([0.32, 0.42, 0.09], 0x3a4146, [x, 1.32, z], { gloss: 0.45 }, undefined, 0.016);
  for (const [dx, y, colour, lit] of [
    [-0.08, 1.42, 0x4dff9a, true],
    [0.06, 1.42, 0xff4b36, true],
    [-0.08, 1.3, 0xf0b323, false],
    [0.06, 1.3, 0xd9d5c8, false],
  ] as const) {
    const knob = new THREE.CylinderGeometry(0.026, 0.03, 0.024, fine ? 14 : 7);
    if (lit) kit.glow(knob, colour, 0.95, [x + dx, y, z + 0.055], [Math.PI / 2, 0, 0]);
    else kit.shape(knob, colour, [x + dx, y, z + 0.055], { gloss: 0.7 }, [Math.PI / 2, 0, 0]);
  }
  kit.pipe(
    [
      [x + 0.1, 1.11, z + 0.02],
      [x + 0.1, 0.5, z + 0.02],
      [x + 0.12, 0.2, z],
    ],
    0.014,
    DARK,
    { gloss: 0.3 },
    6,
    3
  );
}

function bench(kit: TubeKit, { side, span, places }: Bench, fine: boolean) {
  const { high, front, back } = BENCH;
  const [z0, deep] = [span[0], long(span)];
  const [wide, z] = [deep / places, middle(span)];
  for (const place of placesOn({ side, span, places })) {
    const cushion: Spot = [side * ((front + back) / 2 + 0.03), high - 0.062, place];
    kit.block([back - front + 0.06, 0.13, wide - 0.014], RED, cushion, VELVET, [0, 0, side * 0.05], 0.05);
    const rest: Spot = [side * (back + 0.035), high + 0.27, place];
    kit.block([0.09, 0.46, wide - 0.014], RED, rest, VELVET, [0, 0, -side * 0.11], 0.04);
  }
  kit.box([0.03, high - 0.13, deep], STEEL, [side * (front + 0.09), (high - 0.13) / 2, z], METAL);
  kit.box([0.05, 0.026, deep], STEEL, [side * (front + 0.02), high - 0.138, z], METAL);
  kit.box([0.05, 0.03, deep], STEEL, [side * (back + 0.045), high + 0.515, z], METAL);
  if (!fine) return;
  for (let i = 1; i < places; i++)
    kit.pipe(
      [
        [side * (back - 0.01), high + 0.24, z0 + i * wide],
        [side * (front + 0.1), high + 0.22, z0 + i * wide],
        [side * (front + 0.05), high, z0 + i * wide],
      ],
      0.011,
      STEEL,
      METAL,
      6,
      3
    );
}

function pairs(kit: TubeKit, fine: boolean) {
  const { x, wide, high, deep, top } = PAIR;
  const edge = x + wide / 2;
  for (const { z, way } of PAIRS) {
    kit.block(
      [wide, 0.13, deep],
      RED,
      [x, high - 0.062, z + way * (0.07 + deep / 2)],
      VELVET,
      [way * -0.05, 0, 0],
      0.05
    );
    const rest: Spot = [x, high + 0.26, z + way * 0.04];
    kit.block([wide, 0.48, 0.09], RED, rest, VELVET, [way * -0.13, 0, 0], 0.04);
    kit.box([wide - 0.02, 0.46, 0.012], STEEL, [x, high + 0.25, z - way * 0.014], METAL, [way * -0.13, 0, 0]);
    kit.box([0.05, high - 0.13, 0.28], STEEL, [x + 0.2, (high - 0.13) / 2, z + way * 0.24], METAL);
    if (fine)
      kit.pipe(
        [
          [edge - 0.12, top + 0.02, z - way * 0.03],
          [edge - 0.01, top + 0.02, z - way * 0.03],
          [edge + 0.012, top - 0.06, z - way * 0.02],
          [edge + 0.012, high + 0.14, z + way * 0.06],
        ],
        0.0125,
        STEEL,
        METAL,
        6,
        3
      );
  }
}

function poles(kit: TubeKit, fine: boolean) {
  const enamel = { gloss: 0.75 } as const;
  const upright = (x: number, z: number) => {
    const high = RIM.findIndex(([half]) => half <= Math.abs(x));
    const top = high < 0 ? 2.34 : RIM[Math.max(high - 1, 0)][1];
    kit.pipe(
      [
        [x, 0, z],
        [x, top + 0.02, z],
      ],
      0.019,
      RED,
      enamel,
      8
    );
    kit.shape(new THREE.CylinderGeometry(0.036, 0.036, 0.026, fine ? 12 : 6), STEEL, [x, 0.012, z], METAL);
  };
  for (const { side, z } of SCREENS) {
    const { edge, top } = SCREEN;
    const [x, wide] = [(side * (edge + HALF)) / 2, HALF - edge];
    kit.box([wide, 0.74, 0.026], CREAM, [x, 0.5, z], LINING);
    for (const y of [0.13, 0.88]) kit.box([wide, 0.03, 0.034], STEEL, [x, y, z], METAL);
    kit.pipe(
      [
        [side * edge, top - 0.1, z],
        [side * (edge + 0.03), top - 0.02, z],
        [side * (edge + 0.12), top, z],
        [side * HALF, top, z],
      ],
      0.012,
      STEEL,
      METAL,
      6,
      3
    );
    upright(side * edge, z);
  }
  for (const way of SIDES) for (const z of [0.7, 2.075]) upright(PAIR.x + PAIR.wide / 2, way * z);

  for (const x of STRAPS.x)
    for (const way of SIDES) {
      const [from, to] = STRAPS.span;
      kit.pipe(
        [
          [x, STRAPS.y, way * from],
          [x, STRAPS.y, way * to],
        ],
        0.0135,
        STEEL,
        METAL,
        8
      );
      for (const z of [from + 0.3, (from + to) / 2, to - 0.3])
        kit.box([0.016, 0.33, 0.016], STEEL, [x, STRAPS.y + 0.165, way * z], METAL);
      for (const z of every(from + 0.2, to - 0.18, fine ? 0.46 : 0.92)) {
        const sway = 0.06 * Math.sin(z * 9 * way + x);
        kit.box([0.03, 0.17, 0.007], RED, [x, STRAPS.y - 0.09, way * z + sway * 0.09], PLASTIC, [sway, 0, 0]);
        kit.shape(
          new THREE.TorusGeometry(0.05, 0.0095, 3, fine ? 14 : 6),
          CREAM,
          [x, STRAPS.y - 0.222, way * z + sway * 0.22],
          { gloss: 0.6 },
          [sway, Math.PI / 2, 0]
        );
      }
    }
}

const PLAYER: StillLook = {
  skin: 0xd39a78,
  hair: 0x6b3f24,
  hairstyle: 'bob',
  cut: 'jacket',
  coat: 0x1f4f8f,
  legs: 0x2a2c33,
  shoes: 0x1c1512,
  shirt: 0xf0e8d8,
  hat: { kind: 'beanie', colour: 0xf1ece0 },
  scarf: 0x1f4f8f,
};

function people(kit: TubeKit, fine: boolean) {
  const wool = { ground: 'cloth', gloss: 0.05 } as const;
  const grain = fine ? 'near' : 'far';
  for (const { who, x, z, turn } of RIDERS) rider(kit, who, BENCH.high, [x, 0, z], turn, LOCALS, grain);
  const [facing, { z: beside }] = [2.6, SCREENS[SCREENS.length - 2]];
  const pole = new THREE.Vector3(-SCREEN.edge - STANDING.x, 1.28, beside - STANDING.z)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), -facing)
    .toArray();
  const holding = reaching(
    upright({
      hands: [pole, [-0.22, 0.8, 0.06]],
      holds: [{ round: 0.019, elbow: [0.9, -0.5, -0.3] }, { curl: 0.3 }],
      nod: 0.1,
      glance: -0.4,
    }),
    [pole, undefined]
  );
  const watching = upright({
    hands: [
      [0.249, 1.34, 0.215],
      [-0.2, 0.8, 0.06],
    ],
    holds: [{ curl: 0.05 }, { curl: 0.3 }],
    nod: 0.02,
    glance: -0.55,
  });
  for (const part of [
    ...figure(PLAYER, holding, [STANDING.x, 0, STANDING.z], facing, grain),
    ...figure(CREW, watching, [GUARD.x, 0, GUARD.z], 2.4, grain),
  ])
    kit.painted(part, wool);

  bring(kit, fine, [RACCOON.x, BENCH.high, RACCOON.z], Math.PI / 2, (show) => seatedRaccoon(show, 0x2f6d4f));

  kit.block([0.42, 0.3, 0.55], NAVY, [BAG.x, BENCH.high + 0.15, BAG.z], wool, [0, 0.06, 0.04], 0.09);
  kit.box([0.425, 0.035, 0.52], CREAM, [BAG.x, BENCH.high + 0.17, BAG.z], wool, [0, 0.06, 0.04]);
  kit.pipe(
    [
      [BAG.x, BENCH.high + 0.29, BAG.z - 0.16],
      [BAG.x + 0.02, BENCH.high + 0.4, BAG.z],
      [BAG.x, BENCH.high + 0.29, BAG.z + 0.16],
    ],
    0.013,
    CREAM,
    wool,
    5,
    4
  );
  for (const [off, lean, tape] of [
    [0, 0.31, DARK],
    [0.034, 0.27, 0xf4efe2],
  ] as const) {
    const [z, foot] = [-2.8 - off, -0.61 + off];
    const reach = 1.46;
    const mid: Spot = [foot - (Math.sin(lean) * reach) / 2, 0.05 + (Math.cos(lean) * reach) / 2, z];
    kit.box([0.03, reach, 0.02], 0xc79a5a, mid, WOOD, [0, 0, lean]);
    kit.box([0.3, 0.07, 0.014], 0xe2c48f, [foot + 0.12, 0.05, z], WOOD, [0, 0, -0.08]);
    kit.box([0.033, 0.2, 0.024], tape, [foot - Math.sin(lean) * 1.38, 0.05 + Math.cos(lean) * 1.38, z], wool, [
      0,
      0,
      lean,
    ]);
  }
}

const COVE_LEAN = Math.atan2(RIM[COVE.from][0] - RIM[COVE.to][0], RIM[COVE.to][1] - RIM[COVE.from][1]);

function prints(): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  const hang = (name: SubwayPrint, [x, y, z]: Spot, turn: number, lean = 0) =>
    made.push(subwayPrints.printSheet(name).rotateX(lean).rotateY(turn).translate(x, y, z));
  const inwards = (side: number) => (-side * Math.PI) / 2;
  const cove = middle([RIM[COVE.from][0], RIM[COVE.to][0]]) - 0.005;
  let next = 0;
  for (const side of SIDES) {
    for (const way of SIDES)
      for (const z of [1.16, 2.1, 3.04])
        hang(SUBWAY_ADVERTS[next++ % SUBWAY_ADVERTS.length], [side * cove, 2.047, way * z], inwards(side), COVE_LEAN);
    next += 2;
    for (const door of DOORS) hang('line', [side * cove, 2.047, door], inwards(side), COVE_LEAN);
    for (const way of SIDES) hang('alarm', [side * (halfAt(1.85) - 0.014), 1.85, way * 2.1], inwards(side));
  }
  for (const door of DOORS) hang('tail', [-1.176, 0.62, door + LEAF / 2], Math.PI / 2);
  for (const { z } of [RACCOON, BAG]) hang('priority', [0.02 - HALF, 1.7, z], Math.PI / 2);
  for (const door of DOORS)
    made.push(
      subwayPrints
        .printSheet('floor')
        .rotateX(-Math.PI / 2)
        .rotateY(-Math.PI / 2)
        .translate(0.82, 0.004, door)
    );
  for (const end of SIDES) {
    const [face, z] = [end > 0 ? Math.PI : 0, end * (END - 0.012)];
    hang('gap', [0, 0.72, end * (END - 0.03)], face);
    hang('lost', [-0.74, 1.42, z], face);
    hang('number', [-0.74, 1.79, z], face);
    if (end > 0) hang('tail', [0.74, 1.42, z], face);
    else hang('guard', [0.76, 1.83, z], face);
  }
  return made;
}

/** `gap` has to be that of the lamps in tube-bore.ts, which go by outside at the same time. */
const PASSING = { x: 1.62, y: 1.5, gap: 5.588 };

const carLight = () =>
  tubeLight(
    [
      ...SIDES.map((side) => ({
        at: [side * LAMP.x, 2.24] as const,
        gap: 0,
        first: 0,
        span: [-5.3, 5.3] as const,
        colour: 0xfff0d2,
        power: 1.12,
        reach: 1.5,
      })),
      ...SIDES.map((side) => ({
        at: [side * PASSING.x, PASSING.y] as const,
        gap: PASSING.gap,
        first: side > 0 ? 0 : PASSING.gap / 2,
        span: [-40, 40] as const,
        colour: 0xffc27c,
        power: 0.5,
        reach: 1.1,
      })),
    ],
    0x6a6457,
    [0, 100, 1]
  );

const interior: Interior = {
  key: 'toronto-subway-car',
  reach: 9,
  print: { picture: subwayPrints.picture, gloss: 0.3 },
  parts: [
    {
      light: carLight,
      outside: [2, 3],
      build(kit, fine) {
        floor(kit);
        sides(kit);
        flank(kit);
        shutDoors(kit);
        overhead(kit, fine);
        for (const end of SIDES) endWall(kit, end);
      },
      prints,
    },
    {
      light: carLight,
      outside: [2, 3],
      build(kit, fine) {
        for (const each of [...LONG_BENCHES, ...PRIORITY, ...END_SEATS]) bench(kit, each, fine);
        pairs(kit, fine);
        poles(kit, fine);
        guardsCorner(kit, fine);
      },
    },
    { light: carLight, outside: [2, 3], build: people },
  ],
};

export const subwayCarriage: Carriage = { interior, room: SUBWAY_ROOM };
