import * as THREE from 'three';
import type { Interior } from '../interior';
import { METAL, overVault, type Paint, SITTING, WOOD } from '../saloon-kit';
import type { Spot, TubeKit } from '../tube-light';
import { tubeLight } from '../tube-light';
import { block, type Room } from '../vehicle-kit';
import { every } from '../vehicle-shell';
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
  lidOf,
  padding,
  roundTable,
  tableLamp,
  taken,
  tieredLamp,
  tubChair,
  VELVET,
  velvetRope,
} from './room-finery';
import { GUESTS, inHand, SERVING, steering, toasting } from './room-guests';
import { edged, Lining } from './room-lining';
import { type RidePrint, ridePrints } from './room-prints';
import {
  AWNING,
  DECK,
  DOOR,
  FLOOR,
  FRONT,
  HULL,
  HULL_TOP,
  REAR,
  SIDE_PANES,
  STEPS,
  STERN,
  windowsOf,
} from './room-skimmer-plan';

const SIDES = [1, -1] as const;
const wallOf = (side: number) => (side > 0 ? 'left' : 'right');

const INNER = REAR + 0.06;
const FOOT_OF_STEPS = -2.02;
const HALF_STEP = (DECK + FLOOR) / 2;
const BRIDGE = 1.98;
const DASH = 3.12;
const DESK = 1.62;

const BAR = { x0: 0.44, x1: 0.68, z0: -1.94, z1: -0.72, deep: 0.22, high: 1.04 };
const SOFA = { x: -1.06, z0: -1.9, z1: -0.42, front: -0.5 };
const CHAIRS = [
  { x: 0.72, z: -0.2, turn: 0 },
  { x: 0.72, z: 1.2, turn: Math.PI },
  { x: -0.72, z: 0.1, turn: 0 },
  { x: -0.72, z: 1.5, turn: Math.PI },
] as const;
const TABLES = [
  { x: 0.8, z: 0.5 },
  { x: -0.8, z: 0.8 },
] as const;
const TABLE = { radius: 0.23, high: 0.68 };
const STEWARD: Spot = [0.9, FLOOR, -1.42];
const CAPTAIN: Spot = [0.42, FLOOR, 2.6];
const COUNTESS: Spot = [SOFA.x + 0.27, FLOOR, -1.55];

const cheeks = every(2.1, 3.3, 0.4).flatMap((z) => {
  const half = HULL.at('left', z + 0.4, 1.6).x - 0.1;
  return SIDES.map((side) => block(side * half, 0, z, side * 1.5, HULL_TOP, z + 0.4));
});

export const SKIMMER_ROOM: Room = {
  bounds: block(-1.3, -0.3, STEPS[2].z0, 1.3, 4.6, FRONT),
  solids: [
    block(-1.3, 0, FOOT_OF_STEPS, 1.3, FLOOR, FRONT),
    block(-1.3, 0, INNER, 1.3, HALF_STEP, FOOT_OF_STEPS),
    block(-1.3, 0, STERN.gate, 1.3, DECK, INNER),
    ...STEPS.map(({ y, z0, z1 }) => block(-STERN.gap - 0.05, 0, z0, STERN.gap + 0.05, y, z1)),
    ...SIDES.flatMap((side) => [
      block(side * 1.0, 0, STERN.edge - 0.1, side * 1.4, 2.72, REAR),
      block(side * STERN.gap, 0, STERN.edge - 0.1, side * 1.4, 2.72, STERN.edge + 0.12),
      block(side * STERN.gap, 0, STERN.edge - 0.1, side * (STERN.gap + 0.06), 2.72, STERN.gate),
      block(side * 1.08, 0, REAR, side * 1.5, HULL_TOP, 2.1),
      block(side * 0.42, FLOOR, BRIDGE - 0.05, side * 1.2, FLOOR + 0.95, BRIDGE + 0.05),
    ]),
    ...cheeks,
    block(-1.3, 0, REAR - 0.08, DOOR.from, HULL_TOP, INNER + 0.02),
    block(DOOR.to, 0, REAR - 0.08, 1.3, HULL_TOP, INNER + 0.02),
    block(DOOR.from, DOOR.head, REAR - 0.08, DOOR.to, HULL_TOP, INNER + 0.02),
    block(-1.3, 2.9, INNER, 1.3, HULL_TOP, FRONT),
    ...overVault(
      [1.3, 0.7, -0.7, -1.3].map((x) => [x, AWNING.y - 0.06 - AWNING.sag * Math.min(1, (x / 1.16) ** 2)]),
      [STERN.edge - 0.05, REAR],
      HULL_TOP
    ),
    block(-1.3, AWNING.lamps - 0.06, STERN.edge - 0.05, 1.3, HULL_TOP, STERN.edge + 0.03),
    block(-1.3, 0, DASH, 1.3, 1.7, FRONT),
    block(BAR.x0, 0, BAR.z0 - 0.4, 1.3, FLOOR + BAR.high, BAR.z1),
    block(STEWARD[0] - 0.24, 0, STEWARD[2] - 0.3, 1.3, FLOOR + 1.8, STEWARD[2] + 0.3),
    block(-1.3, 0, SOFA.z0 - 0.15, DOOR.from - 0.02, FLOOR + 0.95, SOFA.z0),
    block(-1.3, FLOOR, SOFA.z0, SOFA.x + 0.08, FLOOR + 0.95, SOFA.z1),
    block(-1.3, FLOOR, COUNTESS[2] - 0.32, SOFA.front - 0.1, FLOOR + 1.4, COUNTESS[2] + 0.3),
    ...CHAIRS.map((chair) => backOf(chair, FLOOR)),
    taken(CHAIRS[0], FLOOR),
    ...TABLES.map(({ x, z }) =>
      block(x - TABLE.radius, FLOOR, z - TABLE.radius, x + TABLE.radius, FLOOR + TABLE.high, z + TABLE.radius)
    ),
    block(CAPTAIN[0] - 0.24, FLOOR, CAPTAIN[2] - 0.2, 1.3, FLOOR + 1.8, DASH),
  ],
  seats: [
    ...[1, 2, 3].map((i) => lidOf(CHAIRS[i], FLOOR)),
    block(SOFA.x, FLOOR, COUNTESS[2] + 0.3, SOFA.front + 0.05, FLOOR + SITTING, SOFA.z1),
  ],
  gates: [
    block(-STERN.gap - 0.1, 0, STERN.gate - 0.04, STERN.gap + 0.1, 2.72, STERN.gate + 0.04),
    block(-STERN.gap - 0.05, 0, STEPS[2].z0, STERN.gap + 0.05, 2.72, STERN.gate - 0.04),
  ],
  gait: 'air',
};

const LACQUER: Paint = { colour: 0x174c3e, gloss: 0.62 };
const PANEL: Paint = { colour: 0xe9d9b2, gloss: 0.42 };
const ROOF: Paint = { colour: 0xf3e7c8, gloss: 0.3 };
const GILDED: Paint = { colour: GOLD, ...METAL };
const RASPBERRY: Paint = { colour: 0xb3245a, ...VELVET };
const TEAL: Paint = { colour: 0x1c7f79, ...VELVET };
const SAFFRON: Paint = { colour: 0xd9842a, ...VELVET };
const WALNUT = 0x5f3820;
const MARBLE = 0xf1ece0;
const [WAIST, EAVES] = [1.52, 2.64];
const DRINKS = [0xff4f9a, 0x37e0c8, 0xffc23c, 0xb96bff];

const along = [REAR, -2.2, -2.08, -1.97, -1.17, -0.37, 0.43, 1.23, 2.03, 2.4, 2.75, 3.1, 3.4, 3.7, 3.9, FRONT];
const alongPlain = [REAR, -1.97, -0.37, 1.23, 2.03, 3.1, 3.7, FRONT];
const mirrored = (xs: readonly number[]) => [...xs.map((x) => -x), 0, ...[...xs].reverse()];
const [SCREEN, CORNER] = [0.97, 1.18];

function shell(kit: TubeKit, fine: boolean) {
  const lining = new Lining(kit, HULL);
  const { sides, nose, screens } = windowsOf(fine ? 3 : 2);
  const zs = fine ? along : alongPlain;
  const up = fine ? [WAIST, 1.78, 2.05, 2.35, EAVES] : [WAIST, 2.05, EAVES];
  const cove = fine ? [EAVES, 2.74, 2.87, HULL_TOP] : [EAVES, 2.8, HULL_TOP];
  const across = mirrored(fine ? [CORNER, 1.08, SCREEN, 0.68, 0.34] : [CORNER, SCREEN, 0.68]);
  const trim = fine ? 0.024 : 0;
  lining.floor(FLOOR, zs, { colour: 0x8a5a34, ground: 'slats', gloss: 0.4 });
  for (const side of SIDES) {
    const wall = wallOf(side);
    lining.net(wall, zs, [FLOOR, WAIST], LACQUER);
    lining.net(wall, fine ? [REAR, -2.2, -2.08, -1.97] : [REAR, -1.97], [WAIST, EAVES], PANEL);
    for (const [i, [from, to]] of SIDE_PANES.entries()) {
      lining.cut(wall, edged([from - 0.07, to + 0.07], [WAIST, EAVES], [], i === 4 ? up : []), [sides[i]], PANEL);
      lining.reveal(wall, sides[i], GILDED, trim);
    }
    lining.cut(wall, edged([2.03, 3.1], [WAIST, EAVES], zs, up), [nose], PANEL);
    lining.reveal(wall, nose, GILDED, trim);
    lining.net(
      wall,
      zs.filter((z) => z >= 3.1),
      up,
      PANEL
    );
    lining.net(wall, zs, cove, ROOF);
    const line = (y: number) => zs.map((z): [number, number] => [z, y]);
    lining.bead(wall, line(WAIST), 0.018, GILDED);
    lining.bead(wall, line(EAVES), 0.013, GILDED);
    if (!fine) continue;
    lining.bead(wall, line(FLOOR + 0.12), 0.012, GILDED);
    for (const z of [-0.37, 0.43, 1.23])
      lining.bead(
        wall,
        cove.map((y): [number, number] => [z, y]),
        0.012,
        GILDED
      );
  }
  lining.net('top', across, zs, ROOF);
  if (fine)
    for (const z of [-0.37, 0.43, 1.23])
      lining.bead(
        'top',
        across.map((x): [number, number] => [x, z]),
        0.012,
        GILDED
      );

  const behind = (from: number, to: number) => [from, ...across.filter((x) => x > from && x < to), to];
  const [left, right] = [behind(-CORNER, DOOR.from), behind(DOOR.to, CORNER)];
  lining.net('rear', left, [FLOOR, WAIST], LACQUER);
  lining.net('rear', left, [WAIST, ...cove], PANEL);
  lining.net('rear', right, [FLOOR, WAIST, ...cove], PANEL);
  lining.net('rear', behind(DOOR.from, DOOR.to), [DOOR.head, 2.85, HULL_TOP], PANEL);
  lining.bead(
    'rear',
    [
      [DOOR.from, FLOOR],
      [DOOR.from, 1.6],
      [DOOR.from, DOOR.head],
      [(DOOR.from + DOOR.to) / 2, DOOR.head],
      [DOOR.to, DOOR.head],
      [DOOR.to, 1.6],
      [DOOR.to, FLOOR],
    ],
    0.022,
    GILDED,
    fine ? 6 : 4
  );

  lining.net('front', across, [FLOOR, WAIST], LACQUER);
  for (const [i, side] of [-1, 1].entries()) {
    const [from, to] = side < 0 ? [-SCREEN, 0] : [0, SCREEN];
    lining.cut('front', edged([from, to], [WAIST, EAVES], across, up), [screens[i]], LACQUER);
    lining.reveal('front', screens[i], GILDED, trim);
    lining.net(
      'front',
      across.filter((x) => x * side >= SCREEN),
      up,
      PANEL
    );
    lining.bead(
      'front',
      up.map((y): [number, number] => [side * SCREEN, y]),
      0.013,
      GILDED
    );
  }
  lining.net('front', across, cove, ROOF);
  lining.bead(
    'front',
    across.map((x): [number, number] => [x, EAVES]),
    0.013,
    GILDED
  );
  const wood: Paint = { colour: WALNUT, ...WOOD };
  lining.floor(DESK, [DASH - 0.03, 3.4, 3.7, 3.9, FRONT], wood, across);
}

function entry(kit: TubeKit, fine: boolean) {
  const [middle, wide] = [(DOOR.from + DOOR.to) / 2, DOOR.to - DOOR.from + 0.04];
  const plum = { ground: 'moquette', gloss: 0.05 } as const;
  for (const [y, z0, z1] of [
    [DECK, REAR - 0.03, INNER],
    [HALF_STEP, INNER, FOOT_OF_STEPS],
  ]) {
    kit.box([wide, 0.02, z1 - z0], 0x3f1638, [middle, y - 0.006, (z0 + z1) / 2], plum);
    kit.box([wide, 0.18, 0.02], WALNUT, [middle, y - 0.09, z1 - 0.004], WOOD);
    kit.box([wide, 0.022, 0.024], GOLD, [middle, y - 0.004, z1 + 0.004], METAL);
  }
  kit.box([0.84, 0.014, 4.9], 0x3f1638, [-0.03, FLOOR + 0.004, 0.42], plum);
  for (const x of [-0.45, 0.39]) kit.box([0.03, 0.016, 4.9], GOLD, [x, FLOOR + 0.004, 0.42], METAL);
  if (!fine) return;
  for (const side of [DOOR.from + 0.03, DOOR.to - 0.03])
    kit.pipe(
      [
        [side, DECK + 0.92, REAR + 0.02],
        [side, DECK + 0.86, INNER + 0.1],
        [side, FLOOR + 0.92, FOOT_OF_STEPS + 0.05],
        [side, FLOOR + 0.02, FOOT_OF_STEPS + 0.06],
      ],
      0.014,
      GOLD,
      METAL,
      6,
      2
    );
}

function bar(kit: TubeKit, fine: boolean) {
  const { x0, x1, z0, z1, deep, high } = BAR;
  const top = FLOOR + high;
  const [middle, long] = [(z0 + z1) / 2, z1 - z0];
  padding(kit, [x0 + 0.06, FLOOR + 0.1, middle], -Math.PI / 2, long, high - 0.16, RASPBERRY, fine);
  kit.box([0.08, 0.12, long], GOLD, [x0 + 0.07, FLOOR + 0.05, middle], METAL);
  kit.block(
    [x1 - x0 + 0.05, 0.04, long + 0.03],
    MARBLE,
    [(x0 + x1) / 2, top - 0.02, middle],
    { gloss: 0.9 },
    undefined,
    0.012
  );
  kit.box([0.012, 0.03, long + 0.03], GOLD, [x0 - 0.028, top - 0.022, middle], METAL);
  const end = z1 - deep / 2;
  padding(kit, [(x0 + 1.08) / 2, FLOOR + 0.1, z1 - 0.05], 0, 1.08 - x0, high - 0.16, RASPBERRY, fine);
  kit.block([1.1 - x1, 0.04, deep], MARBLE, [(x1 + 1.1) / 2, top - 0.02, end], { gloss: 0.9 }, undefined, 0.012);
  kit.pipe(
    [
      [x0 - 0.06, FLOOR + 0.2, z0 + 0.05],
      [x0 - 0.06, FLOOR + 0.2, z1 - 0.02],
    ],
    0.016,
    GOLD,
    METAL,
    8
  );
  cake(kit, [0.86, top, end], [0xe0407e, 0xf0b83c, 0x2fb4a8], fine);
  const glasses = fine ? 3 : 2;
  for (let i = 0; i < glasses; i++) coupe(kit, [x0 + 0.1 + (i % 2) * 0.09, top, -1.02 - i * 0.11], DRINKS[i], fine);
  tableLamp(kit, [0.56, top, z0 + 0.12], 0xffc98a, 1.5, fine, 1.15);

  const [from, to, face] = [DOOR.to + 0.1, 1.04, INNER + 0.03];
  kit.glow(new THREE.PlaneGeometry(to - from, 0.86), 0xffb765, 0.62, [(from + to) / 2, 2.14, face]);
  kit.box([to - from + 0.05, 0.05, 0.05], GOLD, [(from + to) / 2, 2.59, face + 0.01], METAL);
  for (const [row, y] of [1.72, 2.04, 2.34].entries()) {
    kit.box([to - from + 0.04, 0.016, 0.17], GOLD, [(from + to) / 2, y, face + 0.08], METAL);
    const count = fine ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const hue = [0xc2185b, 0x0f8f7f, 0xe08a1e, 0x5a2f9a, 0x2f6fe0][(i * 2 + row) % 5];
      bottle(kit, [from + 0.07 + (i * (to - from - 0.14)) / (count - 1), y + 0.008, face + 0.08], i + row, hue, fine);
    }
  }
}

function lounge(kit: TubeKit, fine: boolean) {
  const { x, z0, z1 } = SOFA;
  banquette(kit, [x, FLOOR, (z0 + z1) / 2], Math.PI / 2, z1 - z0, TEAL, fine);
  for (const [i, { x: at, z, turn }] of CHAIRS.entries())
    tubChair(kit, [at, FLOOR, z], turn, i % 3 ? SAFFRON : RASPBERRY, fine);
  for (const [i, { x: at, z }] of TABLES.entries()) {
    const top = FLOOR + TABLE.high;
    roundTable(kit, [at, FLOOR, z], TABLE.radius, TABLE.high, MARBLE, fine);
    const wall = Math.sign(at) * 0.09;
    tableLamp(kit, [at + wall, top, z], 0xffc98a, 1.35, fine);
    if (i) cake(kit, [at - wall, top, z - 0.06], [0x7a4fc4, 0xf4eee0], fine, 0.62);
    else coupe(kit, [at - wall, top, z + 0.12], DRINKS[2], fine);
  }
  for (const side of SIDES)
    for (const z of [-1.17, -0.37, 0.43, 1.23]) {
      const spot = HULL.at(wallOf(side), z, 2.2, -0.09);
      drape(
        kit,
        [spot.x, EAVES - 0.04, z],
        (-side * Math.PI) / 2,
        { wide: 0.24, tall: 1.06, tie: 0.68 },
        SAFFRON,
        fine
      );
    }
  for (const z of [-1.3, 0, 1.3]) tieredLamp(kit, [0, 2.96, z], 0.24, 0xffe2b0, 1.5, fine);

  const seatHigh = 0.43;
  const grain = fine ? 'near' : 'far';
  const proud = toasting(seatHigh, { nod: -0.06, glance: 0.5 });
  guest(kit, GUESTS.countess, proud, { at: COUNTESS, turn: Math.PI / 2, grain });
  coupe(kit, inHand(proud, COUNTESS, Math.PI / 2), DRINKS[0], fine);
  const [first] = CHAIRS;
  const bored = toasting(seatHigh, { nod: 0.05, glance: -0.45 });
  const dandy: Spot = [first.x, FLOOR, first.z];
  guest(kit, GUESTS.dandy, bored, { at: dandy, grain });
  coupe(kit, inHand(bored, dandy), DRINKS[1], fine);

  const turn = -1.95;
  guest(kit, GUESTS.steward, SERVING, { at: STEWARD, turn, grain, dress: 'fine' });
  const tray = inHand(SERVING, STEWARD, turn);
  kit.shape(
    new THREE.CylinderGeometry(0.15, 0.14, 0.014, fine ? 20 : 8),
    GOLD,
    [tray[0], tray[1] + 0.02, tray[2]],
    METAL
  );
  for (const [i, dx] of [-0.06, 0.06].entries())
    coupe(kit, [tray[0] + dx, tray[1] + 0.028, tray[2] + dx * 0.5], DRINKS[i + 2], fine);
}

const HELM = { at: [0, 1.12, DASH - 0.13 - CAPTAIN[2]], radius: 0.25, thick: 0.019, tilt: -0.3 } as const;

function helm(kit: TubeKit, at: Spot, fine: boolean) {
  const [x, y, z] = at;
  const { radius, thick, tilt } = HELM;
  const place = new THREE.Matrix4().makeRotationX(tilt).setPosition(x, y, z);
  const put = (geometry: THREE.BufferGeometry, colour: number, look: Omit<Paint, 'colour'>) =>
    kit.shape(geometry.applyMatrix4(place), colour, [0, 0, 0], look);
  put(new THREE.TorusGeometry(radius, thick, fine ? 5 : 4, fine ? 20 : 12), WALNUT, WOOD);
  put(new THREE.TorusGeometry(0.17, 0.008, 3, fine ? 16 : 10), GOLD, METAL);
  put(new THREE.SphereGeometry(0.045, 8, 5), GOLD, METAL);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.CylinderGeometry(0.009, 0.013, 0.3, 4, 1, true)
      .translate(0, 0.17, 0)
      .rotateZ((i * Math.PI) / 4);
    put(spoke, WALNUT, WOOD);
  }
  kit.pipe(
    [
      [x, y, z + 0.02],
      [x, y - 0.12, z + 0.16],
      [x, y - 0.4, z + 0.2],
    ],
    0.03,
    GOLD,
    METAL,
    8,
    3
  );
}

function bridge(kit: TubeKit, fine: boolean) {
  for (const side of SIDES)
    velvetRope(kit, [side * 0.44, FLOOR, BRIDGE], [side * 1.04, FLOOR, BRIDGE], RASPBERRY.colour, fine);
  kit.box([1.9, 0.045, 0.03], WALNUT, [0, DESK - 0.022, DASH - 0.03], WOOD);
  kit.box([1.9, 0.014, 0.034], GOLD, [0, DESK - 0.05, DASH - 0.032], METAL);
  kit.box([1.9, 0.97, 0.04], LACQUER.colour, [0, FLOOR + 0.48, DASH + 0.06], { gloss: LACQUER.gloss });
  for (const x of [-0.86, 0.06]) kit.box([0.014, 0.9, 0.02], GOLD, [x, FLOOR + 0.48, DASH + 0.035], METAL);
  helm(kit, [CAPTAIN[0], FLOOR + HELM.at[1], CAPTAIN[2] + HELM.at[2]], fine);
  guest(kit, GUESTS.captain, steering(HELM), { at: CAPTAIN, grain: fine ? 'near' : 'far', dress: 'fine' });
  const [knob, lever] = [0.024, 0.16];
  for (const [i, x] of [-0.78, -0.7, -0.62].entries()) {
    kit.pipe(
      [
        [x, DESK, DASH + 0.12],
        [x, DESK + lever, DASH + 0.08 + i * 0.03],
      ],
      0.008,
      GOLD,
      METAL
    );
    kit.shape(
      new THREE.SphereGeometry(knob, 7, 5),
      [0xd9573a, 0xf4eee0, 0xf0a32e][i],
      [x, DESK + 0.01 + lever, DASH + 0.08 + i * 0.03],
      {
        gloss: 0.9,
      }
    );
  }
  const pot: Spot = [0.02, DESK, DASH + 0.24];
  kit.shape(new THREE.CylinderGeometry(0.055, 0.038, 0.08, fine ? 12 : 6), CHINA, [pot[0], pot[1] + 0.04, pot[2]], {
    gloss: 0.8,
  });
  for (let i = 0; i < (fine ? 9 : 4); i++) {
    const [turn, reach] = [i * 2.4, 0.02 + (i % 3) * 0.018];
    kit.shape(
      new THREE.IcosahedronGeometry(0.027, 0),
      i % 2 ? 0xf7f3ea : 0xf2b9c8,
      [pot[0] + Math.cos(turn) * reach, pot[1] + 0.1 + (i % 2) * 0.025, pot[2] + Math.sin(turn) * reach],
      { gloss: 0.1 }
    );
  }
  tieredLamp(kit, [0, 2.88, 2.5], 0.16, 0xffe2b0, 1.2, false);
}

function hung(level: 'saloon' | 'screens'): THREE.BufferGeometry[] {
  const hang = (name: RidePrint, [x, y, z]: Spot, turn: number, lean = 0, size = 1) => {
    const sheet = ridePrints.printSheet(name).scale(size, size, 1).rotateX(lean).rotateY(turn);
    return sheet.translate(x, y, z);
  };
  if (level === 'screens') return [hang('tonight', [0, 2.7, BRIDGE - 0.032], Math.PI)];
  return [
    hang('next', [(DOOR.from + DOOR.to) / 2, 2.85, INNER + 0.06], 0, 0.12, 0.82),
    hang('dials', [-0.4, 1.4, DASH + 0.034], Math.PI),
    hang('drinks', [BAR.x0 + 0.13, FLOOR + BAR.high + 0.14, -1.66], -Math.PI / 2 - 0.5, -0.08, 0.66),
    hang('clap', [-0.93, 1.95, INNER + 0.035], 0),
  ];
}

const lamp = { colour: 0xffdcaa, power: 1.15, reach: 1 };
const passing = [1, -1].map((side) => ({
  at: [side * 2.6, 2.2] as const,
  gap: 17,
  first: 0,
  span: [-40, 40] as const,
  colour: 0xffb868,
  power: 0.5,
  reach: 1.7,
}));

export const skimmerInterior: Interior = {
  key: 'skimmer',
  reach: 10,
  print: { picture: ridePrints.picture, gloss: 0.35 },
  parts: [
    {
      light: () =>
        tubeLight(
          [
            { ...lamp, at: [0, 2.7], gap: 0, first: 0, span: [-1.5, 2.7] },
            { ...lamp, at: [0.86, 1.72], gap: 1.95, first: 0.5, span: [-1.45, 0.5], power: 0.5, reach: 0.7 },
            ...passing,
          ],
          0x5d4a36,
          [0, 100, 1]
        ),
      outside: [2, 3],
      daylight: 0x9c8768,
      build: (kit, fine) => {
        shell(kit, fine);
        entry(kit, fine);
        bar(kit, fine);
        lounge(kit, fine);
        bridge(kit, fine);
      },
      prints: () => hung('saloon'),
    },
    {
      light: () => tubeLight([], 0xffffff, [0, 100, 1]),
      build: (kit) => {
        kit.box([1.36, 0.4, 0.05], 0x2a1c12, [0, 2.7, BRIDGE], { gloss: 0.6 });
        for (const y of [2.49, 2.91]) kit.box([1.4, 0.03, 0.08], GOLD, [0, y, BRIDGE], METAL);
        for (const x of [-0.69, 0.69]) kit.box([0.03, 0.44, 0.08], GOLD, [x, 2.7, BRIDGE], METAL);
      },
      prints: () => hung('screens'),
    },
  ],
};
