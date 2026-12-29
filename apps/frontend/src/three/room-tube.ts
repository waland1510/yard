import * as THREE from 'three';
import type { Carriage, Interior } from './interior';
import { lathed } from './lathe';
import { neighbour } from './neighbour';
import { rider } from './room-people';
import { between, METAL, type Paint, pierced, SITTING, type Span, strip, vaulted, WOOD } from './saloon-kit';
import { holdingAPaper, reaching, type StillLook, seated, stillFigure } from './still-figure';
import { doorLeaf, type LeafLook } from './tube-door';
import { type Spot, type TubeKit, tubeLight } from './tube-light';
import { TUBE_ADVERTS, type TubePrint, tubePrintBook } from './tube-prints';
import { block, type Room } from './vehicle-kit';
import { every } from './vehicle-shell';

export const TUBE_CAR = { half: 1.18, end: 5.6, doors: [-4.2, 0, 4.2], leaf: 0.65, head: 1.86 } as const;
const { half: HALF, end: END, doors: DOORS, leaf: LEAF, head: HEAD } = TUBE_CAR;
export const TUBE_LIGHT: Span = [1, 1.78];
const LIGHT = TUBE_LIGHT;
const RIM = [
  [1.1, 0],
  [HALF, 0.5],
  [HALF, 1.3],
  [1.15, LIGHT[1]],
  [1.145, HEAD],
  [1, 2.1],
  [0.84, 2.19],
  [0.6, 2.26],
  [0.3, 2.3],
  [0, 2.31],
] as const;
const BAND = { lean: Math.atan2(0.145, 0.24), x: 1.0725, y: 1.98 };
const LAMP = { x: 0.42, y: 2.13, gap: 1.4, first: 0.7, last: 4.9 };

const BENCH = { high: 0.43, front: 0.64, back: 1.05 };
const SCREEN = { off: 0.03, top: 1.62, edge: 0.68 };
const RAIL = { x: 0.7, y: 2.0 };

interface Bay {
  side: number;
  from: number;
  to: number;
  places: number;
}
const BAYS: readonly Bay[] = [1, -1].flatMap((side) =>
  [1, -1].flatMap((way): Bay[] => {
    const span = (near: number, far: number): Span => (way > 0 ? [near, far] : [-far, -near]);
    const [from, to] = span(LEAF + 0.06, DOORS[2] - LEAF - 0.06);
    const [start, end] = span(DOORS[2] + LEAF + 0.06, END - 0.04);
    return [
      { side, from, to, places: 5 },
      { side, from: start, to: end, places: 1 },
    ];
  })
);
const placesIn = ({ from, to, places }: Bay) =>
  Array.from({ length: places }, (_, i) => from + ((i + 0.5) * (to - from)) / places);

const RIDERS = [
  { side: -1, bay: 0, place: 1, who: 0, reads: true },
  { side: 1, bay: 0, place: 3, who: 1 },
  { side: -1, bay: 0, place: 4, who: 3 },
  { side: 1, bay: 2, place: 3, who: 2 },
  { side: -1, bay: 2, place: 1, who: 4 },
  { side: 1, bay: 1, place: 0, who: 4 },
].map(({ bay, place, ...rest }) => ({
  ...rest,
  z: placesIn(BAYS.filter(({ side }) => side === rest.side)[bay])[place],
}));
const STANDING = { x: 0.42, z: -3.86, turn: 1.25 };
const POLE = LEAF + 0.06 - SCREEN.off - DOORS[2];

const DOOR_SPANS = DOORS.map((z): Span => [z - LEAF, z + LEAF]);

export const TUBE_ROOM: Room = {
  bounds: block(-1.3, -0.12, -END, 1.3, 2.4, END),
  solids: [
    block(-1.3, -0.3, -END - 0.1, 1.3, 0, END + 0.1),
    block(-1.4, -0.3, -END, 0.04 - HALF, 2.5, END),
    ...between([-END, END], DOOR_SPANS).map(([z0, z1]) => block(HALF - 0.04, -0.3, z0, 1.3, 2.5, z1)),
    ...[1, -1].map((end) => block(-1.3, -0.3, end * (END - 0.04), 1.3, 2.5, end * (END + 0.1))),
    ...BAYS.flatMap(({ side, from, to }) => [
      block(side * BENCH.back, 0, from, side * 1.2, 0.96, to),
      ...[from - SCREEN.off, to + SCREEN.off]
        .filter((z) => Math.abs(z) < END - 0.1)
        .map((z) => block(side * (SCREEN.edge - 0.03), 0, z - 0.025, side * 1.2, SCREEN.top, z + 0.025)),
    ]),
    ...RIDERS.map(({ side, z }) => block(side * 0.44, 0, z - 0.26, side * 1.2, 1.34, z + 0.26)),
    block(STANDING.x - 0.12, 0, STANDING.z - 0.16, STANDING.x + 0.22, 1.7, STANDING.z + 0.16),
  ],
  seats: BAYS.map(({ side, from, to }) => block(side * (BENCH.front - 0.06), 0, from, side * BENCH.back, SITTING, to)),
  gates: DOOR_SPANS.map(([z0, z1]) => block(HALF - 0.04, 0, z0, 1.3, HEAD, z1)),
  gait: 'rail',
};

const CREAM = 0xe8dcbc;
const GREEN = 0x23473a;
const MAPLE = 0x8a5a2e;
const BRASS = 0xb3935a;
const BAKELITE = 0x1a1411;
const CLOTH = 0x2a3a34;

const PANEL: Paint = { colour: GREEN, gloss: 0.42 };
const PILLAR: Paint = { colour: CREAM, gloss: 0.4 };
const FRAME: Paint = { colour: MAPLE, ...WOOD };
const ROOF: Paint = { colour: 0xece2c6, gloss: 0.32 };

const LEAVES: LeafLook = {
  inside: { colour: GREEN, gloss: 0.42 },
  outside: { colour: 0xa8221c, gloss: 0.6 },
  frame: { colour: BRASS, ...METAL },
  light: LIGHT,
};
export const TUBE_LEAF = LEAVES;

const halfAt = (y: number) => {
  const next = Math.max(
    1,
    RIM.findIndex(([, high]) => high >= y)
  );
  const [[x0, y0], [x1, y1]] = [RIM[next - 1], RIM[next]];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
};
const at = (y: number) => [halfAt(y), y] as const;

export const tubeWindows = () => between([-END, END], DOOR_SPANS).flatMap(panes);

function panes([from, to]: Span): Span[] {
  if (to - from < 1) return [[from + 0.1, to - 0.12]];
  const middle = (from + to) / 2;
  return [
    [from + 0.1, middle - 0.035],
    [middle + 0.035, to - 0.1],
  ];
}

function walls(kit: TubeKit) {
  kit.box([2.2, 0.012, 2 * END], 0x8a693f, [0, -0.002, 0], { ground: 'slats', gloss: 0.3 });
  for (const side of [1, -1]) {
    for (const along of between([-END, END], DOOR_SPANS)) {
      const [middle, long] = [(along[0] + along[1]) / 2, along[1] - along[0]];
      strip(kit, side, [at(0), at(0.5)], along, PANEL);
      strip(kit, side, [at(0.5), at(0.95)], along, PANEL);
      strip(kit, side, [at(0.95), at(LIGHT[0])], along, FRAME);
      kit.box([0.036, 0.034, long], MAPLE, [side * (HALF - 0.014), 0.972, middle], WOOD);
      pierced(kit, side, along, halfAt, {
        panes: panes(along),
        light: LIGHT,
        deep: 0.07,
        pillar: PILLAR,
        frame: FRAME,
      });
      strip(kit, side, [at(LIGHT[1]), at(HEAD)], along, FRAME);
      kit.box([0.04, 0.05, long], 0x2a1c12, [side * 1.105, 0.03, middle], { gloss: 0.4 });
    }
    strip(kit, side, [at(HEAD), at(2.1)], [-END, END], PILLAR);
    for (const y of [HEAD + 0.006, 2.094])
      kit.box([0.016, 0.014, 2 * END], BRASS, [side * (halfAt(y) - 0.008), y, 0], METAL);
    for (const z of DOORS) {
      for (const end of [-1, 1])
        kit.box([0.15, HEAD, 0.05], MAPLE, [side * 1.17, HEAD / 2, z + end * (LEAF + 0.022)], WOOD);
      kit.box([0.17, 0.05, LEAF * 2 + 0.09], MAPLE, [side * 1.18, HEAD + 0.01, z], WOOD);
      kit.box([0.22, 0.016, LEAF * 2], 0x9a9da0, [side * 1.18, -0.001, z], { ground: 'tread', gloss: 0.6 });
    }
  }
  const roof = RIM.slice(5);
  const over = roof.slice(0, -1).map(([x, y]) => [-x, y] as const);
  vaulted(kit, [...roof, ...over.reverse()], [-END, END], ROOF);
  for (const door of DOORS)
    for (const end of [-1, 1])
      doorLeaf(kit, [-1.215, 0.01, door + (end * LEAF) / 2], LEAF, HEAD - 0.01, LEAVES, -1, -end);
}

function ribs(kit: TubeKit) {
  const arch = [
    ...RIM.slice(5),
    ...RIM.slice(5, -1)
      .map(([x, y]) => [-x, y] as const)
      .reverse(),
  ];
  for (const z of [-3.52, -0.68, 0.68, 3.52])
    kit.pipe(
      arch.map(([x, y]): Spot => [x, y - 0.004, z]),
      0.016,
      CREAM,
      { gloss: 0.4 },
      6,
      1
    );
  for (const z of every(-4.9, 3.5, 2.8)) {
    kit.box([0.3, 0.016, 0.44], 0xb9ae93, [0, 2.305, z + 0.7], { gloss: 0.4 });
    for (let i = -3; i <= 3; i++) kit.box([0.26, 0.012, 0.012], 0x2a2620, [0, 2.293, z + 0.7 + i * 0.055]);
  }
}

function endWall(kit: TubeKit, end: number) {
  const outline = [
    ...RIM,
    ...RIM.slice(0, -1)
      .map(([x, y]) => [-x, y] as const)
      .reverse(),
  ];
  const wall = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const holes: readonly (readonly [Span, Span])[] = [
    [[-0.24, 0.24], LIGHT],
    ...[1, -1].map((side): [Span, Span] => [side > 0 ? [0.5, 0.98] : [-0.98, -0.5], LIGHT]),
  ];
  for (const [[x0, x1], [y0, y1]] of holes)
    wall.holes.push(
      new THREE.Path([
        new THREE.Vector2(x0, y0),
        new THREE.Vector2(x1, y0),
        new THREE.Vector2(x1, y1),
        new THREE.Vector2(x0, y1),
      ])
    );
  const z = end * END;
  const inner = z - end * 0.012;
  kit.shape(new THREE.ShapeGeometry(wall), CREAM, [0, 0, z], { gloss: 0.4 });
  for (const side of [1, -1]) kit.box([0.72, 0.94, 0.014], GREEN, [side * 0.74, 0.47, inner], { gloss: 0.42 });
  kit.box([0.64, 0.94, 0.02], GREEN, [0, 0.47, inner], { gloss: 0.42 });
  for (const [[x0, x1], [y0, y1]] of holes) {
    for (const y of [y0, y1]) kit.box([x1 - x0 + 0.05, 0.03, 0.05], MAPLE, [(x0 + x1) / 2, y, inner], WOOD);
    for (const x of [x0, x1]) kit.box([0.03, y1 - y0, 0.05], MAPLE, [x, (y0 + y1) / 2, inner], WOOD);
  }
  for (const side of [1, -1]) kit.box([0.045, HEAD, 0.05], MAPLE, [side * 0.35, HEAD / 2, inner], WOOD);
  kit.box([0.75, 0.05, 0.05], MAPLE, [0, HEAD, inner], WOOD);
  kit.pipe(
    [
      [0.24, 0.92, inner - end * 0.02],
      [0.24, 0.92, inner - end * 0.055],
      [0.13, 0.92, inner - end * 0.055],
    ],
    0.011,
    BRASS,
    METAL,
    6,
    3
  );
  kit.box([0.07, 0.13, 0.05], 0xa3231f, [-0.42, 1.93, inner - end * 0.02], { gloss: 0.5 });
  kit.pipe(
    [
      [-0.42, 1.88, inner - end * 0.05],
      [-0.42, 1.76, inner - end * 0.07],
    ],
    0.011,
    0xa3231f,
    { gloss: 0.5 }
  );
}

function lamps(kit: TubeKit, fine: boolean) {
  const shade = [
    [0.03, 0.075],
    [0.042, 0.05],
    [0.075, 0.018],
    [0.088, -0.022],
    [0.08, -0.024],
  ] as const;
  for (const side of [1, -1])
    for (const z of every(-LAMP.last, LAMP.last + 0.1, LAMP.gap)) {
      const x = side * LAMP.x;
      kit.shape(new THREE.CylinderGeometry(0.045, 0.05, 0.02, 14), BRASS, [x, 2.275, z], METAL);
      kit.shape(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8), BRASS, [x, 2.235, z], METAL);
      kit.shape(lathed(shade, fine ? 18 : 10), 0xf4ead0, [x, LAMP.y, z], { gloss: 0.5 });
      kit.glow(new THREE.SphereGeometry(0.052, fine ? 14 : 8, fine ? 9 : 5), 0xffdfae, 1.75, [x, LAMP.y - 0.012, z]);
    }
}

function bench(kit: TubeKit, bay: Bay, fine: boolean) {
  const { side, from, to, places } = bay;
  const [long, middle, wide] = [to - from, (from + to) / 2, (to - from) / places];
  const cloth = { ground: 'moquette', gloss: 0.04 } as const;
  const { high, front, back } = BENCH;
  const deep = back - front;
  for (const z of placesIn(bay)) {
    const cushion: Spot = [side * (front + deep / 2 + 0.03), high - 0.06, z];
    kit.block([deep + 0.06, 0.13, wide - 0.016], CLOTH, cushion, cloth, [0, 0, side * 0.05], 0.045);
    const rest: Spot = [side * (back + 0.035), high + 0.3, z];
    kit.block([0.1, 0.52, wide - 0.016], CLOTH, rest, cloth, [0, 0, -side * 0.11], 0.04);
  }
  kit.box([0.03, 0.31, long], 0x2c2018, [side * (front + 0.09), 0.155, middle], WOOD);
  for (const z of fine ? every(from + 0.12, to - 0.1, 0.07) : [])
    kit.box([0.008, 0.13, 0.03], 0x0d0b0a, [side * (front + 0.073), 0.17, z]);
  kit.box([0.05, 0.035, long], MAPLE, [side * (front + 0.06), high - 0.125, middle], WOOD);
  for (let i = 1; i < places; i++) {
    const z = from + i * wide;
    kit.block([0.34, 0.036, 0.052], MAPLE, [side * 0.86, high + 0.235, z], WOOD, undefined, 0.014);
    kit.box([0.26, 0.2, 0.018], MAPLE, [side * 0.89, high + 0.12, z], WOOD);
  }
}

function screen(kit: TubeKit, side: number, z: number) {
  const { edge, top } = SCREEN;
  kit.box([HALF - edge, 0.93, 0.034], MAPLE, [(side * (HALF + edge)) / 2, 0.465, z], WOOD);
  kit.box([HALF - edge - 0.12, 0.6, 0.042], GREEN, [(side * (HALF + edge)) / 2 + side * 0.01, 0.46, z], {
    gloss: 0.42,
  });
  kit.pipe(
    [
      [side * edge, 0.93, z],
      [side * edge, top - 0.09, z],
      [side * (edge + 0.03), top - 0.02, z],
      [side * (edge + 0.12), top, z],
      [side * (HALF - 0.02), top, z],
    ],
    0.012,
    BRASS,
    METAL,
    8,
    3
  );
  kit.pipe(
    [
      [side * edge, 0, z],
      [side * edge, 2.235, z],
    ],
    0.018,
    BRASS,
    METAL,
    10
  );
  for (const y of [0.02, 2.22])
    kit.shape(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), BRASS, [side * edge, y, z], METAL);
}

function handrail(kit: TubeKit, side: number, [from, to]: Span) {
  kit.pipe(
    [
      [side * RAIL.x, RAIL.y, from],
      [side * RAIL.x, RAIL.y, to],
    ],
    0.0135,
    BRASS,
    METAL,
    8
  );
  for (const z of every(from + 0.24, to, (to - from - 0.48) / 2))
    kit.pipe(
      [
        [side * RAIL.x, RAIL.y, z],
        [side * (RAIL.x + 0.01), 2.225, z],
      ],
      0.009,
      BRASS,
      METAL,
      6
    );
}

export const TUBE_HANGERS = RAIL.y;
export function hangers(kit: TubeKit) {
  for (const { side, from, to, places } of BAYS)
    for (let i = 0; places > 1 && i < places; i++) {
      const [x, z] = [side * RAIL.x, from + ((i + 0.5) * (to - from)) / places + 0.12];
      kit.shape(new THREE.TorusGeometry(0.022, 0.006, 6, 12).rotateY(Math.PI / 2), BRASS, [x, RAIL.y, z], METAL);
      kit.pipe(
        [
          [x, RAIL.y - 0.02, z],
          [x, RAIL.y - 0.2, z],
        ],
        0.0095,
        0x34302b,
        { ground: 'tread', gloss: 0.4 },
        7
      );
      kit.shape(
        new THREE.SphereGeometry(0.036, 14, 10),
        BAKELITE,
        [x, RAIL.y - 0.225, z],
        { gloss: 0.85 },
        undefined,
        [1, 1.12, 1]
      );
    }
}

const CLINGER: StillLook = {
  skin: 0xc58a64,
  hair: 0x3b2a20,
  hairstyle: 'curls',
  cut: 'coat',
  coat: 0x6b2f4a,
  legs: 0x22242a,
  shoes: 0x1c1512,
  shirt: 0xf0e8d8,
  hat: { kind: 'brim', colour: 0x2b4a63 },
  scarf: 0xd8a83c,
};

const READER: StillLook = {
  skin: 0xd9a27e,
  hair: 0x6d6a66,
  hairstyle: 'crop',
  cut: 'coat',
  coat: 0x3a3f45,
  legs: 0x23252b,
  shoes: 0x15110f,
  shirt: 0xe9e2d2,
  hat: { kind: 'cap', colour: 0x4b4238 },
  scarf: 0x8a2f2a,
};

function people(kit: TubeKit) {
  const wool = { ground: 'cloth', gloss: 0.05 } as const;
  for (const { side, z, who, reads } of RIDERS) {
    const x = side * (BENCH.back - 0.21);
    const turn = (-side * Math.PI) / 2;
    const grain = kit.fine ? 'near' : 'far';
    if (!reads) {
      rider(kit, who, BENCH.high, [x, 0, z], turn, undefined, grain);
      continue;
    }
    const place = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z);
    const { wide, tall, high, out, lean } = PAPER;
    const pose = holdingAPaper(seated(BENCH.high, { nod: 0.16, glance: 0.05 }), PAPER);
    for (const part of neighbour(READER, pose, grain)) kit.painted(part.applyMatrix4(place), wool);
    const sheet = new THREE.BoxGeometry(wide, tall, 0.004).rotateX(lean).translate(0, high, out);
    kit.shape(sheet.applyMatrix4(place), 0xd8cfb6, [0, 0, 0], wool);
  }
  const place = new THREE.Matrix4().makeRotationY(STANDING.turn).setPosition(STANDING.x, 0, STANDING.z);
  const pole = new THREE.Vector3(SCREEN.edge, 1.28, POLE).applyMatrix4(place.clone().invert()).toArray();
  const clinging = reaching(
    {
      hips: 0.93,
      feet: [
        [0.12, 0.08, 0.04],
        [-0.12, 0.08, -0.03],
      ],
      hands: [[0.26, 0.84, 0.07], pole],
      holds: [{ curl: 0.3 }, { round: 0.018, elbow: [-0.9, -0.5, -0.3] }],
      nod: 0.12,
      glance: -0.35,
    },
    [undefined, pole]
  );
  const { body, head } = stillFigure(CLINGER, clinging, 'near');
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), wool);
}

const PAPER = { wide: 0.6, tall: 0.42, high: 1.1, out: 0.4, lean: 0.12 };

function prints(): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  const hang = (name: TubePrint, [x, y, z]: Spot, turn: number, lean = 0) =>
    made.push(tubePrintBook.printSheet(name).rotateX(lean).rotateY(turn).translate(x, y, z));
  const band = (name: TubePrint, side: number, z: number) =>
    hang(name, [side * (BAND.x - 0.004), BAND.y - 0.003, z], (-side * Math.PI) / 2, BAND.lean);
  let next = 0;
  for (const side of [1, -1]) {
    for (const way of [1, -1])
      for (const z of [1.14, 2.1, 3.06]) band(TUBE_ADVERTS[next++ % TUBE_ADVERTS.length], side, way * z);
    for (const z of DOORS) band('line', side, z);
    next++;
  }
  for (const z of DOORS) hang('mind', [-(1.215 - 0.024), 1.822, z], Math.PI / 2);
  for (const side of [1, -1])
    for (const z of [2.0, -2.2]) hang('smoke', [side * 1.182, 1.66, z + side * 0.02], (-side * Math.PI) / 2);
  for (const end of [1, -1]) {
    const face = end > 0 ? Math.PI : 0;
    const z = end * (END - 0.03);
    hang('alarm', [-0.74, 1.92, z], face);
    hang('number', [0, 1.95, z], face);
  }
  const reader = RIDERS.find(({ reads }) => reads);
  if (reader)
    made.push(
      tubePrintBook
        .printSheet('paper')
        .translate(0, 0, 0.004)
        .rotateX(PAPER.lean)
        .translate(0, PAPER.high, PAPER.out)
        .rotateY((-reader.side * Math.PI) / 2)
        .translate(reader.side * (BENCH.back - 0.21), 0, reader.z)
    );
  return made;
}

export const PASSING = { x: 1.62, y: 1.5, gap: 5.588 };

const carLight = () =>
  tubeLight(
    [
      ...[1, -1].map((side) => ({
        at: [side * LAMP.x, LAMP.y - 0.03] as const,
        gap: LAMP.gap,
        first: LAMP.first,
        span: [-LAMP.last, LAMP.last] as const,
        colour: 0xffd8a4,
        power: 0.95,
        reach: 1.1,
      })),
      ...[1, -1].map((side) => ({
        at: [side * PASSING.x, PASSING.y] as const,
        gap: PASSING.gap,
        first: side > 0 ? 0 : PASSING.gap / 2,
        span: [-40, 40] as const,
        colour: 0xffc27c,
        power: 0.55,
        reach: 1.1,
      })),
    ],
    0x5f5341,
    [0, 100, 1]
  );

const tubeInterior: Interior = {
  key: 'tube-car',
  reach: 9,
  print: { picture: tubePrintBook.picture, gloss: 0.3 },
  parts: [
    {
      light: carLight,
      outside: [2, 3],
      build(kit, fine) {
        walls(kit);
        if (fine) ribs(kit);
        for (const end of [1, -1]) endWall(kit, end);
        lamps(kit, fine);
      },
      prints,
    },
    {
      light: carLight,
      outside: [2, 3],
      build(kit, fine) {
        for (const bay of BAYS) {
          bench(kit, bay, fine);
          for (const z of [bay.from - SCREEN.off, bay.to + SCREEN.off])
            if (Math.abs(z) < END - 0.1) screen(kit, bay.side, z);
          if (bay.places > 1) handrail(kit, bay.side, [bay.from, bay.to]);
        }
      },
    },
    { light: carLight, outside: [2, 3], build: people },
  ],
};

export const tubeCarriage: Carriage = { interior: tubeInterior, room: TUBE_ROOM };
