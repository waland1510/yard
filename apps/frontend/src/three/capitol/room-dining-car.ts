import * as THREE from 'three';
import type { Carriage, Interior } from '../interior';
import { makeRng } from '../rng';
import { between, METAL, type Paint, SITTING, type Span, WOOD } from '../saloon-kit';
import { seated } from '../still-figure';
import { type Spot, type TubeKit, tubeLight } from '../tube-light';
import { block, type Room } from '../vehicle-kit';
import { every, type Outline, Shell } from '../vehicle-shell';
import { COMET_BLUE } from './room-comet-plan';
import {
  backOf,
  banquette,
  bottle,
  CHINA,
  cake,
  coupe,
  drape,
  GOLD,
  guest,
  LINEN,
  lidOf,
  padding,
  rosesInUrn,
  roundTable,
  type TubPlace,
  tableLamp,
  taken,
  tieredLamp,
  tubChair,
  VELVET,
} from './room-finery';
import { GUESTS, inHand, SERVING, toasting } from './room-guests';
import { edged, Lining } from './room-lining';
import { type RidePrint, ridePrints } from './room-prints';

const QUARTER = Math.PI / 2;
const SIDES = [1, -1] as const;
const [HALF, END, CEILING] = [1.32, 5.7, 2.58];
const [SKIN, INSET] = [1.42, 0.1];
const DOOR = { half: 0.7, head: 2.06, out: 1.46 };
const [WAIST, EAVES] = [0.9, 2.06];

const HULL = new Shell({
  width: SKIN * 2,
  bottom: 0,
  top: CEILING + INSET,
  rear: -END - INSET,
  front: END + INSET,
  round: [1.1, 0.5, 0.04],
});

const WINDOWS: readonly Span[] = [
  [-5.19, -3.69],
  [-3.03, -1.53],
  [1.53, 3.03],
  [3.69, 5.19],
];
const PIERS = [-3.36, 3.36] as const;

function arched([z0, z1]: Span, steps: number): Outline {
  const [low, spring, rise] = [0.96, 1.6, 0.38];
  const [middle, half] = [(z0 + z1) / 2, (z1 - z0) / 2];
  const over = Array.from({ length: steps + 1 }, (_, i) => {
    const turn = (i / steps) * Math.PI;
    return [middle + Math.cos(turn) * half, spring + Math.sin(turn) * rise] as const;
  });
  return [[z0, low], [z1, low], ...over];
}

const BAR = { x0: -0.72, x1: -0.4, half: 0.95, high: 1.05 };
const STEWARD: Spot = [-1.0, 0, 0.16];

const [NEAR, FAR] = [-2.28, -4.44];
const TABLE = { x: 0.95, radius: 0.29, high: 0.72 };
const set = (x: number, z: number): TubPlace[] => [
  { x, z: z - 0.7, turn: 0 },
  { x, z: z + 0.7, turn: Math.PI },
];
const CHAIR_X = 0.92;
const DINNERS = [
  { x: 1, z: NEAR },
  { x: -1, z: NEAR },
  { x: 1, z: FAR },
  { x: -1, z: FAR },
] as const;
const [CRITIC, BACHELOR] = set(CHAIR_X, NEAR);
const FREE = [...set(-CHAIR_X, NEAR), ...set(CHAIR_X, FAR), ...set(-CHAIR_X, FAR).slice(0, 1)];
const DINING = [CRITIC, BACHELOR, ...FREE];
const LOUNGE = set(CHAIR_X, -NEAR);
const COFFEE: Spot = [TABLE.x + 0.04, 0, -NEAR];

const SOFA = { z0: 1.34, z1: 3.24, back: -1.28, front: -0.74 };
const DANDY: Spot = [SOFA.back + 0.29, 0, 1.76];
const SWEETS: Spot = [-0.44, 0, 2.62];

const PIANO = { wall: -1.24, treble: -0.12, keys: 4.72, tail: 3.46, top: 0.98, deep: 0.26 };
const MAESTRO: Spot = [-0.68, 0, 5.2];
const URN: Spot = [1.0, 0, 5.36];

const boxAround = ([x, , z]: Spot, reach: number, high: number) =>
  block(x - reach, 0, z - reach, x + reach, high, z + reach);

const DINING_ROOM: Room = {
  bounds: block(-DOOR.out, -0.12, -END, DOOR.out, 2.7, END),
  solids: [
    block(-DOOR.out, -0.3, -END - 0.1, DOOR.out, 0, END + 0.1),
    block(-1.6, -0.3, -END, 0.04 - HALF, 2.7, END),
    ...SIDES.map((end) => block(HALF - 0.04, -0.3, end * DOOR.half, DOOR.out, 2.7, end * END)),
    block(HALF - 0.04, DOOR.head, -DOOR.half, DOOR.out, 2.7, DOOR.half),
    ...SIDES.map((end) => block(-1.6, -0.3, end * (END - 0.04), 1.6, 2.7, end * (END + 0.1))),
    block(-HALF, 0, -BAR.half - 0.05, BAR.x1 + 0.03, 2.4, BAR.half + 0.05),
    ...[...DINING, ...LOUNGE].map((chair) => backOf(chair)),
    ...[CRITIC, BACHELOR].map((chair) => taken(chair)),
    ...DINNERS.map(({ x, z }) => boxAround([x * TABLE.x, 0, z], TABLE.radius, TABLE.high)),
    boxAround(COFFEE, 0.23, 0.6),
    boxAround(SWEETS, 0.19, 0.5),
    block(-HALF, 0, SOFA.z0, SOFA.back + 0.1, 0.96, SOFA.z1),
    block(-HALF, 0, DANDY[2] - 0.34, SOFA.front, 1.4, DANDY[2] + 0.3),
    block(-HALF, 0, PIANO.tail, PIANO.treble, 1.6, 4.94),
    block(-HALF, 0, 4.94, MAESTRO[0] + 0.3, 1.4, END),
    boxAround(URN, 0.26, 1.4),
  ],
  seats: [
    ...[...FREE, ...LOUNGE].map((chair) => lidOf(chair)),
    block(SOFA.back + 0.1, 0, DANDY[2] + 0.3, SOFA.front + 0.05, SITTING, SOFA.z1),
  ],
  gates: [block(HALF - 0.04, 0, -DOOR.half, DOOR.out, DOOR.head, DOOR.half)],
  gait: 'rail',
};

const BLUE: Paint = { colour: COMET_BLUE, gloss: 0.62 };
const MAHOGANY: Paint = { colour: 0x8f4a2c, ground: 'timber', gloss: 0.62 };
const CREAM: Paint = { colour: 0xefe2c6, gloss: 0.4 };
const NIGHT: Paint = { colour: 0x16285c, gloss: 0 };
const GILDED: Paint = { colour: GOLD, ...METAL };
const CRIMSON: Paint = { colour: 0xa81f33, ...VELVET };
const TEAL: Paint = { colour: 0x1c7f79, ...VELVET };
const PLUM = { ground: 'moquette', gloss: 0.05 } as const;
const [MARBLE, IVORY] = [0xf1ece0, 0xf6f0e2];
const DRINKS = [0xff4f9a, 0x37e0c8, 0xffc23c, 0xb96bff];
const ROSES = [0xc51f3c, 0xc51f3c, 0xf0dfe2];

const across = (fine: boolean) => {
  const half = fine ? [SKIN, 1.24, 1.02, 0.72, 0.32] : [SKIN, 1.02, 0.32];
  return [...half.map((x) => -x), ...[...half].reverse()];
};
const cove = (fine: boolean) => (fine ? [EAVES, 2.2, 2.34, 2.5, CEILING + INSET] : [EAVES, 2.2, 2.42, CEILING + INSET]);

const windowsOf = ([from, to]: Span, fine: boolean) =>
  WINDOWS.filter(([z0, z1]) => z0 > from && z1 < to).map((pane) => arched(pane, fine ? 9 : 5));

function livery(kit: TubeKit, fine: boolean) {
  const outer = new Lining(kit, HULL, 0);
  for (const along of between([-END, END], [[-DOOR.half, DOOR.half]])) {
    const panes = windowsOf(along, fine);
    const way = Math.sign(along[0] + along[1]);
    outer.cut('left', edged(along, [WAIST - 0.03, EAVES + 0.03]), panes, BLUE);
    if (fine) for (const pane of panes) outer.bead('left', pane, 0.022, GILDED, 3, true);
    const plate = DOOR.out - 0.024;
    const streak = (nose: number, tail: number, y: number, thick: number) => {
      const shape = new THREE.Shape([
        new THREE.Vector2(nose, y + thick),
        new THREE.Vector2(tail, y + thick * 0.3),
        new THREE.Vector2(nose, y - thick),
      ]);
      kit.shape(new THREE.ShapeGeometry(shape).rotateY(-QUARTER), GOLD, [plate, 0, 0], METAL);
    };
    streak(way * 1.24, way * 5.3, 0.5, 0.05);
    streak(way * 1.3, way * 4.2, 0.6, 0.022);
    streak(way * 1.3, way * 4.2, 0.4, 0.022);
    const star = starShape(4).rotateY(-QUARTER);
    kit.shape(star.scale(1, 0.2, 0.2), GOLD, [plate + 0.003, 0.5, way * 1.2], METAL);
    const crest = [plate, 1.5, way * PIERS[1]] as const;
    if (!fine) continue;
    kit.shape(new THREE.CircleGeometry(0.17, 16).rotateY(QUARTER), CRIMSON.colour, [...crest], { gloss: 0.5 });
    kit.shape(
      new THREE.RingGeometry(0.155, 0.186, 20).rotateY(QUARTER),
      GOLD,
      [plate + 0.002, crest[1], crest[2]],
      METAL
    );
    kit.shape(torch().rotateY(QUARTER), GOLD, [plate + 0.004, 1.5, way * PIERS[1]], METAL);
  }
}

function torch() {
  const flame = [
    [-0.036, 0.0],
    [0.036, 0.0],
    [0.046, 0.034],
    [0.02, 0.07],
    [0.006, 0.118],
    [-0.016, 0.076],
    [-0.046, 0.036],
  ] as const;
  const handle = [
    [-0.044, -0.012],
    [-0.016, -0.12],
    [0.016, -0.12],
    [0.044, -0.012],
  ] as const;
  return new THREE.ShapeGeometry(
    [flame, handle].map((line) => new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y))))
  );
}

function shell(kit: TubeKit, fine: boolean) {
  const inner = new Lining(kit, HULL, INSET);
  inner.floor(0, [-END, END], { colour: 0x7a4a2a, ground: 'slats', gloss: 0.5 });
  for (const side of SIDES) {
    const wall = side > 0 ? 'left' : 'right';
    const doorway: Span[] = side > 0 ? [[-DOOR.half, DOOR.half]] : [];
    for (const along of between([-END, END], doorway)) {
      inner.net(wall, along, [0, WAIST], MAHOGANY);
      const panes = windowsOf(along, fine);
      inner.cut(wall, edged(along, [WAIST, EAVES]), panes, CREAM);
      for (const pane of panes) inner.reveal(wall, pane, GILDED, fine ? 0.03 : 0);
      const [middle, long] = [(along[0] + along[1]) / 2, along[1] - along[0]];
      const rail = (y: number, thick: number, colour = GOLD, look: Omit<Paint, 'colour'> = METAL) =>
        kit.box([thick, thick, long], colour, [side * (HALF - thick / 2), y, middle], look);
      rail(WAIST, 0.032);
      rail(0.06, 0.12, 0x2c150c, WOOD);
      if (fine) rail(0.14, 0.014);
    }
    inner.net(wall, [-END, END], cove(fine), CREAM);
    kit.box([0.05, 0.05, END * 2], GOLD, [side * (HALF - 0.025), EAVES + 0.03, 0], METAL);
    kit.glow(new THREE.BoxGeometry(0.03, 0.02, END * 2 - 0.1), 0xffd49a, 1.15, [
      side * (HALF - 0.035),
      EAVES + 0.07,
      0,
    ]);
    if (!fine) continue;
    for (const z of [...every(-5.1, -1.5, 0.9), ...every(1.5, 5.1, 0.9)])
      kit.box([0.012, WAIST - 0.3, 0.014], GOLD, [side * (HALF - 0.004), WAIST / 2 + 0.04, z], METAL);
  }
  inner.net('top', across(fine), [-END, END], NIGHT);
  for (const end of SIDES) {
    const profile = [
      ...[0, ...cove(fine)].map((y) => inner.at('left', 0, y)),
      ...across(fine)
        .slice(across(fine).length / 2)
        .reverse()
        .map((x) => inner.at('top', x, 0)),
    ].map(({ x, y }) => new THREE.Vector2(x, y));
    const whole = [...profile, ...[...profile].reverse().map(({ x, y }) => new THREE.Vector2(-x, y))];
    kit.shape(new THREE.ShapeGeometry(new THREE.Shape(whole)), MAHOGANY.colour, [0, 0, end * END], WOOD);
  }
  for (const z of fine ? [-5.5, -3.36, -1.1, 1.1, 3.36, 5.5] : [-3.36, 0, 3.36]) {
    inner.bead(
      'top',
      across(fine).map((x): [number, number] => [x, z]),
      0.022,
      GILDED,
      3
    );
    for (const wall of ['left', 'right'] as const)
      inner.bead(
        wall,
        cove(fine).map((y): [number, number] => [z, y]),
        0.022,
        GILDED,
        3
      );
  }
  const [jamb, wide] = [(HALF + DOOR.out) / 2 - 0.02, DOOR.out - HALF + 0.06];
  for (const end of SIDES)
    kit.box([wide, DOOR.head, 0.05], GOLD, [jamb, DOOR.head / 2, end * (DOOR.half + 0.02)], METAL);
  kit.box([wide, 0.06, DOOR.half * 2 + 0.09], GOLD, [jamb, DOOR.head + 0.02, 0], METAL);
  kit.box([0.22, 0.014, DOOR.half * 2], 0x9a9da0, [HALF + 0.03, 0.002, 0], { ground: 'tread', gloss: 0.7 });
}

/** Faces -z: `Shell.seat` turns +z out of the hull, and a ceiling is seen from within. */
function starShape(points: number) {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const turn = (i / points) * Math.PI;
    const reach = i % 2 ? (points > 2 ? 0.24 : 0.7) : 1;
    return new THREE.Vector2(Math.sin(turn) * reach, Math.cos(turn) * reach);
  });
  return new THREE.ShapeGeometry(new THREE.Shape(corners)).rotateY(Math.PI);
}

function stars(kit: TubeKit, fine: boolean) {
  const rng = makeRng(75);
  const [large, small] = [starShape(4), starShape(2)];
  for (let i = 0; i < (fine ? 84 : 30); i++) {
    const [a, z] = [(rng() * 2 - 1) * 1.24, (rng() * 2 - 1) * (END - 0.25)];
    const bright = i % 7 === 0;
    const size = bright ? 0.022 + rng() * 0.024 : 0.005 + rng() * 0.006;
    const star = (bright ? large : small).clone().scale(size, size, 1);
    kit.glow(
      star.applyMatrix4(HULL.seat('top', a, z, -INSET - 0.006)),
      i % 4 ? 0xffe9bd : 0xbfd8ff,
      0.8 + rng() * 0.7,
      [0, 0, 0]
    );
  }
}

function furnishings(kit: TubeKit, fine: boolean) {
  const runner = (wide: number, long: number, [x, z]: readonly [number, number], lift: number) => {
    kit.box([wide, 0.012, long], 0x4a1230, [x, lift, z], PLUM);
    for (const side of SIDES) {
      if (long > wide) kit.box([0.03, 0.013, long], GOLD, [x + side * (wide / 2 - 0.05), lift + 0.001, z], METAL);
      else kit.box([wide, 0.013, 0.03], GOLD, [x, lift + 0.001, z + side * (long / 2 - 0.05)], METAL);
    }
  };
  runner(0.96, END * 2 - 0.1, [0.06, 0], 0.003);
  runner(HALF - BAR.x1, 1.2, [(HALF + BAR.x1) / 2, 0], 0.007);
  if (fine)
    for (const side of SIDES)
      for (const [z0, z1] of WINDOWS)
        for (const z of [z0 - 0.02, z1 + 0.02])
          drape(
            kit,
            [side * (HALF - 0.055), EAVES - 0.02, z],
            -side * QUARTER,
            { wide: 0.2, tall: 1.12, tie: 0.62 },
            CRIMSON,
            Math.abs(z) < Math.abs(PIERS[0])
          );
  for (const z of [-3.36, 0, 3.36])
    tieredLamp(kit, [0.06, CEILING - 0.03, z], 0.3, 0xffe2b0, 1.4, fine && z === 0, 0.055);
  for (const [side, z] of [
    [-1, PIERS[0]],
    [1, PIERS[0]],
    [-1, PIERS[1]],
  ] as const) {
    const x = side * (HALF - 0.05);
    kit.box([0.05, 0.3, 0.06], GOLD, [x, 1.5, z], METAL);
    kit.glow(new THREE.CylinderGeometry(0.075, 0.045, 0.16, fine ? 10 : 6, 1, true), 0xffc98a, 1.4, [
      side * (HALF - 0.12),
      1.66,
      z,
    ]);
    kit.shape(
      new THREE.CylinderGeometry(0.047, 0.012, 0.07, fine ? 10 : 6, 1, true),
      GOLD,
      [side * (HALF - 0.12), 1.545, z],
      METAL
    );
  }

  const back = END - 0.05;
  for (const side of SIDES) padding(kit, [side * 0.27, 0.12, -back], 0, 0.5, 1.8, CRIMSON, fine);
  for (const x of [-0.55, 0, 0.55]) kit.box([0.05, 1.98, 0.09], GOLD, [x, 0.99, -back], METAL);
  for (const y of [0.09, 1.96]) kit.box([1.15, 0.06, 0.09], GOLD, [0, y, -back], METAL);
  for (const side of SIDES)
    kit.shape(new THREE.SphereGeometry(0.028, fine ? 10 : 6, 6), GOLD, [side * 0.07, 1.02, -back + 0.1], METAL);
}

function bar(kit: TubeKit, fine: boolean) {
  const { x0, x1, half, high } = BAR;
  const long = half * 2;
  padding(kit, [x1 - 0.06, 0.12, 0], QUARTER, long, high - 0.18, TEAL, fine);
  kit.box([0.08, 0.12, long], GOLD, [x1 - 0.07, 0.06, 0], METAL);
  kit.block(
    [x1 - x0 + 0.06, 0.045, long + 0.06],
    MARBLE,
    [(x0 + x1) / 2 + 0.01, high - 0.022, 0],
    { gloss: 0.9 },
    undefined,
    0.014
  );
  kit.box([0.012, 0.032, long + 0.06], GOLD, [x1 + 0.044, high - 0.024, 0], METAL);
  for (const end of SIDES) {
    kit.box([x1 + HALF, high, 0.04], MAHOGANY.colour, [(x1 - HALF) / 2, high / 2, end * half], WOOD);
    kit.pipe(
      [
        [x1 - 0.03, high, end * (half - 0.03)],
        [x1 - 0.03, 2.4, end * (half - 0.03)],
      ],
      0.018,
      GOLD,
      METAL,
      fine ? 8 : 4
    );
  }
  kit.box([0.07, 0.2, long], CRIMSON.colour, [x1 - 0.03, 2.3, 0], VELVET);
  for (const y of [2.2, 2.41]) kit.box([0.09, 0.022, long], GOLD, [x1 - 0.03, y, 0], METAL);

  const wall = -HALF + 0.02;
  kit.glow(new THREE.PlaneGeometry(long - 0.16, 0.92).rotateY(QUARTER), 0xffb765, 0.62, [wall, 1.56, 0]);
  for (const y of [1.08, 2.04]) kit.box([0.05, 0.04, long - 0.1], GOLD, [wall + 0.01, y, 0], METAL);
  for (const [row, y] of [1.22, 1.62].entries()) {
    kit.box([0.17, 0.016, long - 0.12], GOLD, [wall + 0.08, y, 0], METAL);
    const count = fine ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const hue = [0xc2185b, 0x0f8f7f, 0xe08a1e, 0x5a2f9a, 0x2f6fe0][(i * 2 + row) % 5];
      bottle(kit, [wall + 0.08, y + 0.008, -0.74 + (i * 1.48) / (count - 1)], i + row, hue, fine);
    }
  }
  cake(kit, [-0.55, high, -0.6], [0xe0407e, 0xf0b83c, 0x2fb4a8, 0x8a5fd0], fine, 1.35);
  tableLamp(kit, [-0.56, high, 0.78], 0xffc98a, 1.5, fine, 1.25);
  for (let i = 0; i < (fine ? 2 : 1); i++) coupe(kit, [-0.47 - (i % 2) * 0.09, high, -0.22 + i * 0.1], DRINKS[i], fine);

  guest(kit, GUESTS.steward, SERVING, { at: STEWARD, turn: QUARTER, grain: fine ? 'near' : 'far', dress: 'fine' });
  const tray = inHand(SERVING, STEWARD, QUARTER);
  kit.shape(
    new THREE.CylinderGeometry(0.15, 0.14, 0.014, fine ? 14 : 8),
    GOLD,
    [tray[0], tray[1] + 0.02, tray[2]],
    METAL
  );
  for (const [i, dz] of [-0.06, 0.06].entries())
    coupe(kit, [tray[0], tray[1] + 0.028, tray[2] + dz], DRINKS[i + 1], fine);
}

function cloche(kit: TubeKit, [x, y, z]: Spot, fine: boolean) {
  const sides = fine ? 10 : 8;
  kit.shape(new THREE.CylinderGeometry(0.15, 0.13, 0.012, sides), 0xc9ced2, [x, y + 0.008, z], METAL);
  const dome = new THREE.SphereGeometry(0.12, sides, fine ? 3 : 2, 0, Math.PI * 2, 0, QUARTER);
  kit.shape(dome, 0xd4d9dc, [x, y + 0.014, z], METAL);
  kit.shape(new THREE.OctahedronGeometry(0.02), GOLD, [x, y + 0.15, z], METAL);
}

export const DINERS = {
  bachelor: { ...GUESTS.bachelor, skin: 0x9c6a4a, hair: 0xe0783a, coat: 0x2f7a5c, legs: 0x2a2f45 },
  critic: { ...GUESTS.critic, skin: 0xe9c3a2, hair: 0x9ad0ea, coat: 0x8f2f63, legs: 0x8f2f63 },
  dandy: { ...GUESTS.dandy, skin: 0xe6b996, hair: 0xf2b531, coat: 0x2f62b0, legs: 0x1d2440, trim: 0x1d2440 },
} as const;

function dinner(kit: TubeKit, fine: boolean) {
  for (const [i, chair] of DINING.entries())
    tubChair(kit, [chair.x, 0, chair.z], chair.turn, i % 4 < 2 ? { ...VELVET, colour: 0x24508f } : CRIMSON, fine);
  for (const [i, { x: side, z }] of DINNERS.entries()) {
    const x = side * TABLE.x;
    const y = TABLE.high;
    roundTable(kit, [x, 0, z], TABLE.radius, y, CHINA, fine, LINEN);
    tableLamp(kit, [x + side * 0.16, y, z], 0xffc98a, 1.5, fine && z === NEAR, 1.1);
    if (i === 3) cake(kit, [x - side * 0.06, y, z - 0.08], [0x7a4fc4, 0xf0b83c, 0xe0407e], fine, 0.95);
    else if (fine || i === 1) cloche(kit, [x - side * 0.08, y, z - 0.04], fine);
  }
  if (!fine) return;
  for (const [who, chair, glance, drink] of [
    ['bachelor', BACHELOR, 0.3, 1],
    ['critic', CRITIC, -0.3, 2],
  ] as const) {
    const [at, pose]: [Spot, ReturnType<typeof toasting>] = [[chair.x, 0, chair.z], toasting(0.43, { glance })];
    guest(kit, DINERS[who], pose, { at, turn: chair.turn, grain: 'near' });
    coupe(kit, inHand(pose, at, chair.turn), DRINKS[drink], fine);
  }
}

function lounge(kit: TubeKit, fine: boolean) {
  const { z0, z1, back } = SOFA;
  banquette(kit, [back, 0, (z0 + z1) / 2], QUARTER, z1 - z0, TEAL, fine);
  const pose = toasting(0.43, { glance: 0.45, nod: -0.05 });
  if (fine) {
    guest(kit, DINERS.dandy, pose, { at: DANDY, turn: QUARTER, grain: 'near' });
    coupe(kit, inHand(pose, DANDY, QUARTER), DRINKS[3], fine);
  }
  roundTable(kit, SWEETS, 0.19, 0.5, MARBLE, fine);
  cake(kit, [SWEETS[0], 0.5, SWEETS[2]], [0x2fb4a8, 0xf4eee0], fine, 0.72);
  for (const { x, z, turn } of LOUNGE) tubChair(kit, [x, 0, z], turn, { ...VELVET, colour: 0xd9842a }, fine);
  roundTable(kit, COFFEE, 0.23, 0.62, MARBLE, fine);
  tableLamp(kit, [COFFEE[0] + 0.07, 0.62, COFFEE[2]], 0xffc98a, 1.5, fine);
  coupe(kit, [COFFEE[0] - 0.08, 0.62, COFFEE[2] + 0.08], DRINKS[1], fine);
  rosesInUrn(kit, URN, ROSES, fine);
}

function piano(kit: TubeKit, fine: boolean) {
  const { wall, treble, keys, tail, top, deep } = PIANO;
  const plan = () => {
    const line = new THREE.Shape();
    line.moveTo(wall, keys);
    line.lineTo(treble, keys);
    line.lineTo(treble, keys - 0.24);
    line.bezierCurveTo(treble, keys - 0.72, -0.62, keys - 0.6, -0.68, tail + 0.28);
    line.bezierCurveTo(-0.7, tail + 0.06, -0.84, tail, -0.98, tail);
    line.bezierCurveTo(-1.14, tail, wall, tail + 0.06, wall, tail + 0.2);
    return line;
  };
  const curveSegments = fine ? 5 : 3;
  const lying = (depth: number) =>
    new THREE.ExtrudeGeometry(plan(), { depth, bevelEnabled: false, curveSegments }).rotateX(QUARTER);
  const lacquer = { gloss: 0.95 };
  kit.shape(lying(deep), IVORY, [0, top, 0], lacquer);
  const harp = new THREE.ShapeGeometry(plan(), curveSegments).rotateX(QUARTER);
  const [cx, cz] = [(wall + treble) / 2 - 0.12, (keys + tail) / 2];
  kit.shape(harp.translate(-cx, 0, -cz).scale(0.92, 1, 0.92), GOLD, [cx, top + 0.004, cz], METAL);
  for (let i = 0; i < (fine ? 9 : 0); i++) {
    const [x, short] = [wall + 0.13 + i * 0.1, i * 0.085];
    kit.box([0.006, 0.004, 1.0 - short], 0x3a2a18, [x, top + 0.012, keys - 0.14 - (1.0 - short) / 2], METAL);
  }
  const lean = 0.6;
  const lid = lying(0.022).translate(-wall, 0.022, 0).rotateZ(lean);
  kit.shape(lid, IVORY, [wall, top + 0.012, 0], lacquer);
  kit.pipe(
    [
      [-0.42, top, 4.1],
      [-0.52, top + 0.47, 4.1],
    ],
    0.009,
    GOLD,
    METAL,
    5
  );

  const middle = (wall + treble) / 2;
  kit.box([treble - wall, 0.1, 0.24], IVORY, [middle, 0.72, keys + 0.12], lacquer);
  kit.box([treble - wall - 0.06, 0.13, 0.02], IVORY, [middle, 0.86, keys + 0.012], lacquer);
  for (const x of [wall + 0.02, treble - 0.02]) kit.box([0.04, 0.14, 0.24], IVORY, [x, 0.8, keys + 0.12], lacquer);
  kit.box([treble - wall, 0.014, 0.014], GOLD, [middle, 0.68, keys + 0.24], METAL);
  for (const [x, z] of [
    [wall + 0.14, keys - 0.1],
    [treble - 0.12, keys - 0.1],
    [-0.96, tail + 0.24],
  ])
    kit.shape(new THREE.CylinderGeometry(0.045, 0.024, 0.72, fine ? 8 : 5, 1, true), GOLD, [x, 0.36, z], METAL);

  const [x, , z] = MAESTRO;
  kit.shape(new THREE.CylinderGeometry(0.19, 0.18, 0.09, fine ? 16 : 8), CRIMSON.colour, [x, 0.45, z], VELVET);
  kit.shape(new THREE.CylinderGeometry(0.03, 0.12, 0.41, fine ? 10 : 6, 1, true), GOLD, [x, 0.205, z], METAL);
  if (!fine) return;
  const over = { twist: -1.45, curl: 0.42, elbow: [0.8, -0.6, -0.3] } as const;
  const playing = seated(0.49, {
    hands: [
      [0.21, 0.864, 0.29],
      [-0.25, 0.862, 0.285],
    ],
    holds: [over, { ...over, curl: 0.3, elbow: [-0.8, -0.6, -0.3] }],
    nod: 0.12,
    glance: -0.4,
  });
  guest(kit, GUESTS.maestro, playing, { at: MAESTRO, turn: Math.PI, grain: 'near' });
}

const CASE = { z: PIERS[1], y: 1.32, wide: 0.42, tall: 0.42 };

function emergency(kit: TubeKit) {
  const { z, y, wide, tall } = CASE;
  const x = HALF - 0.01;
  kit.box([0.03, tall, wide], 0x8c1528, [x, y + tall / 2, z], { gloss: 0.5 });
  for (const up of [0, tall]) kit.box([0.24, 0.03, wide + 0.03], GOLD, [x - 0.1, y + up, z], METAL);
  for (const end of SIDES) kit.box([0.24, tall, 0.025], GOLD, [x - 0.1, y + tall / 2, z + (end * wide) / 2], METAL);
  cake(kit, [x - 0.115, y + 0.015, z], [0xe0407e, 0xf4eee0, 0xf0b83c], false, 0.8);
}

const SCREEN: Spot = [0.42, 1.2, END - 0.07];

const hang = (name: RidePrint, [x, y, z]: Spot, turn: number, lean = 0, size = 1) =>
  ridePrints.printSheet(name).scale(size, size, 1).rotateX(lean).rotateY(turn).translate(x, y, z);

const signs = () => [
  hang('sleeping', [0, 2.14, -END + 0.03], 0),
  hang('dining', [0.42, 1.0, END - 0.03], Math.PI),
  ridePrints
    .printSheet('graceful')
    .rotateY(Math.PI)
    .applyMatrix4(HULL.seat('left', 0, 2.24, -INSET - 0.012)),
  hang('wave', [HALF - 0.008, 1.48, 1.13], -QUARTER, 0, 0.72),
  hang('cake', [HALF - 0.008, 1.48, -1.13], -QUARTER, 0, 0.72),
  hang('emergency', [HALF - 0.012, CASE.y - 0.17, CASE.z], -QUARTER),
  hang('drinks', [BAR.x1 - 0.06, BAR.high + 0.14, 0.52], QUARTER + 0.25, -0.12, 0.66),
  ridePrints
    .printSheet('keys')
    .rotateX(-QUARTER)
    .rotateY(Math.PI)
    .translate((PIANO.wall + PIANO.treble) / 2, 0.775, PIANO.keys + 0.1),
];

const PASSING = { x: 1.76, y: 1.5, gap: 5.588 };
const passing = SIDES.map((side) => ({
  at: [side * PASSING.x, PASSING.y] as const,
  gap: PASSING.gap,
  first: side > 0 ? 0 : PASSING.gap / 2,
  span: [-40, 40] as const,
  colour: 0xffc27c,
  power: 0.5,
  reach: 1.1,
}));
/** Must match the platform's lamps in tube-train.ts, which light the panels around it. */
const platformLight = () =>
  tubeLight(
    [{ at: [2.85, 3.05], gap: 2.4, first: 1.2, span: [-18, 18], colour: 0xffe2b8, power: 1.5, reach: 1.9 }],
    0x3a352d,
    [0, 100, 1]
  );
const carLight = () =>
  tubeLight(
    [
      { at: [0.06, 2.24], gap: 0, first: 0, span: [-END + 0.4, END - 0.4], colour: 0xffdcaa, power: 1.25, reach: 1.12 },
      { at: [-0.8, 1.5], gap: 0.001, first: 0, span: [-0.001, 0], colour: 0xffb765, power: 0.2, reach: 0.8 },
      ...passing,
    ],
    0x7a654c,
    [0, 100, 1]
  );

const diningInterior: Interior = {
  key: 'tribute-diner',
  reach: 9,
  print: { picture: ridePrints.picture, gloss: 0.4 },
  parts: [
    {
      light: carLight,
      outside: [2, 3],
      build: (kit, fine) => {
        shell(kit, fine);
        stars(kit, fine);
        furnishings(kit, fine);
        bar(kit, fine);
        emergency(kit);
      },
      prints: signs,
    },
    {
      light: carLight,
      outside: [2, 3],
      build: (kit, fine) => {
        dinner(kit, fine);
        lounge(kit, fine);
        piano(kit, fine);
      },
    },
    { light: platformLight, build: livery },
    {
      light: () => tubeLight([], 0xffffff, [0, 100, 1]),
      build: (kit) => {
        const [x, y, z] = SCREEN;
        kit.box([1.56, 0.9, 0.03], 0x1c120c, [x, y + 0.42, z + 0.03], { gloss: 0.4 });
        for (const up of [-0.02, 0.86]) kit.box([1.6, 0.045, 0.07], GOLD, [x, y + up, z + 0.02], METAL);
        for (const side of SIDES) kit.box([0.045, 0.92, 0.07], GOLD, [x + side * 0.775, y + 0.42, z + 0.02], METAL);
      },
      prints: () => [hang('express', [SCREEN[0], SCREEN[1] + 0.42, SCREEN[2]], Math.PI)],
    },
  ],
};

export const DINING_CAR: Carriage = { interior: diningInterior, room: DINING_ROOM };
