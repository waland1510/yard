import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CloseUp } from '../close-up';
import { furnished, type Interior } from '../interior';
import { prefersStillness } from '../panem-vehicles';
import { rider } from '../room-people';
import { METAL, WOOD } from '../saloon-kit';
import type { StillLook } from '../still-figure';
import { type Spot, type TubeKit, type TubeLight, tubeLight, tubeMesh } from '../tube-light';
import { every } from '../vehicle-shell';
import { bring, figure, upright } from './room-company';
import { type StationPrint, stationPrints } from './room-station-prints';
import { wayDown } from './room-station-shaft';
import { leaningRaccoon } from './vehicle-critters';
import { Panels } from './vehicle-panels';
import {
  BARRIER,
  BENCH,
  BINS,
  BOOTH,
  CAUTION,
  DOOR,
  FENCE,
  FLOOR,
  GATES,
  HALL,
  LIFT,
  long,
  MAP,
  MOUTH,
  middle,
  PAPERS,
  type Span,
  TOP_UP,
  TRANSFERS,
} from './vehicle-subway-plan';

/** None of them also rides in the carriage. */
const IN_THE_HALL: readonly StillLook[] = [
  {
    skin: 0xd8a27c,
    hair: 0x3b2a20,
    hairstyle: 'crop',
    cut: 'parka',
    coat: 0x3d6b6e,
    legs: 0x2b2d36,
    shoes: 0x3a2418,
    shirt: 0xe4d9c4,
    hat: { kind: 'beanie', colour: 0xe0a63a },
  },
  {
    skin: 0x9a6848,
    hair: 0x221813,
    hairstyle: 'bob',
    cut: 'coat',
    coat: 0xb65a34,
    legs: 0x2a2f3d,
    shoes: 0x1d1713,
    shirt: 0xf0e8d6,
    scarf: 0x35527a,
  },
];

const CREAM = 0xe6dfcd;
const TILE = 0xe3bd62;
const TEAL = 0x1b7f86;
const RED = 0xa5222b;
const STEEL = 0xaab2b6;
const DARK = 0x1d2124;
const NAVY = 0x16334d;
const ORANGE = 0xe8562a;
const VARNISH = 0xa06c3c;

const SIDES = [-1, 1] as const;
const { half: HALF, front: FRONT, back: BACK, ceiling: CEILING } = HALL;
/** Clear of the concrete behind them, or the two would flicker. */
const FACE = FRONT - 0.01;
const TILED = { ground: 'tile', gloss: 0.6 } as const;
const PAINT = { gloss: 0.35 } as const;

type Look = Parameters<TubeKit['shape']>[3];
type Band = readonly [low: number, high: number, colour: number, look: Look];
const BANDS: readonly Band[] = [
  [FLOOR, 0.84, TILE, TILED],
  [0.84, 0.9, RED, TILED],
  [0.9, 1.1, TEAL, TILED],
  [1.1, 2.52, TILE, TILED],
  [2.52, 2.58, TEAL, TILED],
  [2.58, CEILING, CREAM, PAINT],
];

const facing = (kit: TubeKit, x: Span, y: Span, z: number, colour: number, look: Look) =>
  kit.shape(new THREE.PlaneGeometry(long(x), long(y)), colour, [middle(x), middle(y), z], look);

function tiled(kit: TubeKit, x: Span, y: Span, z: number) {
  for (const [low, high, colour, look] of BANDS) {
    const [from, to] = [Math.max(low, y[0]), Math.min(high, y[1])];
    if (to > from) facing(kit, x, [from, to], z, colour, look);
  }
}

function shell(kit: TubeKit, fine: boolean) {
  const run: Span = [BACK, FRONT];
  const full: Span = [FLOOR, CEILING];
  for (const side of SIDES) {
    for (const [low, high, colour, look] of BANDS) kit.wall(side * HALF, [low, high], run, colour, look);
    kit.box([0.03, 0.1, long(run)], DARK, [side * (HALF - 0.015), FLOOR + 0.05, middle(run)], PAINT);
    tiled(kit, side < 0 ? [-HALF, -DOOR.half] : [DOOR.half, HALF], full, FACE);
  }
  tiled(kit, [-DOOR.half, DOOR.half], [DOOR.head, CEILING], FACE);
  tiled(kit, [-HALF, MOUTH.x[0]], full, BACK);
  tiled(kit, [MOUTH.x[1], HALF], full, BACK);
  tiled(kit, MOUTH.x, [MOUTH.y[1], CEILING], BACK);
  for (const x of MOUTH.x)
    kit.box([0.07, MOUTH.y[1] - FLOOR, 0.05], STEEL, [x, (MOUTH.y[1] + FLOOR) / 2, BACK + 0.02], METAL);
  kit.box([long(MOUTH.x) + 0.14, 0.07, 0.05], STEEL, [middle(MOUTH.x), MOUTH.y[1] + 0.02, BACK + 0.02], METAL);

  const level = (x: Span, z: Span, y: number, colour: number, look: Look) =>
    kit.shape(new THREE.PlaneGeometry(long(x), long(z)).rotateX(-Math.PI / 2), colour, [middle(x), y, middle(z)], look);
  level([-HALF, HALF], [BACK, 0.02], FLOOR + 0.002, 0x4c4742, PAINT);
  const [columns, rows] = fine ? [10, 7] : [5, 3];
  const [wide, deep] = [(2 * HALF) / columns, (0.02 - BACK) / rows];
  for (let i = 0; i < columns; i++)
    for (let k = 0; k < rows; k++) {
      const colour = [0xb9ae9f, 0xa99e90, 0xc2b7a6, 0xb1a596][(i * 5 + k * 3) % 4];
      const [x, z] = [-HALF + i * wide, BACK + k * deep];
      level([x, x + wide - 0.006], [z, z + deep - 0.006], FLOOR + 0.004, colour, { ground: 'render', gloss: 0.62 });
    }
  level(MOUTH.x, [BACK, BACK + 0.32], FLOOR + 0.007, 0xf2b632, { ground: 'chequer', gloss: 0.3 });

  const boards = fine ? 20 : 4;
  const board = (2 * HALF) / boards;
  for (let i = 0; i < boards; i++)
    level(
      [-HALF + i * board, -HALF + (i + 1) * board - (fine ? 0.007 : 0)],
      run,
      CEILING,
      i % 2 ? CREAM : 0xdad2bd,
      PAINT
    );
  if (fine) level([-HALF, HALF], run, CEILING + 0.01, DARK, PAINT);
  for (const x of LAMP_ROWS)
    for (const z of LAMPS) {
      kit.box([0.25, 0.05, 1.12], 0xd9dcda, [x, CEILING - 0.025, z], PAINT);
      for (const off of [-0.055, 0.055])
        kit.glow(new THREE.BoxGeometry(0.05, 0.034, 1.04), 0xfff3dc, 1.9, [x + off, CEILING - 0.06, z]);
    }
}

const LAMP_ROWS = [-1.2, 1.2] as const;
const LAMPS = [-0.95, -2.25, -3.55] as const;
const DESK = { x: -2.35, y: 2.12, z: -3.7 };

const hallLight = (): TubeLight =>
  tubeLight(
    [
      ...LAMP_ROWS.map((x) => ({
        at: [x, CEILING - 0.12] as const,
        gap: 0,
        first: 0,
        span: [-4.05, -0.45] as const,
        colour: 0xfff0d6,
        power: 1.2,
        reach: 2,
      })),
      {
        at: [DESK.x, DESK.y] as const,
        gap: 0.001,
        first: DESK.z,
        span: [DESK.z - 0.001, DESK.z] as const,
        colour: 0xffc987,
        power: 0.75,
        reach: 0.9,
      },
    ],
    0x5f584a,
    [0, 100, 1]
  );

function booth(kit: TubeKit, fine: boolean) {
  const { x, z, sill, head } = BOOTH;
  const [front, side] = [z[1] - 0.03, x[1] - 0.03];
  const tall = sill - FLOOR;
  kit.box([long(x), tall, 0.05], STEEL, [middle(x), FLOOR + tall / 2, front], METAL);
  kit.box([0.05, tall, long(z)], STEEL, [side, FLOOR + tall / 2, middle(z)], METAL);
  if (fine) {
    for (const at of every(x[0] + 0.19, x[1] - 0.05, 0.22))
      kit.box([0.012, tall - 0.22, 0.012], 0x6e767a, [at, FLOOR + tall / 2, front + 0.028], METAL);
    for (const at of every(z[0] + 0.12, z[1] - 0.05, 0.22))
      kit.box([0.012, tall - 0.22, 0.012], 0x6e767a, [side + 0.028, FLOOR + tall / 2, at], METAL);
  }
  for (const y of [FLOOR + 0.06, sill - 0.05]) {
    kit.box([long(x) + 0.02, 0.05, 0.07], DARK, [middle(x), y, front], PAINT);
    kit.box([0.07, 0.05, long(z)], DARK, [side, y, middle(z)], PAINT);
  }
  kit.block([long(x) + 0.05, 0.045, 0.4], VARNISH, [middle(x) + 0.02, sill, front - 0.08], WOOD, undefined, 0.014);
  kit.box([0.3, 0.045, long(z) - 0.4], VARNISH, [side - 0.06, sill, middle(z) - 0.2], WOOD);

  const posts: readonly (readonly [number, number])[] = [
    [x[0] + 0.03, front],
    [middle(x) - 0.12, front],
    [side, front],
    [side, middle(z)],
    [side, z[0] + 0.02],
  ];
  for (const [px, pz] of posts) kit.box([0.045, head - sill, 0.045], STEEL, [px, (head + sill) / 2, pz], METAL);
  const fascia = CEILING - head;
  kit.box([long(x) + 0.02, fascia, 0.07], NAVY, [middle(x), head + fascia / 2, front], PAINT);
  kit.box([0.07, fascia, long(z)], NAVY, [side, head + fascia / 2, middle(z)], PAINT);
  kit.shape(
    new THREE.PlaneGeometry(long(x), long(z)).rotateX(Math.PI / 2),
    CREAM,
    [middle(x), head + 0.02, middle(z)],
    PAINT
  );

  for (const y of [1.42, 1.78]) {
    kit.box([long(x) - 0.12, 0.03, 0.22], VARNISH, [middle(x) - 0.02, y, BACK + 0.12], WOOD);
    if (!fine) continue;
    for (let i = 0; i < 9; i++) {
      const [w, h] = [0.09 + ((i * 7) % 4) * 0.012, 0.1 + ((i * 5) % 3) * 0.045];
      const colour = [0x7e2e26, 0x2c5a4a, 0xc9b98f, 0x2f4a6d, 0xd9a526][(i * 3 + (y > 1.5 ? 1 : 0)) % 5];
      kit.box([w, h, 0.14], colour, [x[0] + 0.16 + i * 0.15, y + 0.015 + h / 2, BACK + 0.12], { gloss: 0.1 });
    }
  }
  kit.glow(new THREE.SphereGeometry(0.055, fine ? 12 : 6, fine ? 8 : 4), 0xffdca4, 1.7, [DESK.x, DESK.y, DESK.z]);
  kit.shape(new THREE.ConeGeometry(0.13, 0.1, fine ? 14 : 6, 1, true), TEAL, [DESK.x, DESK.y + 0.06, DESK.z], PAINT);
  kit.pipe(
    [
      [DESK.x, DESK.y + 0.1, DESK.z],
      [DESK.x, head, DESK.z],
    ],
    0.008,
    DARK
  );
  bring(kit, fine, [-2.02, sill + 0.05, front - 0.16], 0.06, leaningRaccoon, 0.95);
  if (!fine) return;
  const cup: Spot = [-2.62, sill + 0.065, front - 0.06];
  kit.shape(new THREE.CylinderGeometry(0.05, 0.036, 0.085, 10, 1, true), 0x8c9599, cup, METAL);
  for (const [i, [dx, dz]] of (
    [
      [0.14, 0.05],
      [0.19, -0.02],
      [0.12, -0.05],
      [0.24, 0.06],
    ] as const
  ).entries())
    kit.shape(
      new THREE.CylinderGeometry(0.014, 0.014, 0.004, 8),
      i % 2 ? 0xd9a526 : 0xc7ccd0,
      [cup[0] + dx, sill + 0.026, cup[2] + dz],
      METAL
    );
}

function gates(kit: TubeKit, fine: boolean) {
  const { z, high, posts, shut, hinge } = GATES;
  for (const x of posts) {
    const at = middle(x);
    kit.block([long(x), high, long(z)], STEEL, [at, FLOOR + high / 2, middle(z)], METAL, undefined, 0.05);
    kit.box([long(x) + 0.012, 0.1, long(z) + 0.012], DARK, [at, FLOOR + 0.05, middle(z)], PAINT);
    kit.box([0.12, 0.012, long(z) - 0.16], DARK, [at, FLOOR + high + 0.003, middle(z)], { gloss: 0.7 });
    kit.block([0.13, 0.05, 0.19], DARK, [at, FLOOR + high + 0.03, z[1] - 0.16], { gloss: 0.7 }, [0.35, 0, 0], 0.014);
    const waits = x[0] < shut[0];
    kit.glow(
      new THREE.CircleGeometry(0.036, fine ? 14 : 6).rotateX(-Math.PI / 2 + 0.35),
      waits ? 0x5dffa0 : 0xff5a4a,
      0.95,
      [at, FLOOR + high + 0.058, z[1] - 0.155]
    );
  }
  for (const end of SIDES) {
    const x = end < 0 ? shut[0] : shut[1];
    kit.box([0.27, 0.72, 0.022], 0xb9d9d6, [x - end * 0.145, FLOOR + 0.56, hinge], { gloss: 0.8 });
  }
  kit.box([long(shut) + 0.16, 0.05, 0.006], 0xf2c230, [middle(shut), FLOOR + 0.87, z[1] + 0.006], PAINT, [0, 0, 0.05]);

  const fence = long(FENCE);
  for (const y of [0.14, 0.94]) kit.box([fence, 0.045, 0.045], STEEL, [middle(FENCE), FLOOR + y, hinge], METAL);
  const bars = fine ? 9 : 3;
  for (let i = 0; i < bars; i++)
    kit.box([0.018, 0.8, 0.018], STEEL, [FENCE[0] + ((i + 0.5) * fence) / bars, FLOOR + 0.54, hinge], METAL);
}

function tinted(geometry: THREE.BufferGeometry, colour: number, gloss: number) {
  const { count } = geometry.attributes.position;
  const hue = new THREE.Color(colour).toArray();
  const each = (values: readonly number[]) =>
    new THREE.Float32BufferAttribute(Array.from({ length: count }, () => values).flat(), values.length);
  return geometry.setAttribute('color', each(hue)).setAttribute('uv', each([gloss, 0]));
}

const paddle = () =>
  mergeGeometries([
    tinted(new THREE.BoxGeometry(0.4, 0.66, 0.018).translate(0.235, 0, 0), 0x9fd6d0, 0.85),
    tinted(new THREE.BoxGeometry(0.46, 0.035, 0.03).translate(0.235, 0.345, 0), 0xc4cccf, 0.7),
    tinted(new THREE.BoxGeometry(0.035, 0.66, 0.028).translate(0.0225, 0, 0), 0x8b949a, 0.7),
    tinted(new THREE.BoxGeometry(0.03, 0.66, 0.024).translate(0.45, 0, 0), 0xf2c230, 0.4),
  ]);

const PADDLES = GATES.open.flatMap(([from, to], lane) => [
  { lane, x: from + 0.012, way: 1 },
  { lane, x: to - 0.012, way: -1 },
]);
const swung = ({ x, way }: (typeof PADDLES)[number], open: number) =>
  new THREE.Matrix4()
    .makeRotationY((way > 0 ? 0 : Math.PI) + way * open * 1.48)
    .setPosition(x, FLOOR + 0.56, GATES.hinge);

function machines(kit: TubeKit, fine: boolean) {
  const { deep, z, wide, foot, top } = TRANSFERS;
  const back = -HALF;
  kit.box([0.09, foot - FLOOR, 0.12], DARK, [back + deep / 2, (FLOOR + foot) / 2, z], PAINT);
  kit.box([deep, 0.03, 0.34], DARK, [back + deep / 2, FLOOR + 0.015, z], PAINT);
  kit.block([deep, top - foot, wide], RED, [back + deep / 2, (top + foot) / 2, z], { gloss: 0.7 }, undefined, 0.045);

  const { deep: far, z: beside, wide: broad, top: high } = TOP_UP;
  kit.block(
    [far, high - FLOOR, broad],
    TEAL,
    [back + far / 2, (high + FLOOR) / 2, beside],
    { gloss: 0.6 },
    undefined,
    0.04
  );
  kit.box([far + 0.03, 0.09, broad + 0.03], DARK, [back + far / 2, FLOOR + 0.045, beside], PAINT);
  kit.glow(new THREE.BoxGeometry(0.02, 0.05, broad - 0.12), 0xbff5ea, 0.9, [back + far - 0.005, high - 0.05, beside]);
  const paying = upright({
    hands: [
      [0.12, 1.13, 0.4],
      [-0.2, 0.86, 0.12],
    ],
    nod: 0.16,
    glance: 0.1,
    lean: 0.05,
  });
  for (const part of figure(IN_THE_HALL[0], paying, [back + far + 0.44, FLOOR, beside + 0.05], -Math.PI / 2))
    kit.painted(part, { ground: 'cloth', gloss: 0.05 });

  const each = long(BINS.x) / 3;
  const front = FRONT - 0.012;
  for (const [i, colour] of [0x3a4147, 0x1f6fa8, 0x1f7a4c].entries()) {
    const x = BINS.x[0] + (i + 0.5) * each;
    const tall = BINS.top - FLOOR - 0.03;
    kit.box([each - 0.02, tall, BINS.deep - 0.02], colour, [x, FLOOR + tall / 2, front - BINS.deep / 2], PAINT);
    kit.box([each - 0.02, 0.035, BINS.deep], DARK, [x, BINS.top - 0.02, front - BINS.deep / 2], PAINT);
    kit.box([0.17, 0.006, 0.13], 0x08090a, [x, BINS.top + 0.001, front - BINS.deep / 2], { gloss: 0 });
  }
  if (!fine) return;
  const tail: Spot = [BINS.x[1] - each / 2, BINS.top, front - BINS.deep / 2];
  for (let i = 0; i < 6; i++) {
    const lean = i * 0.16;
    kit.shape(
      new THREE.CylinderGeometry(0.043 - i * 0.003, 0.046 - i * 0.002, 0.062, 8),
      i % 2 ? 0x2b2a2a : 0x8b8a86,
      [tail[0] + 0.012 * i * i * 0.5, tail[1] + 0.02 + i * 0.055, tail[2]],
      { ground: 'cloth', gloss: 0.05 },
      [0, 0, -lean]
    );
  }
}

function waiting(kit: TubeKit, fine: boolean) {
  const { z, deep, high } = BENCH;
  const [seat, at] = [FLOOR + high, middle(z)];
  const slats = fine ? 4 : 1;
  const wide = (deep - 0.06) / slats;
  for (let i = 0; i < slats; i++)
    kit.box(
      [wide - (fine ? 0.014 : 0), 0.04, long(z)],
      VARNISH,
      [HALF - 0.05 - (i + 0.5) * wide, seat - 0.02, at],
      WOOD
    );
  for (const y of [0.22, 0.36]) kit.box([0.03, 0.09, long(z)], VARNISH, [HALF - 0.03, seat + y, at], WOOD);
  for (const end of [z[0] + 0.16, z[1] - 0.16])
    kit.box([deep - 0.1, high - 0.04, 0.09], 0x8c8a84, [HALF - deep / 2, FLOOR + high / 2 - 0.02, end], {
      ground: 'render',
    });
  rider(kit, 1, high, [HALF - 0.2, FLOOR, z[1] - 0.34], -Math.PI / 2, IN_THE_HALL);

  kit.box([0.05, 1.12, 1.7], STEEL, [HALF - 0.02, MAP.y, MAP.z], METAL);
  kit.box([0.04, 1.1, 0.8], STEEL, [HALF - 0.015, 1.74, -3.74], METAL);

  const [x, front] = [PAPERS.x, FRONT - PAPERS.deep / 2 - 0.01];
  kit.box([PAPERS.wide - 0.1, 0.34, PAPERS.deep - 0.12], DARK, [x, FLOOR + 0.17, front], PAINT);
  kit.block(
    [PAPERS.wide, PAPERS.top - FLOOR - 0.34, PAPERS.deep],
    0xb3202a,
    [x, (PAPERS.top + FLOOR + 0.34) / 2, front],
    { gloss: 0.6 },
    undefined,
    0.03
  );

  for (const side of SIDES)
    kit.box([0.3, 0.62, 0.014], 0xf3c53c, [CAUTION.x, FLOOR + 0.3, CAUTION.z + side * 0.085], PAINT, [
      side * -0.26,
      0,
      0,
    ]);
  if (!fine) return;
  const stick = z[0] - 0.1;
  kit.box([0.022, 1.42, 0.03], 0xc79a5a, [HALF - 0.1, FLOOR + 0.73, stick], WOOD, [0, 0, -0.09]);
  kit.box([0.02, 0.07, 0.3], 0xe2c48f, [HALF - 0.175, FLOOR + 0.045, stick + 0.13], WOOD, [0.12, 0, 0]);
  kit.box([0.024, 0.16, 0.034], 0x1a1c1e, [HALF - 0.045, FLOOR + 1.36, stick], { gloss: 0.1 }, [0, 0, -0.09]);
  const mitten: Spot = [middle(GATES.posts[1]), FLOOR + GATES.high + 0.03, GATES.z[0] + 0.2];
  kit.block([0.1, 0.045, 0.14], 0xb3202a, mitten, { ground: 'cloth', gloss: 0.02 }, [0, 0.5, 0], 0.02);
  kit.block(
    [0.035, 0.04, 0.07],
    0xb3202a,
    [mitten[0] + 0.065, mitten[1], mitten[2] + 0.01],
    { ground: 'cloth', gloss: 0.02 },
    [0, 0.1, 0],
    0.015
  );
}

function shut(kit: TubeKit, fine: boolean) {
  const { x, z } = BARRIER;
  for (const end of x)
    for (const lean of SIDES)
      kit.box(
        [0.035, 1.0, 0.035],
        DARK,
        [end + (end < middle(x) ? 0.05 : -0.05), FLOOR + 0.49, z + lean * 0.1],
        PAINT,
        [lean * -0.2, 0, 0]
      );
  const stripes = fine ? 7 : 1;
  const wide = long(x) / stripes;
  for (let i = 0; i < stripes; i++)
    kit.box([wide, 0.17, 0.03], i % 2 ? 0xfaf6ea : ORANGE, [x[0] + (i + 0.5) * wide, FLOOR + 0.3, z + 0.15], PAINT);
  kit.box([0.99, 0.65, 0.022], DARK, [middle(x), FLOOR + 0.8, z + 0.09], PAINT, [-0.12, 0, 0]);

  const lift = middle(LIFT);
  const door: Span = [FLOOR, 2.06];
  kit.box([long(LIFT) + 0.12, long(door) + 0.07, 0.03], 0x7d868a, [lift, middle(door) + 0.03, BACK + 0.012], METAL);
  for (const side of SIDES)
    kit.box(
      [long(LIFT) / 2 - 0.006, long(door), 0.03],
      side < 0 ? STEEL : 0xb6bdc0,
      [lift + (side * long(LIFT)) / 4, middle(door), BACK + 0.026],
      METAL
    );
  kit.box([0.1, 0.2, 0.02], DARK, [LIFT[1] + 0.2, 1.22, BACK + 0.012], PAINT);
  kit.glow(new THREE.CircleGeometry(0.022, 10), 0xffb84a, 1.1, [LIFT[1] + 0.2, 1.22, BACK + 0.024]);
  kit.box([1.22, 0.48, 0.07], DARK, [1.8, NEXT_Y, BACK + 0.04], PAINT);
  kit.box([2.3, 0.35, 0.05], DARK, [middle(MOUTH.x), OVER_Y, BACK + 0.03], PAINT);
  kit.box([1.96, 0.32, 0.07], DARK, [0, OUT_Y, FRONT - 0.02], PAINT);
  for (const end of [-0.8, 0.8]) kit.box([0.03, 0.1, 0.03], STEEL, [end, CEILING - 0.05, FRONT - 0.02], METAL);
}

const OVER_Y = 2.56;
const NEXT_Y = 2.67;
const OUT_Y = 2.72;

interface Hung {
  name: StationPrint;
  at: Spot;
  turn?: number;
  tilt?: number;
  size?: number;
}

const sheets = (hangings: readonly Hung[]) =>
  hangings.map(({ name, at, turn = 0, tilt = 0, size = 1 }) =>
    stationPrints.printSheet(name).applyMatrix4(
      new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ'))
        .scale(new THREE.Vector3(size, size, size))
        .setPosition(...at)
    )
  );

const [EAST, WEST, OUTWARD] = [Math.PI / 2, -Math.PI / 2, Math.PI];
const PAPERY: readonly Hung[] = [
  { name: 'soon', at: [-2.62, 1.62, BOOTH.z[1] + 0.004] },
  { name: 'exact', at: [middle(BOOTH.x), 0.74, BOOTH.z[1] + 0.012] },
  {
    name: 'transfers',
    at: [-HALF + TRANSFERS.deep + 0.004, (TRANSFERS.top + TRANSFERS.foot) / 2, TRANSFERS.z],
    turn: EAST,
  },
  { name: 'topUp', at: [-HALF + TOP_UP.deep + 0.004, FLOOR + 0.8, TOP_UP.z], turn: EAST },
  { name: 'resting', at: [middle(GATES.shut), FLOOR + 0.62, GATES.hinge + 0.016] },
  { name: 'emergency', at: [middle(FENCE), FLOOR + 0.62, GATES.hinge + 0.026] },
  { name: 'improved', at: [middle(BARRIER.x), FLOOR + 0.8, BARRIER.z + 0.104], tilt: -0.12 },
  { name: 'lift', at: [middle(LIFT), 2.27, BACK + 0.03] },
  { name: 'bins', at: [middle(BINS.x), 0.74, FRONT - BINS.deep - 0.006], turn: OUTWARD },
  { name: 'papers', at: [PAPERS.x, FLOOR + 0.66, FRONT - PAPERS.deep - 0.014], turn: OUTWARD },
  { name: 'caution', at: [CAUTION.x, FLOOR + 0.3, CAUTION.z + 0.095], tilt: -0.26 },
  { name: 'caution', at: [CAUTION.x, FLOOR + 0.3, CAUTION.z - 0.095], turn: OUTWARD, tilt: -0.26 },
  { name: 'map', at: [HALF - 0.047, MAP.y, MAP.z], turn: WEST },
  { name: 'bears', at: [HALF - 0.037, 1.74, -3.74], turn: WEST },
];
const LIT: readonly Hung[] = [
  { name: 'over', at: [middle(MOUTH.x), OVER_Y, BACK + 0.057] },
  { name: 'next', at: [1.8, NEXT_Y, BACK + 0.077] },
  { name: 'out', at: [0, OUT_Y, FRONT - 0.057], turn: OUTWARD },
  { name: 'collector', at: [middle(BOOTH.x), (CEILING + BOOTH.head) / 2, BOOTH.z[1] + 0.007] },
  ...GATES.posts.map(
    (x, i): Hung => ({ name: i < 2 ? 'go' : 'stop', at: [middle(x), FLOOR + 0.8, GATES.z[1] + 0.008] })
  ),
];

const hall: Interior = {
  key: 'toronto-station',
  reach: 42,
  print: { picture: stationPrints.picture, gloss: 0.35 },
  parts: [
    {
      light: hallLight,
      daylight: 0x8f8a7d,
      build(kit, fine) {
        shell(kit, fine);
        booth(kit, fine);
        gates(kit, fine);
        machines(kit, fine);
        waiting(kit, fine);
        shut(kit, fine);
      },
      prints: () => sheets(PAPERY),
    },
  ],
};

const DEPARTURE = { metres: 24, seconds: 6.5, pause: 0.7 };

export function timetable() {
  let state: 'here' | 'leaving' | 'gone' | 'coming' = 'here';
  let since = 0;
  return (now: number, eye: THREE.Vector3): number | null => {
    const { metres, seconds, pause } = DEPARTURE;
    const inside = Math.abs(eye.x) < HALF && eye.z > BACK;
    const go = (next: typeof state) => {
      state = next;
      since = now;
    };
    const t = (now - since) / 1000;
    if (state === 'here' && inside && eye.z < GATES.z[0] + 0.1) go('leaving');
    else if (state === 'leaving' && t > seconds + pause) go('gone');
    else if (state === 'gone' && t > 4 && eye.z > GATES.z[1] + 0.6) go('coming');
    else if (state === 'coming' && t > seconds) go('here');
    if (state === 'here') return 0;
    if (state === 'gone') return null;
    const share = THREE.MathUtils.clamp((now - since) / 1000 / seconds, 0, 1);
    return state === 'coming' ? -metres * (1 - share) ** 2 : metres * Math.max(0, (t - pause) / seconds) ** 2;
  };
}

function moving(fine: boolean): THREE.Object3D[] {
  const { parts, drive } = wayDown(fine);
  const light = hallLight();
  const panels = new Panels(
    paddle(),
    PADDLES.map((each) => swung(each, 0))
  );
  const paddles = tubeMesh(panels.geometry, light);
  const joined = mergeGeometries(sheets(LIT));
  const signs = new THREE.Mesh(joined, new THREE.MeshBasicMaterial({ map: stationPrints.picture(), color: 0xe4e4e4 }));
  for (const { material } of [paddles, signs]) Object.assign(material, { fog: false });

  const still = prefersStillness();
  const open = GATES.open.map(() => 0);
  const due = timetable();
  const eye = new THREE.Vector3();
  let before = performance.now();
  signs.onBeforeRender = (_, __, camera) => {
    signs.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    light.eye.value.copy(eye);
    const now = performance.now();
    const step = still ? 1 : 1 - Math.exp((before - now) / 110);
    before = now;
    for (const [lane, [from, to]] of GATES.open.entries()) {
      const near = eye.x > from && eye.x < to && eye.z < GATES.z[1] + 0.75 && eye.z > GATES.z[0] - 0.35;
      const next = open[lane] + ((near ? 1 : 0) - open[lane]) * step;
      if (Math.abs(next - open[lane]) < 1e-4) continue;
      open[lane] = next;
      for (const [i, each] of PADDLES.entries()) if (each.lane === lane) panels.move(i, swung(each, next));
    }
    if (!still) drive(due(now, eye));
  };
  return [...parts, paddles, signs];
}

export function subwayHall(fine: boolean): THREE.Object3D[] {
  return [furnished(hall, fine).inside, new CloseUp(hall.reach, () => moving(fine))];
}
