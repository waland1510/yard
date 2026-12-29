import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';
import { type BikePrint, bikePrints } from './room-bike-prints';
import { dots } from './room-dots';
import {
  BARS,
  BASKET,
  type BikeJoint,
  bar,
  CHROME,
  CRANK,
  GRIP,
  HEAD,
  HIDE,
  MUSTARD,
  PIVOTS,
  pipe,
  RADIUS,
  REAR,
  RUBBER,
  SADDLE,
  TEAL,
} from './vehicle-bike-frame';
import type { Drawn, Pivot } from './vehicle-bike-rig';
import { passenger } from './vehicle-critters';
import { placed } from './vehicle-prints';

export type GearJoint = BikeJoint | 'thief' | 'paw';

const THIEF: { at: Point; size: number } = { at: [0.084, BASKET.y + 0.205, BASKET.z + 0.01], size: 0.72 };
const onThief = (x: number, y: number, z: number): Point => [
  THIEF.at[0] - x * THIEF.size,
  THIEF.at[1] + y * THIEF.size,
  THIEF.at[2] - z * THIEF.size,
];

export const GEAR_PIVOTS: Readonly<Record<GearJoint, Pivot<GearJoint>>> = {
  ...PIVOTS,
  thief: { at: onThief(0, 0.22, -0.02), on: 'front' },
  paw: { at: onThief(-0.09, 0.14, -0.04), on: 'front' },
};

const [BLACK, RED, SILVER] = [0x202326, 0xb3202a, 0xd6dadc];
const BELL: Point = [-0.165, 1.192, 0.292];
const DIAL: { at: Point; lean: number } = { at: [0, 1.222, 0.318], lean: 0.62 };
const LID: { at: Point; turn: number } = { at: [-0.078, BASKET.y + 0.135, BASKET.z + 0.004], turn: 0.09 };
const BOTTLE: { at: Point; lean: number } = { at: [0, 0.565, 0.16], lean: 0.63 };

const mirror = ([x, y, z]: Point): Point => [-x, y, z];

function between(from: Point, to: Point, share: number): Point {
  return [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * share) as unknown as Point;
}

function turned(
  kit: ShowKit,
  finish: 'satin' | 'metal' | 'lacquer',
  colour: number,
  [from, to]: readonly [Point, Point],
  profile: readonly (readonly [share: number, radius: number])[],
  sides = 14
) {
  const run = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const long = run.length();
  const body = new THREE.LatheGeometry(
    profile.map(([share, radius]) => new THREE.Vector2(radius, share * long)),
    sides
  );
  body.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.normalize()));
  kit.put(finish, colour, body, from);
}

function grips(kit: ShowKit) {
  const [end, joint] = GRIP;
  const ridges = kit.fine ? 9 : 4;
  for (const side of [1, -1]) {
    const way = (side > 0 ? [end, joint] : [mirror(end), mirror(joint)]) as [Point, Point];
    const held = Array.from({ length: ridges * 2 + 1 }, (_, i) => [
      0.06 + (0.86 * i) / (ridges * 2),
      i % 2 ? 0.0212 : 0.0245,
    ]) as [number, number][];
    turned(kit, 'satin', HIDE, way, [[0, 0.004], [0, 0.026], [0.05, 0.0265], ...held, [0.99, 0.0255], [1, 0.012]]);
    turned(kit, 'metal', CHROME, way, [
      [-0.03, 0.001],
      [-0.028, 0.016],
      [0.002, 0.019],
    ]);
    const lever: Point[] = [
      [0.222, 1.178, 0.243],
      [0.252, 1.166, 0.262],
      [0.31, 1.152, 0.232],
      [0.352, 1.15, 0.186],
    ];
    pipe(kit, 'metal', SILVER, side > 0 ? lever : lever.map(mirror), 0.0065);
    kit.ball('metal', SILVER, side > 0 ? lever[3] : mirror(lever[3]), 0.0095);
    const clamp: [Point, Point] = [
      [0.214, 1.19, 0.226],
      [0.186, 1.187, 0.262],
    ];
    turned(kit, 'satin', BLACK, side > 0 ? clamp : [mirror(clamp[0]), mirror(clamp[1])], [
      [0, 0.012],
      [0, 0.021],
      [1, 0.021],
      [1, 0.012],
    ]);
  }
}

function cables(kit: ShowKit) {
  const ways: readonly (readonly Point[])[] = [
    [
      [0.215, 1.18, 0.258],
      [0.17, 1.175, 0.4],
      [0.07, 1.1, 0.48],
      [0.03, 0.96, 0.45],
      [0.05, 0.66, 0.5],
    ],
    [
      [-0.215, 1.18, 0.258],
      [-0.17, 1.185, 0.39],
      [-0.06, 1.12, 0.47],
      [-0.03, 0.94, 0.45],
      [-0.045, 0.74, 0.42],
    ],
  ];
  for (const way of ways) pipe(kit, 'satin', BLACK, way, 0.0052);
}

function bell(kit: ShowKit) {
  const [x, y, z] = BELL;
  bar(kit, 'metal', CHROME, [x, y - 0.006, z], [x, y + 0.012, z], 0.011);
  const dome = [
    [0.001, 0.0335],
    [0.012, 0.0325],
    [0.022, 0.0275],
    [0.0285, 0.018],
    [0.031, 0.006],
    [0.0325, 0],
    [0.034, -0.002],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.put('metal', 0xe2e5e6, new THREE.LatheGeometry(dome, kit.fine ? 24 : 12), [x, y + 0.014, z]);
  kit.ball('lacquer', RED, [x, y + 0.0485, z], [0.006, 0.0035, 0.006]);
  pipe(
    kit,
    'metal',
    SILVER,
    [
      [x + 0.012, y + 0.006, z - 0.02],
      [x + 0.02, y + 0.012, z - 0.044],
      [x + 0.004, y + 0.022, z - 0.054],
    ],
    0.0042
  );
  kit.ball('satin', BLACK, [x + 0.003, y + 0.023, z - 0.055], [0.009, 0.007, 0.007]);
}

function dial(kit: ShowKit) {
  const { at, lean } = DIAL;
  kit.box('satin', BLACK, [0.172, 0.106, 0.026], at, [lean, Math.PI, 0], 0.012);
  bar(kit, 'metal', CHROME, [0, BARS[1], BARS[2]], [0, at[1] - 0.012, at[2] + 0.006], 0.02);
  const words = dots('BRAVE');
  words.scale(0.24, 0.24, 1);
  const face = new THREE.Vector3(0, 0.001, 0.0154).applyEuler(new THREE.Euler(lean, Math.PI, 0));
  kit.put('glow', 0xffffff, words, [face.x, at[1] + face.y, at[2] + face.z], [lean, Math.PI, 0]);
}

function weave(kit: ShowKit) {
  const { y, z, tall, half } = BASKET;
  const reach = (up: number) => 1.2 + (0.22 * (up - y)) / tall;
  const corner = (up: number, sx: number, sz: number, out: number): Point => {
    const wide = (half * reach(up)) / Math.SQRT2 + out;
    return [sx * wide, up, z + sz * (wide * 0.8)];
  };
  const sides = [
    [-1, -1, 1, -1],
    [1, -1, 1, 1],
    [1, 1, -1, 1],
    [-1, 1, -1, -1],
  ] as const;
  const [rows, posts] = kit.fine ? [7, 9] : [3, 4];
  for (const out of [0.006, -0.006])
    for (const [ax, az, bx, bz] of sides) {
      for (let i = 0; i < rows; i++) {
        const up = y + 0.02 + ((tall - 0.045) * i) / (rows - 1);
        kit.thread(i % 2 ? 0xd1942a : MUSTARD, corner(up, ax, az, out), corner(up, bx, bz, out), 0.009);
      }
      for (let k = 0; k <= posts; k++) {
        const share = k / posts;
        const from = between(corner(y, ax, az, out * 1.5), corner(y, bx, bz, out * 1.5), share);
        const to = between(corner(y + tall, ax, az, out * 1.5), corner(y + tall, bx, bz, out * 1.5), share);
        kit.thread(0xb47c1e, from, to, 0.0068);
      }
    }
  for (const x of [-0.09, 0.09]) {
    kit.box('satin', HIDE, [0.026, 0.09, 0.008], [x, y + tall - 0.03, z - half * 0.83], [0.05, 0, 0], 0);
    kit.box('metal', 0xc79a4b, [0.03, 0.022, 0.006], [x, y + tall - 0.05, z - half * 0.83 - 0.006], undefined, 0);
  }
  for (const x of [-0.1, 0.1]) bar(kit, 'metal', CHROME, [x, y + 0.03, z - 0.14], [x * 0.3, 0.88, 0.43], 0.008);
}

function headlamp(kit: ShowKit) {
  const at: [Point, Point] = [
    [0, BASKET.y - 0.05, BASKET.z + 0.05],
    [0, BASKET.y - 0.05, BASKET.z + 0.142],
  ];
  turned(
    kit,
    'metal',
    CHROME,
    at,
    [
      [0, 0.002],
      [0.05, 0.026],
      [0.45, 0.046],
      [0.94, 0.053],
      [1, 0.05],
      [0.96, 0.045],
    ],
    20
  );
}

function donuts(kit: ShowKit) {
  const { at, turn } = LID;
  kit.box('satin', 0xf3c3b4, [0.18, 0.075, 0.24], [at[0], at[1] - 0.04, at[2]], [0, turn, 0], 0.006);
}

function donut(kit: ShowKit) {
  const at: Point = [0.024, -0.062, -0.2];
  kit.put('satin', 0xc98f4e, new THREE.TorusGeometry(0.044, 0.023, 8, 18), at, [0.3, 0, 0]);
  kit.put(
    'lacquer',
    0xe58aa6,
    new THREE.TorusGeometry(0.044, 0.0212, 7, 18),
    [at[0], at[1] + 0.003, at[2] + 0.006],
    [0.3, 0, 0]
  );
}

function springs(kit: ShowKit) {
  for (const side of [-1, 1]) {
    const coil = Array.from({ length: kit.fine ? 25 : 9 }, (_, i): Point => {
      const share = i / (kit.fine ? 24 : 8);
      const angle = share * Math.PI * 2 * 4;
      return [side * 0.062 + Math.sin(angle) * 0.019, SADDLE - 0.16 + share * 0.085, -0.385 + Math.cos(angle) * 0.019];
    });
    kit.tube('metal', CHROME, coil, 0.0048);
  }
  kit.box('satin', BLACK, [0.15, 0.012, 0.09], [0, SADDLE - 0.165, -0.355], undefined, 0);
  for (const x of [-0.075, 0.075]) kit.ball('metal', 0xc79a4b, [x, SADDLE - 0.012, -0.385], 0.008);
}

function carrier(kit: ShowKit) {
  bar(kit, 'metal', CHROME, [0, 0.74, REAR + 0.12], [0, 0.74, REAR - 0.26], 0.009);
  for (const side of [-1, 1]) {
    bar(kit, 'metal', CHROME, [side * 0.07, 0.74, REAR + 0.12], [side * 0.07, 0.74, REAR - 0.26], 0.009);
    bar(kit, 'metal', CHROME, [side * 0.07, 0.74, REAR - 0.1], [side * 0.062, RADIUS, REAR], 0.007);
  }
  for (const z of [REAR + 0.11, REAR - 0.07, REAR - 0.25])
    bar(kit, 'metal', CHROME, [-0.07, 0.742, z], [0.07, 0.742, z], 0.008);
  kit.hoop('lacquer', RED, 0.082, 0.013, [0.012, 0.79, REAR - 0.02], [Math.PI / 2 - 0.1, 0, 0]);
  kit.box('satin', BLACK, [0.05, 0.034, 0.06], [0.012, 0.785, REAR + 0.066], undefined, 0.008);
  const lamp: [Point, Point] = [
    [0, 0.62, REAR - 0.275],
    [0, 0.62, REAR - 0.325],
  ];
  turned(kit, 'metal', CHROME, lamp, [
    [0, 0.002],
    [0.05, 0.042],
    [0.7, 0.044],
  ]);
}

function bottle(kit: ShowKit) {
  const { at, lean } = BOTTLE;
  placed(kit, at, [lean, 0, 0], (own) => {
    own.put('satin', 0x7a3b12, new THREE.CylinderGeometry(0.0335, 0.0335, 0.15, 16), [0, 0, 0]);
    own.put('satin', 0x7a3b12, new THREE.CylinderGeometry(0.014, 0.0335, 0.03, 16), [0, 0.09, 0]);
    own.put('lacquer', RED, new THREE.CylinderGeometry(0.0165, 0.0165, 0.022, 12), [0, 0.115, 0]);
    for (const y of [-0.05, 0.03]) own.hoop('metal', CHROME, 0.0365, 0.0032, [0, y, 0], [Math.PI / 2, 0, 0]);
    own.box('metal', CHROME, [0.012, 0.16, 0.006], [0, -0.01, -0.038], undefined, 0);
  });
}

function badge(kit: ShowKit) {
  kit.put('metal', 0xc79a4b, new THREE.CylinderGeometry(0.021, 0.021, 0.01, 16).rotateX(Math.PI / 2), [
    0,
    HEAD[1] - 0.05,
    HEAD[2] + 0.052,
  ]);
  for (const x of [-0.052, 0.052]) kit.ball('metal', CHROME, [x, RADIUS, REAR], 0.014);
}

function crankset(kit: ShowKit) {
  const teeth = kit.fine ? 28 : 12;
  for (let i = 0; i < teeth; i++) {
    const turn = (i / teeth) * Math.PI * 2;
    kit.box(
      'metal',
      CHROME,
      [0.006, 0.014, 0.012],
      [-0.054, CRANK[1] + Math.cos(turn) * 0.082, CRANK[2] + Math.sin(turn) * 0.082],
      [turn, 0, 0],
      0
    );
  }
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * Math.PI * 2;
    kit.ball('metal', TEAL, [-0.089, CRANK[1] + Math.cos(turn) * 0.06, CRANK[2] + Math.sin(turn) * 0.06], 0.009);
  }
}

function pedalTread(side: number) {
  return (kit: ShowKit) => {
    const [x, y, z] = PIVOTS[side > 0 ? 'leftPedal' : 'rightPedal'].at;
    for (const dz of [-0.028, 0, 0.028])
      kit.box('satin', 0x33363a, [0.086, 0.006, 0.012], [x, y + 0.0145, z + dz], undefined, 0);
    for (const dz of [-0.044, 0.044]) kit.box('lacquer', 0xff8a1c, [0.06, 0.013, 0.004], [x, y, z + dz], undefined, 0);
  };
}

const raccoon = passenger();
const turnedRound: Point = [0, Math.PI, 0];

export const gearParts: Drawn<GearJoint> = {
  frame: (kit) => {
    springs(kit);
    carrier(kit);
    bottle(kit);
  },
  front: (kit) => {
    grips(kit);
    cables(kit);
    bell(kit);
    dial(kit);
    weave(kit);
    headlamp(kit);
    donuts(kit);
    badge(kit);
    placed(kit, THIEF.at, turnedRound, raccoon.body, THIEF.size);
  },
  thief: (kit) => placed(kit, GEAR_PIVOTS.thief.at, turnedRound, raccoon.head, THIEF.size),
  paw: (kit) =>
    placed(
      kit,
      GEAR_PIVOTS.paw.at,
      turnedRound,
      (own) => {
        raccoon.arm(own);
        donut(own);
      },
      THIEF.size
    ),
  crank: crankset,
  leftPedal: pedalTread(1),
  rightPedal: pedalTread(-1),
  frontWheel: (kit) => {
    kit.box('lacquer', SILVER, [0.003, 0.09, 0.06], [0.034, RADIUS + 0.2, 0.62], [0.4, 0, 0], 0);
    bar(kit, 'satin', RUBBER, [0, RADIUS - 0.29, 0.58], [0, RADIUS - 0.24, 0.58], 0.005);
  },
};

function hung(name: BikePrint, at: Point, turn: Point) {
  const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn, 'YXZ')).setPosition(...at);
  return bikePrints.printSheet(name).applyMatrix4(place);
}

export function gearPrints(): Partial<Record<GearJoint, readonly THREE.BufferGeometry[]>> {
  const { y, z, tall, half } = BASKET;
  const wall = Math.atan((half * 0.22) / Math.SQRT2 / tall) * 0.8;
  const dialAt = new THREE.Vector3(0, 0, 0.0145).applyEuler(new THREE.Euler(DIAL.lean, Math.PI, 0));
  const label = bikePrints
    .printed(new THREE.CylinderGeometry(0.0342, 0.0342, 0.09, 16, 1, true), 'bottle')
    .rotateY(Math.PI / 2)
    .translate(0, -0.008, 0)
    .rotateX(BOTTLE.lean)
    .translate(...BOTTLE.at);
  return {
    frame: [
      hung('plate', [0, 0.535, REAR - 0.336], [-0.1, Math.PI, 0]),
      hung('chain', [-0.0875, 0.322, -0.29], [0, -Math.PI / 2, 0.06]),
      label,
    ],
    front: [
      hung('dial', [dialAt.x, DIAL.at[1] + dialAt.y, DIAL.at[2] + dialAt.z], [-DIAL.lean, Math.PI, 0]),
      hung('basket', [0, y + tall * 0.44, z - half * 0.8 - 0.012], [wall, Math.PI, 0]),
      hung('basket', [0, y + tall * 0.44, z + half * 0.8 + 0.012], [wall, 0, 0]),
      hung('dozen', [LID.at[0], LID.at[1], LID.at[2]], [-Math.PI / 2, LID.turn + Math.PI, 0]),
      hung('tag', [0.137, 1.1, 0.316], [-0.16, Math.PI + 0.3, 0.06]),
    ],
  };
}
