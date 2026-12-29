import { STREET_CANVAS } from './court-kit';
import { MANNERS, type Manner } from './dining-guests';
import { DISC, DRUM } from './front-shapes';
import { CUP, JAR, VASE } from './goods-shapes';
import type { HallLight, IndoorPeople } from './hall-light';
import { COUNTER, marketStall, price } from './market-stall';
import { HEAPS, step, TRADES } from './market-trades';
import type { StillLook, StillPose } from './still-figure';
import { type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';
import { indoors as dressed } from './window-looks';

type Spot = readonly [x: number, z: number];

const FEET: StillPose['feet'] = [
  [0.11, 0.08, 0.02],
  [-0.11, 0.08, -0.02],
];

interface Pitch {
  side: -1 | 1;
  z: number;
  canvas: readonly [Shade, Shade];
  barrow: Shade;
  goods: (kit: StreetKit, width: number) => void;
  heaps: readonly Shade[];
  keeper: StillLook;
  pose: StillPose;
}

const LEVEL: Point = [-Math.PI / 2, 0, 0];
const CREAM = 0xe4d8bd;
const WIDE = 2.5;
const ROW = 2.72;
const BEHIND = 0.98;

const KEEPERS: readonly StillLook[] = [
  {
    skin: 0xd8a07c,
    hair: 0x8b8378,
    hairstyle: 'crop',
    hat: { kind: 'cap', colour: 0x4a4438 },
    cut: 'jacket',
    coat: 0x3f5a48,
    legs: 0x2c2f36,
    shoes: 0x1c1b1e,
    shirt: 0xe6dcc6,
    scarf: 0xb8382e,
  },
  {
    skin: 0x7a4c33,
    hair: 0x1f1714,
    hairstyle: 'bun',
    cut: 'jacket',
    coat: 0xd9cdb8,
    legs: 0x33456a,
    shoes: 0x3a2618,
    shirt: 0x8d2f33,
  },
  {
    skin: 0xe2ad8c,
    hair: 0xb9b2a6,
    hairstyle: 'curls',
    cut: 'coat',
    coat: 0x7a3f58,
    legs: 0x3a3440,
    shoes: 0x2a1c1a,
    shirt: 0xe6dcc6,
    scarf: 0x2f8f8a,
  },
  {
    skin: 0x9a6243,
    hair: 0x17120f,
    hairstyle: 'crop',
    beard: true,
    hat: { kind: 'beanie', colour: 0xc06a22 },
    cut: 'jacket',
    coat: 0x34508a,
    legs: 0x2a2c33,
    shoes: 0x241a16,
    shirt: 0xe9e2cd,
  },
];

const GLAZES = [0x3f6f8c, 0xe6dcc6, 0xb5673c, 0x5d7f5a, 0xc79a3a, 0x7a3f4a];

function crockery(kit: StreetKit, width: number) {
  const high = COUNTER + 0.24;
  step(kit, width, 0.24, 0x6b4a30);
  for (let i = 0; i < 7; i++) {
    const [x, size] = [((i + 0.5) / 7 - 0.5) * (width - 0.1), 0.085 + (i % 3) * 0.018];
    kit.shape(VASE, 'solid', GLAZES[i % 6], [x, high, -0.4], [size, 0.24 + ((i * 2) % 3) * 0.07, size]);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i / 4 - 0.5) * (width - 0.4);
    const [r, glaze] = [i % 2 ? 0.1 : 0.15, GLAZES[(i * 2 + 1) % 6]];
    for (let k = 0; k < 3 + (i % 3); k++)
      kit.shape(DRUM, 'solid', tinted(glaze, k % 2 ? 0.82 : 1), [x, COUNTER + k * 0.022, -0.03], [r, 0.018, r]);
    const top = COUNTER + (2 + (i % 3)) * 0.022 + 0.019;
    kit.shape(DISC, 'solid', tinted(glaze, 1.1), [x, top, -0.03], [r, r, 1], LEVEL);
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = [((i + 0.5) / 9 - 0.5) * (width - 0.5), 0.28 + (i % 2) * 0.13];
    if (i % 3 === 1) {
      kit.shape(JAR, 'solid', 0xd08a22, [x, COUNTER, z], [0.05, 0.12, 0.05]);
      kit.shape(DISC, 'solid', 0xb8382e, [x, COUNTER + 0.11, z], [0.052, 0.052, 1], LEVEL);
    } else kit.shape(CUP, 'solid', GLAZES[(i * 5) % 6], [x, COUNTER, z], [0.052, 0.09, 0.052]);
  }
  for (const [i, x] of [-0.36, 0.05, 0.4].entries()) price(kit, [x * width, COUNTER + 0.09, 0.52 - (i % 2) * 0.04]);
}

const PITCHES: readonly Pitch[] = [
  {
    side: -1,
    z: -22.25,
    canvas: [0x7a2438, CREAM],
    barrow: 0x1f4f44,
    goods: TRADES.fruit,
    heaps: HEAPS.fruit,
    keeper: KEEPERS[0],
    pose: {
      hips: 0.94,
      lean: 0.12,
      glance: 0.3,
      feet: FEET,
      hands: [
        [0.3, COUNTER + 0.32, 0.32],
        [-0.22, 1.34, 0.42],
      ],
    },
  },
  {
    side: 1,
    z: -22.25,
    canvas: [0x1d5246, CREAM],
    barrow: 0x5a2436,
    goods: crockery,
    heaps: GLAZES,
    keeper: KEEPERS[1],
    pose: {
      hips: 0.92,
      lean: 0.05,
      glance: -0.3,
      feet: FEET,
      hands: [
        [0.13, 1.14, 0.32],
        [-0.13, 1.14, 0.32],
      ],
    },
  },
  {
    side: -1,
    z: -25.85,
    canvas: [0x2f4a6d, CREAM],
    barrow: 0x4a3322,
    goods: TRADES.lost,
    heaps: HEAPS.lost,
    keeper: KEEPERS[2],
    pose: {
      hips: 0.9,
      nod: 0.14,
      glance: 0.15,
      feet: FEET,
      hands: [
        [0.3, COUNTER + 0.33, 0.28],
        [-0.3, COUNTER + 0.33, 0.28],
      ],
    },
  },
  {
    side: 1,
    z: -25.85,
    canvas: [0xa8762c, CREAM],
    barrow: 0x26364a,
    goods: TRADES.disguises,
    heaps: HEAPS.disguises,
    keeper: KEEPERS[3],
    pose: {
      hips: 0.95,
      lean: -0.02,
      turn: 0.2,
      glance: -0.2,
      feet: FEET,
      hands: [
        [0.28, 1.04, 0.14],
        [-0.34, 1.46, 0.32],
      ],
    },
  },
];

function plainStall(kit: StreetKit, { canvas, barrow, heaps }: Pitch) {
  const half = WIDE / 2;
  for (const x of [-half + 0.1, half - 0.1])
    for (const [z, tall] of [
      [0.8, 2.3],
      [-0.78, 2.86],
    ])
      kit.box('solid', 0x8a6a48, [x, 0, z], [0.06, tall, 0.06]);
  kit.box(
    'solid',
    tinted(0xffffff, 0.6).multiply(shade(barrow)),
    [0, 0.1, 0.02],
    [WIDE - 0.2, COUNTER - 0.16, 1.2],
    barrow
  );
  kit.box('solid', 0xa98259, [0, COUNTER - 0.06, 0.02], [WIDE - 0.1, 0.06, 1.34]);
  const stripes = 7;
  const each = (WIDE + 0.3) / stripes;
  for (let i = 0; i < stripes; i++) {
    const x = (i - stripes / 2) * each;
    STREET_CANVAS.sheet(kit, canvas[i % 2], [x, 2.26, 1.24], [each, 0, 0], [0, 0.64, -2.1]);
    kit.sheet('solid', canvas[i % 2], [x, 2.08, 1.25], [each, 0, 0], [0, 0.2, 0]);
  }
  const crates = 4;
  const across = (WIDE - 0.3) / crates;
  for (let i = 0; i < crates * 2; i++) {
    const [x, back] = [((i % crates) - crates / 2 + 0.5) * across, i >= crates];
    const [y, z] = [COUNTER + (back ? 0.16 : 0), back ? -0.3 : 0.32];
    const colour = heaps[(i * 3 + (back ? 1 : 0)) % heaps.length];
    kit.box('solid', 0x7a5c3c, [x, COUNTER, z], [across - 0.05, y - COUNTER + 0.13, 0.5], colour);
    for (const dx of [-0.12, 0.13]) kit.bud('solid', colour, [x + dx, y + 0.13, z + dx * 0.5], 0.12, i + dx * 9);
  }
}

const MARBLE = 0xd9d2c4;
const BENTWOOD = 0x5a3421;
const TABLE = 0.735;

function bentwoodChair(kit: StreetKit) {
  kit.shape(DRUM, 'solid', 0x7d4a2c, [0, 0.45, 0], [0.2, 0.035, 0.2]);
  kit.shape(DISC, 'solid', 0x9a6238, [0, 0.468, 0], [0.19, 0.19, 1], LEVEL);
  for (const [x, z] of [
    [-0.14, 0.14],
    [0.14, 0.14],
    [-0.14, -0.14],
    [0.14, -0.14],
  ])
    kit.rod('solid', BENTWOOD, [x * 1.25, 0, z * 1.25], [x, 0.45, z], 0.014);
  const hoop = Array.from({ length: 9 }, (_, i): Point => {
    const angle = (i / 8) * Math.PI;
    return [Math.cos(angle) * 0.17, 0.5 + Math.sin(angle) * 0.42, -0.17 - Math.sin(angle) * 0.05];
  });
  for (const [i, to] of hoop.slice(1).entries()) kit.rod('solid', BENTWOOD, hoop[i], to, 0.014);
  kit.rod('solid', BENTWOOD, [0, 0.46, -0.17], [0, 0.92, -0.22], 0.011);
}

function cafeTable(kit: StreetKit) {
  kit.shape(DRUM, 'solid', tinted(MARBLE, 0.8), [0, TABLE - 0.02, 0], [0.33, 0.03, 0.33]);
  kit.shape(DISC, 'solid', MARBLE, [0, TABLE - 0.003, 0], [0.325, 0.325, 1], LEVEL);
  kit.rod('iron', 0x2a2826, [0, 0.03, 0], [0, TABLE - 0.02, 0], 0.028);
  kit.shape(DRUM, 'iron', 0x2a2826, [0, 0.02, 0], [0.2, 0.04, 0.2]);
  kit.shape(DISC, 'iron', 0x3a3632, [0, 0.042, 0], [0.19, 0.19, 1], LEVEL);
  for (const side of [-1, 1]) {
    kit.shape(DISC, 'solid', 0xf2ecdf, [side * 0.16, TABLE + 0.008, 0.05], [0.075, 0.075, 1], LEVEL);
    kit.shape(CUP, 'solid', 0xf6f1e6, [side * 0.16, TABLE + 0.01, 0.05], [0.045, 0.06, 0.045]);
  }
  kit.shape(DISC, 'solid', 0xf2ecdf, [0, TABLE + 0.008, -0.13], [0.1, 0.1, 1], LEVEL);
  kit.box('solid', 0xc98a4a, [0, TABLE + 0.01, -0.13], [0.09, 0.05, 0.07]);
}

const PARTIES: readonly { at: Spot; yaw: number; guests: readonly [Manner, StillLook][] }[] = [
  {
    at: [-1.95, -28.75],
    yaw: 0.25,
    guests: [
      ['talks', dressed(3)],
      ['listens', dressed(10)],
    ],
  },
  {
    at: [2.05, -28.85],
    yaw: -0.3,
    guests: [
      ['drinks', dressed(4)],
      ['talks', dressed(2)],
    ],
  },
];

const SEAT = 0.55;

export function hallStalls(kit: StreetKit, floor: number) {
  for (const pitch of PITCHES) {
    const { side, z, canvas, barrow, goods } = pitch;
    kit.at(side * ROW, floor, z, (-side * Math.PI) / 2, () => {
      if (!kit.fine) plainStall(kit, pitch);
      else marketStall(kit, { width: WIDE, canvas, barrow, cloth: STREET_CANVAS, goods });
    });
  }
  if (!kit.fine) return;
  for (const { at, yaw } of PARTIES)
    kit.at(at[0], floor, at[1], yaw, () => {
      cafeTable(kit);
      for (const side of [-1, 1]) kit.at(side * SEAT, 0, 0, (-side * Math.PI) / 2, () => bentwoodChair(kit));
    });
}

export function hallPeople(kit: StreetKit, people: IndoorPeople, light: HallLight, floor: number) {
  for (const { side, z, keeper, pose } of PITCHES)
    people.add(kit, light, keeper, pose, [side * (ROW + BEHIND), floor, z], (-side * Math.PI) / 2);
  for (const { at, yaw, guests } of PARTIES)
    for (const [i, [manner, look]] of guests.entries()) {
      const side = i ? 1 : -1;
      const [x, z] = [at[0] + side * SEAT * Math.cos(yaw), at[1] - side * SEAT * Math.sin(yaw)];
      people.add(kit, light, look, MANNERS[manner], [x, floor, z], yaw - (side * Math.PI) / 2);
    }
}

export const SHADED: readonly (readonly [at: Spot, reach: number])[] = [
  ...PITCHES.map(({ side, z }) => [[side * ROW, z], 1.05] as const),
  ...PARTIES.map(({ at }) => [at, 0.45] as const),
];
