import { bookRow, lyingBook, openVolume } from './book-props';
import { darker, peg, WHOLE } from './court-kit';
import { DISC, FINE_RING } from './front-shapes';
import { BALL, BOTTLE, CUP, JAR, KNOB, LEAF, PEA } from './goods-shapes';
import type { Profile } from './lathe';
import { COUNTER, price } from './market-stall';
import { spread, step, tilted, wovenBasket } from './market-trades';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import { BULB, lit, type Point, type Shade, type StreetKit } from './street-kit';
import { cauldron } from './wizard-props';

const [OAK, BRASS, CORK, PARCHMENT] = [0x5e4230, 0xb88a3c, 0xa9824e, 0xe8d8b0];
const FLAT: Point = [-Math.PI / 2, 0, 0];

const ROUND_FLASK: Profile = [
  [0.001, 0],
  [0.03, 0.002],
  [0.056, 0.02],
  [0.067, 0.052],
  [0.06, 0.086],
  [0.036, 0.112],
  [0.02, 0.126],
  [0.018, 0.176],
  [0.025, 0.182],
  [0.025, 0.19],
  [0.001, 0.191],
];
const POINTED_FLASK: Profile = [
  [0.001, 0],
  [0.062, 0.001],
  [0.066, 0.01],
  [0.024, 0.122],
  [0.02, 0.166],
  [0.026, 0.171],
  [0.026, 0.179],
  [0.001, 0.18],
];
const POTIONS = [0x3fae62, 0x8d55c9, 0xd8862c, 0x3c8fcf, 0xc23a4c, 0xd9c23c, 0x3fb3a4];

function vessel(kit: StreetKit, [x, y, z]: Point, i: number, brew: Shade) {
  const paper = (at: number, tall: number, r: number) => {
    for (const turn of [-0.3, 0.3])
      kit.at(x, y, z, turn, () => kit.slab('ware', PARCHMENT, [0, at, r - 0.004], [r * 0.62, tall, 0.004]));
  };
  if (i % 4 === 0) {
    kit.shape(turned('round flask', ROUND_FLASK, 18), 'ware', brew, [x, y, z], [1.25, 1.25, 1.25]);
    peg(kit, 'ware', CORK, [x, y + 0.225, z], [x, y + 0.262, z], 0.02);
  } else if (i % 4 === 1) {
    kit.shape(BOTTLE, 'ware', brew, [x, y, z], [0.05, 0.3, 0.05]);
    peg(kit, 'ware', CORK, [x, y + 0.29, z], [x, y + 0.322, z], 0.014);
    paper(0.1, 0.075, 0.053);
  } else if (i % 4 === 2) {
    kit.shape(turned('pointed flask', POINTED_FLASK, 18), 'ware', brew, [x, y, z], [1.3, 1.3, 1.3]);
    peg(kit, 'ware', CORK, [x, y + 0.22, z], [x, y + 0.252, z], 0.021);
  } else {
    kit.shape(JAR, 'ware', brew, [x, y, z], [0.066, 0.2, 0.066]);
    kit.shape(DISC, 'ware', CORK, [x, y + 0.202, z], [0.052, 0.052, 1], FLAT);
    paper(0.085, 0.07, 0.069);
  }
}

const CANDLE: Profile = [
  [0.001, 0],
  [0.075, 0.002],
  [0.078, 0.014],
  [0.03, 0.02],
  [0.034, 0.06],
  [0.03, 0.075],
  [0.031, 0.17],
  [0.027, 0.182],
  [0.001, 0.178],
];

export function candle(kit: StreetKit, [x, y, z]: Point, size = 1) {
  kit.shape(turned('candle', CANDLE, 14), 'ware', PARCHMENT, [x, y, z], [size, size, size]);
  for (let i = 0; i < 4; i++)
    kit.shape(
      PEA,
      'ware',
      0xf2e6c6,
      [x + Math.cos(i * 1.9) * 0.03 * size, y + (0.145 - (i % 3) * 0.03) * size, z + Math.sin(i * 1.9) * 0.03 * size],
      [0.007 * size, 0.024 * size, 0.007 * size]
    );
  kit.rod('ware', 0x1c1614, [x, y + 0.178 * size, z], [x, y + 0.194 * size, z], 0.0025 * size);
  kit.shape(BULB, 'glow', lit(0xffb84c, 2.2), [x, y + 0.218 * size, z], [0.012 * size, 0.032 * size, 0.012 * size]);
}

function toadstools(kit: StreetKit, at: Point) {
  wovenBasket(kit, at, 0x4a3a24);
  for (let i = 0; i < 11; i++) {
    const r = i < 7 ? 0.17 : 0.07;
    const [dx, dz] = [Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r];
    const size = 0.042 + (i % 3) * 0.012;
    const [x, y, z] = [at[0] + dx, at[1] + 0.2 + (i < 7 ? 0 : 0.03), at[2] + dz];
    peg(kit, 'ware', 0xefe3c8, [x, y - 0.03, z], [x + dx * 0.1, y + size * 0.9, z + dz * 0.1], size * 0.3);
    const cap: Point = [x + dx * 0.1, y + size * 0.75, z + dz * 0.1];
    kit.shape(KNOB, 'ware', i % 4 === 3 ? 0x7a4a9a : 0xb8232b, cap, [size, size * 0.85, size]);
    for (let k = 0; k < 4; k++) {
      const [turn, up] = [k * 1.7 + i, 0.5 + (k % 2) * 0.45];
      kit.shape(
        PEA,
        'ware',
        0xf6efe0,
        [
          cap[0] + Math.cos(turn) * Math.cos(up) * size * 0.93,
          cap[1] + Math.sin(up) * size * 0.8,
          cap[2] + Math.sin(turn) * Math.cos(up) * size * 0.93,
        ],
        [size * 0.13, size * 0.09, size * 0.13]
      );
    }
  }
}

function herbs(kit: StreetKit, width: number) {
  for (const [x, i] of spread(7, width * 0.92)) {
    const y = 2.14 - (i % 2) * 0.05;
    kit.rod('ware', 0xc9b48a, [x, 2.24, 0.76], [x, y - 0.03, 0.76], 0.004);
    for (let k = 0; k < 9; k++) {
      const shoot = tilted([x, y, 0.76], [Math.PI / 2 - 0.16 - (k % 3) * 0.05, 0, k * 0.7]);
      kit.within(shoot, () =>
        kit.shape(
          LEAF,
          'ware',
          [0x5d7a3c, 0x7a8f4a, 0x8a6a9c, 0x4a6a48][(i + (k % 2)) % 4],
          [0, 0, 0],
          [0.11, 0.3, 0.24 + (k % 3) * 0.04]
        )
      );
    }
    kit.shape(FINE_RING, 'ware', 0xb0885a, [x, y - 0.03, 0.76], [0.019, 0.019, 0.1], [Math.PI / 2, 0, 0]);
  }
}

export function potions(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.22, OAK);
  for (const [x, i] of spread(11, width * 0.94))
    vessel(kit, [x, COUNTER + 0.22, -0.4], i, POTIONS[(i * 3) % POTIONS.length]);
  for (const [x, i] of spread(6, width * 0.46))
    vessel(kit, [x + 0.24 * width, COUNTER, -0.06], i + 2, POTIONS[(i * 2 + 1) % POTIONS.length]);
  for (const [i, [at, size, metal, brew]] of (
    [
      [-0.32, 0.5, 0x2f2c36, 0x7dff8a],
      [-0.09, 0.38, 0x8a4c2a, 0xc49bff],
    ] as const
  ).entries()) {
    const spot: Point = [at * width, COUNTER, 0.16];
    cauldron(kit, spot, size, metal);
    const top = COUNTER + size * 0.76;
    kit.shape(DISC, 'glow', lit(brew, 0.85), [spot[0], top, spot[2]], [size * 0.37, size * 0.37, 1], FLAT);
    for (let k = 0; k < 9; k++) {
      const [turn, r] = [k * 2.4 + i, Math.sqrt((k + 0.5) / 9) * size * 0.3];
      const big = size * (0.03 + (k % 3) * 0.018);
      kit.shape(
        BALL,
        'glow',
        lit(brew, 1.25),
        [spot[0] + Math.cos(turn) * r, top + big * 0.3, spot[2] + Math.sin(turn) * r],
        [big, big * 0.9, big]
      );
    }
    kit.rod(
      'ware',
      0xc7a878,
      [spot[0] + 0.02, top, spot[2]],
      [spot[0] + size * 0.62, top + size * 0.6, spot[2] - 0.1],
      0.012
    );
  }
  toadstools(kit, [0.24 * width, COUNTER, 0.32]);
  const [mx, mz] = [0.4 * width, 0.36];
  kit.shape(CUP, 'ware', 0x8d8a92, [mx, COUNTER, mz], [0.085, 0.12, 0.085]);
  kit.shape(DISC, 'ware', 0x4a7a3c, [mx, COUNTER + 0.09, mz], [0.07, 0.07, 1], FLAT);
  peg(kit, 'ware', 0xa5a2aa, [mx, COUNTER + 0.09, mz], [mx + 0.08, COUNTER + 0.22, mz + 0.03], 0.017);
  herbs(kit, width);
  candle(kit, [-0.46 * width, COUNTER, 0.42]);
  for (const x of [-0.2, 0.1, 0.34]) price(kit, [x * width, COUNTER + 0.09, 0.5]);
  for (let i = 0; i < 16; i++)
    kit.shape(
      BALL,
      'ware',
      0x17151a,
      [(-0.02 + (i % 4) * 0.022) * width * 0.4, COUNTER + 0.016, 0.42 + Math.floor(i / 4) * 0.035 + dice() * 0.01],
      [0.014, 0.011, 0.018]
    );
}

function crystalBall(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(bevelled(0.26, 0.05, 0.26, 0.022), 'ware', 0x5a2440, [x, y + 0.025, z], WHOLE);
  for (const [dx, dz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    kit.shape(PEA, 'ware', BRASS, [x + dx * 0.13, y + 0.03, z + dz * 0.13], [0.014, 0.014, 0.014]);
  kit.shape(FINE_RING, 'ware', BRASS, [x, y + 0.062, z], [0.055, 0.055, 0.16], [Math.PI / 2, 0, 0]);
  kit.shape(BALL, 'glow', lit(0xa68cff, 0.55), [x, y + 0.15, z], [0.096, 0.096, 0.096]);
  for (let i = 0; i < 5; i++)
    kit.shape(
      BALL,
      'glow',
      lit([0xd9c8ff, 0x9ad6ff, 0xffd9f4][i % 3], 0.85),
      [x + Math.cos(i * 2.2) * 0.045, y + 0.15 + Math.sin(i * 1.7) * 0.045, z + 0.062],
      [0.03 + (i % 2) * 0.012, 0.014, 0.024],
      [0, 0, i * 0.9]
    );
  kit.shape(BALL, 'glass', 0xffffff, [x, y + 0.15, z], [0.106, 0.106, 0.106]);
}

const WAND = limb(
  [
    [-0.15, 0, 0, 0.009],
    [-0.1, 0.001, 0, 0.0105],
    [-0.085, 0, 0, 0.0065],
    [0, 0.002, 0.003, 0.0055],
    [0.16, 0, 0, 0.0025],
  ],
  { sides: 8, steps: 18 }
);

function wands(kit: StreetKit, [x, y, z]: Point) {
  const boxes = [0x5a2430, 0x24424a, 0x4a3a1e, 0x33254a, 0x2f4426, 0x6a2a4a];
  for (const [i, box] of boxes.entries()) {
    const [row, k] = [Math.floor(i / 3), i % 3];
    kit.at(x, y + k * 0.046, z - row * 0.09, ((i * 7) % 5) * 0.03 - 0.06, () => {
      kit.shape(bevelled(0.36, 0.042, 0.075, 0.005), 'ware', box, [0, 0.022, 0], WHOLE);
      kit.slab('ware', PARCHMENT, [0.1, 0.022, 0.0385], [0.07, 0.026, 0.002]);
    });
  }
  kit.at(x + 0.02, y, z + 0.12, -0.12, () => {
    kit.shape(bevelled(0.38, 0.034, 0.085, 0.005), 'ware', 0x1c1a24, [0, 0.017, 0], WHOLE);
    kit.slab('ware', 0x6a3a8c, [0, 0.0345, 0], [0.355, 0.004, 0.064]);
    kit.shape(WAND, 'ware', 0x7a4a28, [0, 0.045, 0], WHOLE);
  });
}

function quills(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(CUP, 'ware', 0x3c5a66, [x, y, z], [0.05, 0.11, 0.05]);
  for (let i = 0; i < 6; i++) {
    const [turn, lean] = [i * 1.05, 0.2 + (i % 3) * 0.07];
    kit.within(tilted([x, y + 0.04, z], [Math.cos(turn) * lean, turn, Math.sin(turn) * lean]), () => {
      kit.rod('ware', 0xf4ecd8, [0, 0, 0], [0, 0.12, 0], 0.003);
      kit.shape(
        LEAF,
        'ware',
        [0xf6f0e2, 0x2c2a33, 0xa8622f][i % 3],
        [0, 0.09, 0],
        [0.09, 0.2, 0.24],
        [-Math.PI / 2, 0, 0]
      );
    });
  }
}

export function spells(kit: StreetKit, width: number) {
  const dice = kit.extra;
  step(kit, width, 0.18, OAK);
  kit.at(0, COUNTER + 0.18, -0.28, 0, () => bookRow(kit, width * 0.94, { tall: 0.28, deep: 0.2 }));
  const covers = [0x5a2430, 0x24424a, 0x8a6428, 0x33254a, 0x2f4426, 0x6a2a4a, 0x26304e];
  for (const [i, x] of [-0.4, -0.27, 0.12].entries()) {
    let y = COUNTER;
    for (let k = 0; k < 5 - i; k++) {
      const size: Point = [0.27 - k * 0.012, 0.045 + dice() * 0.025, 0.2 - k * 0.008];
      lyingBook(kit, [x * width, y, 0.1 + (i % 2) * 0.14], (dice() - 0.5) * 0.5, size, covers[(i * 3 + k) % 7]);
      y += size[1] + 0.001;
    }
    if (i === 0) candle(kit, [x * width, y, 0.12], 0.8);
  }
  kit.shape(bevelled(0.44, 0.04, 0.3, 0.01), 'solid', OAK, [-0.09 * width, COUNTER + 0.02, 0.28], WHOLE);
  kit.shape(bevelled(0.44, 0.3, 0.03, 0.01), 'solid', OAK, [-0.09 * width, COUNTER + 0.15, 0.22], WHOLE, [-0.5, 0, 0]);
  kit.within(tilted([-0.09 * width, COUNTER + 0.18, 0.265], [-0.5, 0, 0]), () =>
    openVolume(kit, 1.15, 0x5a2430, PARCHMENT, 0x6a2a3a)
  );
  crystalBall(kit, [0.25 * width, COUNTER, 0.26]);
  wands(kit, [0.41 * width, COUNTER, 0.16]);
  quills(kit, [0.13 * width, COUNTER, 0.44]);
  for (let i = 0; i < 4; i++) {
    const at: Point = [(-0.36 + i * 0.045) * width, COUNTER, 0.46];
    kit.shape(JAR, 'ware', [0x1c2440, 0x5a1424, 0x1f3a2a, 0x2c2030][i], at, [0.028, 0.062, 0.028]);
    peg(kit, 'ware', CORK, [at[0], COUNTER + 0.055, 0.46], [at[0], COUNTER + 0.075, 0.46], 0.013);
  }
  const basket: Point = [-width / 2 + 0.18, 0.05, 1.02];
  wovenBasket(kit, basket, 0x3a2a1c);
  for (let i = 0; i < 9; i++) {
    const [turn, r] = [i * 2.4, i < 6 ? 0.13 : 0.04];
    const [dx, dz] = [Math.cos(turn) * r, Math.sin(turn) * r];
    const [foot, tip]: [Point, Point] = [
      [basket[0] + dx * 0.7, 0.12, basket[2] + dz * 0.7],
      [basket[0] + dx * 1.7, 0.56 + (i % 3) * 0.07, basket[2] + dz * 1.7],
    ];
    peg(kit, 'ware', darker(PARCHMENT, 0.86 + (i % 3) * 0.1), foot, tip, 0.027);
    peg(kit, 'ware', 0x6a5a40, tip, [tip[0], tip[1] + 0.0015, tip[2]], 0.011);
    const middle: Point = [(foot[0] + tip[0]) / 2, (foot[1] + tip[1]) / 2 + 0.06, (foot[2] + tip[2]) / 2];
    kit.shape(
      FINE_RING,
      'ware',
      [0x8c2430, 0x26304e, 0x2f4426][i % 3],
      middle,
      [0.029, 0.029, 0.12],
      [Math.PI / 2, 0, 0]
    );
  }
  for (const x of [-0.2, 0.33]) price(kit, [x * width, COUNTER + 0.08, 0.5]);
}
