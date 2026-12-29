import { DIAMOND, necklace } from './bond-jewels';
import { DISC } from './front-shapes';
import { chandelier, clothesRail, handbag, plinth } from './shop-window';
import { BULB, lit, type Shade, type StreetKit, shade } from './street-kit';
import { windowDummy } from './window-dummy';

const BRASS = 0x86683a;
const FOOT = 0.1;
const TOP = 3.6;
const DOOR = { half: 0.95, top: 3.1 } as const;
const SALON = { front: -2.02, back: -4.42, half: 3.9 } as const;

interface Look {
  wall: number;
  floor: number;
  rug: number;
  furnish: (goods: StreetKit) => void;
}

const toned = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

function mirror(goods: StreetKit, x: number) {
  const z = SALON.back + 0.06;
  goods.box('solid', 0xa07a3c, [x, FOOT + 0.2, z], [0.78, 2.35, 0.06]);
  goods.sheet('solid', 0x56636b, [x - 0.33, FOOT + 0.26, z + 0.035], [0.66, 0, 0], [0, 2.23, 0], 0xb9c6c8);
  goods.sheet('solid', 0xcad5d6, [x - 0.2, FOOT + 0.5, z + 0.04], [0.09, 0, 0], [0.3, 1.7, 0]);
}

function gowns(goods: StreetKit) {
  for (const side of [-1, 1]) {
    mirror(goods, side * 0.98);
    clothesRail(goods, [side * 2.5, FOOT, -4], 1.7, [0x7c1f38, 0x24407c, 0xb9a48a, 0x2f5a4c, 0x4a2d5c], goods.extra);
    plinth(goods, [side * 2.5, FOOT, -4], [1.9, 0.08, 0.6], 0x8a7a62);
  }
  plinth(goods, [0, FOOT, -3.55], [1.05, 0.2, 0.9], 0x9c8d76);
  windowDummy(goods, [0, FOOT + 0.2, -3.55], { garment: 'gown', cloth: 0xb98f3c, trim: 0xe7d7a8 }, 0.24);
}

const jewels = (stones: readonly [number, number, number]) => (goods: StreetKit) => {
  const back = SALON.back + 0.04;
  for (const [i, x] of [-0.98, 0, 0.98].entries()) {
    goods.box('solid', 0x4f3a24, [x, FOOT + 1, back], [0.8, 1.35, 0.06]);
    goods.sheet('solid', 0x191b22, [x - 0.33, FOOT + 1.07, back + 0.035], [0.66, 0, 0], [0, 1.21, 0], 0x2e323d);
    goods.box('glow', lit(0xffe2b4, 1.8), [x, FOOT + 2.2, back + 0.07], [0.6, 0.025, 0.05]);
    goods.box('solid', 0x86683a, [x, FOOT + 1.05, back + 0.14], [0.7, 0.05, 0.28]);
    necklace(goods, [x, FOOT + 1.1, back + 0.16], 0x15141a, stones[i]);
  }
  goods.box('solid', 0x3a281a, [0, FOOT, -3.3], [2, 0.74, 0.62], 0x6b4a2c);
  goods.box('solid', 0x2b2f3a, [0, FOOT + 0.74, -3.3], [1.94, 0.04, 0.56]);
  for (const side of [-1, 1])
    for (const deep of [-0.29, 0.29])
      goods.box('solid', 0xb08a48, [side * 0.985, FOOT + 0.74, -3.3 + deep], [0.03, 0.28, 0.03]);
  goods.box('solid', 0xb08a48, [0, FOOT + 1.01, -3], [2, 0.02, 0.03]);
  goods.sheet('pane', 0xffffff, [-1, FOOT + 0.76, -2.99], [2, 0, 0], [0, 0.26, 0]);
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.21;
    goods.slab('solid', 0xd8cfbe, [x, FOOT + 0.82, -3.24], [0.15, 0.02, 0.2], [0.5, 0, 0]);
    goods.shape(
      BULB,
      i % 2 ? 'glow' : 'solid',
      i % 2 ? DIAMOND : stones[i % 3],
      [x, FOOT + 0.86, -3.22],
      [0.022, 0.022, 0.022]
    );
  }
};

function bags(goods: StreetKit) {
  const leathers = [0x8a1c30, 0x20242e, 0xb98a55, 0x5a2b1c, 0xc9bba6, 0x3a4a3c, 0xa9672f] as const;
  for (const [row, y] of [0.62, 1.24, 1.86].entries()) {
    goods.box('solid', 0x7a5232, [0, FOOT + y - 0.05, SALON.back + 0.2], [2.9, 0.05, 0.36]);
    goods.box('glow', lit(0xffdcae, 1.5), [0, FOOT + y - 0.07, SALON.back + 0.36], [2.7, 0.02, 0.02]);
    for (let i = 0; i < 6; i++)
      handbag(goods, [(i - 2.5) * 0.47, FOOT + y, SALON.back + 0.22], 0.33, leathers[(i * 3 + row * 2) % 7]);
  }
  goods.box('solid', 0x4a2f1f, [0, FOOT, -3.1], [1.3, 0.62, 0.62], 0x7a5232);
  handbag(goods, [-0.34, FOOT + 0.62, -3.1], 0.42, 0x6a1a2e);
  handbag(goods, [0.34, FOOT + 0.62, -3.05], 0.34, 0xc9a56a);
}

function coats(goods: StreetKit) {
  const wools = [0x2c3347, 0x6b5136, 0x3d4a3f, 0x4a2b2a, 0x77736a] as const;
  for (const side of [-1, 1]) {
    clothesRail(goods, [side * 2.35, FOOT, -3.95], 1.9, wools, goods.extra);
    windowDummy(
      goods,
      [side * 0.62, FOOT + 0.12, -3.85],
      { garment: 'coat', cloth: side < 0 ? 0x5b4632 : 0x2f3f52, trim: 0xb9b2a4 },
      side * -0.3
    );
  }
  plinth(goods, [0, FOOT, -3.85], [2.1, 0.12, 0.8], 0x5b4632);
  goods.box('solid', 0x4a3322, [0, FOOT, -2.95], [1.25, 0.72, 0.6], 0x7d5a38);
  for (let i = 0; i < 12; i++)
    goods.box(
      'solid',
      toned(wools[(i * 2) % 5], 1.3),
      [((i % 3) - 1) * 0.38, FOOT + 0.72 + Math.floor(i / 3) * 0.06, -2.95],
      [0.31, 0.055, 0.38]
    );
}

const LOOKS: Record<number, Look> = {
  [-2]: { wall: 0x77879a, floor: 0x4c505c, rug: 0x24425f, furnish: jewels([0x2447a8, 0xc9d6e4, 0x2447a8]) },
  [-1]: { wall: 0x9aa68e, floor: 0x6d6a5a, rug: 0x125a48, furnish: jewels([0x0d7a52, 0xb0152f, 0x0d7a52]) },
  0: { wall: 0xb39f7e, floor: 0x7a5a3a, rug: 0x2c3359, furnish: gowns },
  1: { wall: 0xa57f6c, floor: 0x6b4c36, rug: 0x6a1a2e, furnish: bags },
  2: { wall: 0x8f7a5c, floor: 0x5e4630, rug: 0x2b5540, furnish: coats },
};

function salon(goods: StreetKit, index: number) {
  const { wall, floor, rug, furnish } = LOOKS[index];
  const { front, back, half } = SALON;
  const high = TOP - FOOT;
  const [low, bright] = [toned(wall, 0.72), toned(wall, 1.05)];
  goods.sheet('solid', low, [-half, FOOT, back], [half * 2, 0, 0], [0, high, 0], bright);
  goods.sheet('solid', toned(wall, 0.6), [-half, FOOT, front], [0, 0, back - front], [0, high, 0], wall);
  goods.sheet('solid', toned(wall, 0.6), [half, FOOT, back], [0, 0, front - back], [0, high, 0], wall);
  goods.floor('solid', 0xb3a68f, half, back, -half, front, TOP);
  const entry = -1.12;
  for (const side of [-1, 1])
    goods.sheet(
      'solid',
      toned(wall, 0.55),
      [side * 1.02, FOOT, side < 0 ? entry : front],
      [0, 0, side * (entry - front)],
      [0, high, 0],
      toned(wall, 0.85)
    );
  goods.floor('solid', 0xa0947f, 1.02, front, -1.02, entry, TOP);
  const boards = 14;
  for (let i = 0; i < boards; i++) {
    const [x0, x1] = [i, i + 1].map((at) => (at / boards - 0.5) * half * 2);
    goods.floor('solid', toned(floor, i % 2 ? 0.92 : 1.06), x0, back, x1, front, FOOT);
  }
  goods.floor('solid', floor, -1.02, front, 1.02, entry + 0.2, FOOT);
  goods.floor('solid', toned(rug, 1.5), -0.78, back + 0.5, 0.78, entry - 0.75, FOOT + 0.008);
  goods.floor('solid', rug, -0.7, back + 0.58, 0.7, entry - 0.83, FOOT + 0.012);
  goods.box('solid', 0x3a332c, [0, FOOT, entry - 0.36], [1.5, 0.018, 0.56]);
  const trim = toned(wall, 1.3);
  goods.box('solid', trim, [0, FOOT, back + 0.02], [half * 2, 0.18, 0.05]);
  goods.box('solid', trim, [0, FOOT + 0.86, back + 0.02], [half * 2, 0.05, 0.06]);
  goods.box('solid', trim, [0, TOP - 0.2, back + 0.05], [half * 2, 0.2, 0.12]);
  goods.box('glow', lit(0xffd9a0, 1.5), [0, TOP - 0.24, back + 0.1], [half * 2 - 0.3, 0.02, 0.03]);
  for (const x of [-3.4, -1.52, 1.52, 3.4]) goods.box('solid', trim, [x, FOOT, back + 0.03], [0.2, high - 0.2, 0.07]);
  furnish(goods);
  chandelier(goods, [0, 2.72, -2.85], { top: TOP, reach: 0.36, arms: 8 });
}

function leaf(kit: StreetKit, side: number, z: number) {
  const { half, top } = DOOR;
  const middle = (side * half) / 2;
  for (const x of [0.0375, half - 0.0375]) kit.box('ware', BRASS, [side * x, FOOT, z], [0.075, top - FOOT, 0.06]);
  for (const [y, h] of [
    [FOOT, 0.3],
    [2.4, 0.06],
    [top - 0.08, 0.08],
  ])
    kit.box('ware', BRASS, [middle, y, z], [half - 0.15, h, 0.056]);
  kit.box('ware', shade(BRASS).clone().multiplyScalar(1.5), [middle, FOOT + 0.05, z + 0.012], [half - 0.22, 0.2, 0.05]);
  kit.rod('ware', 0xe8cd93, [side * 0.052, 0.98, z + 0.1], [side * 0.052, 1.72, z + 0.1], 0.017);
  for (const y of [1.04, 1.66]) kit.box('ware', 0xe8cd93, [side * 0.052, y, z + 0.06], [0.026, 0.026, 0.08]);
}

export function doorway(kit: StreetKit, goods: StreetKit, paint: number, index: number) {
  const back = -1.05;
  const lighter = toned(paint, 1.5);
  for (const side of [-1, 1]) {
    kit.box('ware', paint, [side * 1.1, 0, -0.61], [0.1, 3.68, 1.02]);
    for (const [y, h] of [
      [0.3, 0.86],
      [1.36, 1.9],
    ]) {
      kit.box('ware', lighter, [side * 1.05, y, -0.56], [0.03, h, 0.62]);
      kit.box('ware', paint, [side * 1.045, y + 0.06, -0.56], [0.03, h - 0.12, 0.5]);
    }
    kit.box('ware', BRASS, [side * 1, 0.09, back], [0.1, 3.58, 0.12]);
    leaf(kit, side, back);
  }
  kit.box('ware', BRASS, [0, DOOR.top, back], [1.9, 0.09, 0.12]);
  kit.box('ware', paint, [0, 3.6, -0.58], [2.14, 0.06, 1.06]);
  kit.box('ware', lighter, [0, 3.58, -0.55], [1.3, 0.03, 0.62]);
  goods.shape(DISC, 'glow', lit(0xffe6c0, 2.6), [0, 3.572, -0.55], [0.11, 0.11, 1], [Math.PI / 2, 0, 0]);
  kit.box('ware', 0x6f675b, [0, 0, -0.54], [2.1, 0.088, 1.14]);
  const [across, along, size] = [7, 3, 0.294];
  for (let i = 0; i < across; i++)
    for (let k = 0; k < along; k++) {
      const [x, z] = [(i - across / 2) * size, back + 0.09 + k * size];
      kit.floor('ware', (i + k) % 2 ? 0x2a2a30 : 0xd6cfc2, x, z, x + size, z + size, 0.092);
    }
  goods.sheet('pane', 0xffffff, [-DOOR.half, FOOT, back + 0.01], [DOOR.half * 2, 0, 0], [0, TOP - FOOT, 0]);
  salon(goods, index);
}
