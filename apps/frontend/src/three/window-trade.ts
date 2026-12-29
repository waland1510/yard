import type { StillLook } from './still-figure';
import * as bits from './window-bits';
import { CHINA, CLOTH, framed, GILT, INK, IVORY, METAL, OAK, print, WALNUT, WOOD } from './window-bits';
import { tumbler } from './window-guests';
import { cup, plateOf } from './window-home';
import { dim, type Look, type RoomKit, type Shade, type Spot } from './window-kit';
import { indoors } from './window-looks';
import { tradePaint } from './window-plan';
import { cellOf, type PrintName } from './window-prints';
import type { Stage } from './window-stage';

const BAR = 1.05;
const BOTTLES: readonly Shade[] = [0x2f5a34, 0x4a2a14, 0xa8622a, 0xa9bcbc, 0x6a1f22, 0x2a4a5a, 0xc98a3a];
const LABELS: readonly PrintName[] = ['labelRed', 'labelBlack', 'labelGreen'];

function bottle(kit: RoomKit, rng: () => number, [x, y, z]: Spot) {
  const [tall, wide] = [0.27 + rng() * 0.08, 0.066 + rng() * 0.016];
  kit.loft(
    BOTTLES[Math.floor(rng() * BOTTLES.length)],
    [x, y, z],
    [
      [wide, wide, 0],
      [wide, wide, tall * 0.58],
      [0.03, 0.03, tall * 0.76],
      [0.028, 0.028, tall],
      [0, 0, tall + 0.002],
    ],
    { gloss: 0.95 },
    7
  );
  if (rng() < 0.7)
    print(
      kit,
      LABELS[Math.floor(rng() * 3)],
      [x, y + tall * 0.12, z + wide / 2 + 0.002],
      [wide * 0.72, tall * 0.34],
      0.2
    );
}

function shelfOf(stage: Stage, wide: number, y: number, deep: number, fill: (x: number) => void, each: number) {
  const { kit, rng } = stage;
  kit.box(WALNUT, [0, y - 0.025, deep / 2], [wide, 0.025, deep], { ...WOOD, edge: 0.005 });
  for (let x = -wide / 2 + each * 0.7; x < wide / 2 - each * 0.4; x += each * (0.9 + rng() * 0.25))
    if (rng() > 0.1) fill(x);
}

function backBar(stage: Stage) {
  const { kit, rng, plan } = stage;
  const wood = dim(tradePaint(plan.paint, plan.trade)[0], 1.1);
  const wide = 2.2;
  kit.box(wood, [0, 0, 0.22], [wide, 0.92, 0.44], { ...WOOD, edge: 0.01 });
  kit.box(dim(wood, 1.4), [0, 0.92, 0.23], [wide + 0.06, 0.035, 0.48], { ...WOOD, edge: 0.01 });
  for (let i = 0; i < 4; i++)
    kit.panel(dim(wood, 1.15), [(i - 1.5) * 0.54, 0.46, 0.44], [0.46, 0.7], 0.012, 0.024, WOOD);
  print(kit, 'ales', [0, 1.62, 0.03], [1.1, 0.62], 0.7);
  kit.border(GILT, [0, 1.93, 0.02], [1.2, 0.72], 0.055, 0.035, METAL);
  for (const side of [-1, 1]) {
    kit.box(wood, [side * 1.07, 0.95, 0.12], [0.06, 1.62, 0.24], { ...WOOD, edge: 0.01 });
    kit.box(wood, [side * 0.65, 0.95, 0.1], [0.05, 1.62, 0.2], { ...WOOD, edge: 0.01 });
    for (const y of [1.36, 1.76, 2.16])
      kit.within([side * 0.86, 0, 0.01], 0, () =>
        shelfOf(stage, 0.38, y, 0.18, (x) => bottle(kit, rng, [x, y, 0.1]), 0.1)
      );
  }
  kit.box(dim(wood, 1.3), [0, 2.57, 0.15], [wide + 0.12, 0.08, 0.32], { ...WOOD, edge: 0.03 });
  for (let x = -0.55; x < 0.6; x += 0.13) if (rng() > 0.2) bottle(kit, rng, [x, 0.955, 0.12]);
  kit.block([0, 0, 0.22], [wide, 0.95, 0.44], 6).block([0, 0.95, 0.12], [wide, 1.62, 0.24], 4);
}

function pump(kit: RoomKit, [x, y, z]: Spot, badge: PrintName) {
  kit.lathe(
    0xb98d3e,
    [x, y, z],
    [
      [0.036, 0],
      [0.034, 0.02],
      [0.016, 0.05],
      [0.018, 0.12],
      [0, 0.125],
    ],
    METAL,
    10
  );
  kit.loft(
    0x24140d,
    [x, y + 0.12, z],
    [
      [0.02, 0.02, 0],
      [0.034, 0.034, 0.08],
      [0.026, 0.026, 0.17],
      [0.038, 0.038, 0.2],
      [0, 0, 0.225],
    ],
    { gloss: 0.8 },
    10
  );
  kit.rod(0xb98d3e, [x, y + 0.09, z], [x, y + 0.07, z - 0.09], 0.009, METAL, 6);
  kit.disc(0xffffff, [x, y + 0.075, z + 0.037], 0.045, { ground: 'print', gloss: 0.4 }, cellOf(badge), 14);
}

const APRON = 0x3f5a48;
const KEEPERS = [indoors(5), indoors(11)];

function keeper({ folk }: Stage): StillLook {
  const others = folk.filter(({ look }) => look.coat === APRON).length;
  return { ...KEEPERS[others % KEEPERS.length], cut: 'waistcoat', coat: APRON, scarf: undefined };
}

function bar(stage: Stage) {
  const { kit, rng, plan } = stage;
  const wood = tradePaint(plan.paint, plan.trade)[0];
  const [wide, deep] = [2.2, 0.56];
  kit.box(dim(wood, 0.9), [0, 0.02, -deep / 2 - 0.04], [wide - 0.06, BAR - 0.08, deep - 0.08], { ...WOOD, edge: 0.01 });
  for (let i = 0; i < 4; i++)
    kit.panel(dim(wood, 1.3), [(i - 1.5) * 0.53, 0.56, -0.08], [0.45, 0.64], 0.014, 0.026, { ...WOOD, gloss: 0.6 });
  kit.box(dim(wood, 0.8), [0, 0, -0.1], [wide - 0.04, 0.16, 0.08], WOOD);
  kit.box(dim(wood, 1.6), [0, BAR - 0.06, -deep / 2], [wide + 0.04, 0.06, deep + 0.08], {
    ...WOOD,
    gloss: 0.85,
    edge: 0.02,
  });
  kit.rod(0xb98d3e, [-wide / 2 + 0.1, 0.2, 0.05], [wide / 2 - 0.1, 0.2, 0.05], 0.018, METAL, 8);
  for (const x of [-0.8, 0, 0.8]) kit.rod(0xb98d3e, [x, 0.2, 0.05], [x, 0.16, -0.06], 0.011, METAL, 6);
  for (const [i, badge] of (['tapRed', 'tapGreen', 'tapBlue'] as const).entries())
    pump(kit, [-0.75 + i * 0.16, BAR, -0.2], badge);
  kit.box(0x6a2a2a, [-0.59, BAR, -0.08], [0.46, 0.008, 0.15], { ...CLOTH, edge: 0.003 });
  for (const x of [-0.7, -0.58]) tumbler(kit, 'pint', [x, BAR + 0.008, -0.08], x < -0.6 ? 0.9 : 0.2);
  tumbler(kit, 'pint', [0.62, BAR, -0.12], 0.94);
  kit.lathe(
    0x6a4a2a,
    [0.86, BAR, -0.2],
    [
      [0.05, 0],
      [0.075, 0.045],
      [0.068, 0.045],
      [0, 0.03],
    ],
    WOOD,
    12
  );
  for (let i = 0; i < 6; i++)
    kit.soft(0xb5793f, [0.83 + rng() * 0.06, BAR + 0.03, -0.23 + rng() * 0.06], [0.02, 0.018, 0.02], 0.9, {}, 5, 3);
  kit.block([0, 0, -deep / 2], [wide, BAR, deep], 7, wood);
  const pose = {
    hips: 0.93,
    feet: [
      [0.1, 0.08, 0.03],
      [-0.1, 0.08, -0.03],
    ],
    hands: [
      [0.24, 1.13, 0.34],
      [-0.16, 1.16, 0.32],
    ],
    curl: 1.1,
    nod: 0.12,
    glance: 0.2,
  } as const;
  const at: Spot = [0.12 + (rng() - 0.5) * 0.3, 0, -deep - 0.32];
  stage.person(keeper(stage), pose, at, 0.05, { sway: 0.01, rooted: 1 });
  kit.within([at[0], 0, at[2]], 0.05, () => {
    tumbler(kit, 'pint', [0.2, BAR + 0.02, 0.37], 0.5);
    kit.soft(0xe8e2d0, [-0.12, 1.08, 0.36], [0.13, 0.05, 0.1], 0.7, CLOTH, 8, 5);
  });
}

const CREAMY: Shade = 0xd9cdb2;

function cakes(kit: RoomKit, [x, y, z]: Spot, icing: Shade, sponge: Shade) {
  kit.lathe(
    IVORY,
    [x, y, z],
    [
      [0.07, 0],
      [0.06, 0.01],
      [0.016, 0.025],
      [0.014, 0.12],
      [0.15, 0.135],
      [0.155, 0.142],
      [0, 0.142],
    ],
    CHINA,
    18
  );
  const top = y + 0.142;
  const slice = (cx: number, _: number, cz: number) =>
    Math.atan2(cx, cz) > 0.3 && Math.atan2(cx, cz) < 1.1 ? sponge : undefined;
  kit.lathe(
    icing,
    [x, top, z],
    [
      [0.12, 0],
      [0.123, 0.05],
      [0.12, 0.088],
      [0.1, 0.095],
      [0, 0.093],
    ],
    { gloss: 0.25, marks: slice },
    20
  );
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2;
    kit.soft(
      0xb3202a,
      [x + Math.sin(turn) * 0.09, top + 0.086, z + Math.cos(turn) * 0.09],
      [0.026, 0.024, 0.026],
      1,
      { gloss: 0.7 },
      7,
      4
    );
  }
}

function buns(kit: RoomKit, rng: () => number, [x, y, z]: Spot, shade: Shade, size: number) {
  plateOf(kit, [x, y, z], IVORY, 0.14);
  for (let i = 0; i < 7; i++) {
    const turn = i * 1.047;
    const [out, up] = i < 6 ? [0.075, 0.006] : [0, 0.03];
    kit.soft(
      dim(shade, 0.85 + rng() * 0.3),
      [x + Math.sin(turn) * out, y + up, z + Math.cos(turn) * out],
      [size, size * 0.62, size],
      0.8,
      { ground: 'plaster', gloss: 0.15 },
      9,
      5
    );
  }
}

function coffeeMachine(kit: RoomKit, at: Spot) {
  const steel: Look = { ...METAL, gloss: 0.75 };
  kit.within(at, 0, () => {
    kit.box(0xa9aeb2, [0, 0.03, 0], [0.66, 0.1, 0.42], { ...steel, edge: 0.014 });
    kit.box(0x8a2f2a, [0, 0.13, -0.08], [0.64, 0.26, 0.26], { gloss: 0.75, edge: 0.03 });
    kit.box(0xb9bec2, [0, 0.38, -0.02], [0.68, 0.07, 0.4], { ...steel, edge: 0.02 });
    kit.sheet(0xc9ced2, [-0.28, 0.3, 0.052], [0.56, 0, 0], [0, 0.05, 0], steel);
    for (const x of [-0.17, 0.09]) {
      kit.post(0x9a9fa3, [x, 0.27, 0.1], 0.038, 0.06, steel, 10);
      kit.rod(0x1c1a19, [x, 0.275, 0.12], [x + 0.015, 0.25, 0.27], 0.013, { gloss: 0.5 }, 7);
      bits.mug(kit, IVORY, [x, 0.13, 0.11], 0.3, 0.75);
    }
    kit.disc(0xf1ece0, [0.24, 0.27, 0.053], 0.032, { gloss: 0.6 }, undefined, 12);
    for (const x of [-0.31, 0.31]) kit.rod(0xc9ced2, [x, 0.36, 0.13], [x * 0.98, 0.16, 0.19], 0.007, steel, 5);
    for (let i = 0; i < 9; i++)
      bits.mug(kit, i % 4 ? IVORY : 0x3f6c7c, [-0.26 + (i % 5) * 0.13, 0.45, -0.1 + Math.floor(i / 5) * 0.14], i, 0.8);
    for (const x of [-0.28, 0.28]) for (const z of [-0.16, 0.16]) kit.post(0x1c1a19, [x, 0, z], 0.018, 0.035, {}, 7);
  });
}

function cakeCounter(stage: Stage) {
  const { kit, rng } = stage;
  const [wide, deep, top] = [2.2, 0.58, 0.96];
  const painted: Look = { gloss: 0.35 };
  kit.box(CREAMY, [0, 0.1, -deep / 2 - 0.03], [wide - 0.04, top - 0.14, deep - 0.06], { ...painted, edge: 0.01 });
  kit.box(0x3a2a20, [0, 0, -deep / 2 - 0.05], [wide - 0.1, 0.11, deep - 0.12], WOOD);
  for (let i = 0; i < 5; i++)
    kit.panel(dim(CREAMY, 1.08), [(i - 2) * 0.43, 0.52, -0.06], [0.37, 0.68], 0.012, 0.022, painted);
  kit.box(OAK, [0, top - 0.045, -deep / 2], [wide + 0.04, 0.045, deep + 0.06], { ...WOOD, gloss: 0.6, edge: 0.014 });
  coffeeMachine(kit, [0.68, top, -0.32]);
  cakes(kit, [-0.86, top, -0.24], 0xf0dcd8, 0xd9a860);
  cakes(kit, [-0.52, top, -0.32], 0x4a2a1c, 0x6a3c22);
  buns(kit, rng, [-0.2, top, -0.2], 0xb8742e, 0.075);
  buns(kit, rng, [0.12, top, -0.18], 0xc98a4a, 0.068);
  kit.lathe(
    0xb8c4c6,
    [-0.02, top, -0.42],
    [
      [0.055, 0],
      [0.06, 0.02],
      [0.06, 0.15],
      [0.045, 0.17],
      [0.05, 0.18],
      [0, 0.182],
    ],
    { gloss: 1 },
    12
  );
  kit.block([0, 0, -deep / 2], [wide, top, deep], 7, CREAMY).block([0.68, top, -0.32], [0.66, 0.5, 0.42], 5);
  const pose = {
    hips: 0.93,
    feet: [
      [0.1, 0.08, 0.03],
      [-0.1, 0.08, -0.03],
    ],
    hands: [
      [0.2, 1.06, 0.36],
      [-0.2, 1.04, 0.34],
    ],
    curl: 1,
    nod: 0.14,
    glance: -0.2,
  } as const;
  const at: Spot = [-0.02, 0, -deep - 0.3];
  stage.person(keeper(stage), pose, at, -0.05, { sway: 0.01, rooted: 1 });
  kit.within([at[0], 0, at[2]], -0.05, () => cup(kit, [0.02, 1.02, 0.42], IVORY));
}

function cafeShelves(stage: Stage) {
  const { kit, rng } = stage;
  print(kit, 'menu', [-0.46, 1.5, 0.02], [1.2, 0.8], 0.1);
  kit.border(OAK, [-0.46, 1.9, 0], [1.3, 0.9], 0.055, 0.032, WOOD);
  kit.box(CREAMY, [0, 0, 0.2], [2.1, 0.88, 0.4], { gloss: 0.35, edge: 0.01 });
  kit.box(OAK, [0, 0.88, 0.21], [2.16, 0.035, 0.44], { ...WOOD, edge: 0.01 });
  kit.within([0.72, 0, 0.01], 0, () => {
    for (const y of [1.42, 1.78, 2.14]) {
      shelfOf(
        stage,
        0.78,
        y,
        0.2,
        (x) => {
          if (y < 1.5) bits.mug(kit, rng() < 0.7 ? IVORY : 0x3f6c7c, [x, y, 0.11], rng() * 3);
          else tin(kit, rng, [x, y, 0.1]);
        },
        y < 1.5 ? 0.115 : 0.15
      );
      for (const x of [-0.3, 0.3]) kit.rod(INK, [x, y - 0.03, 0.16], [x, y - 0.14, 0.01], 0.006, METAL, 5);
    }
  });
  for (const x of [-0.8, -0.62, -0.44]) tin(kit, rng, [x, 0.915, 0.18]);
  bits.plant(kit, rng, 'fern', [0.2, 0.915, 0.2], 0.3, { pot: 0xa85f3f });
  kit.block([0, 0, 0.2], [2.1, 0.9, 0.4], 6, CREAMY);
}

function tin(kit: RoomKit, rng: () => number, [x, y, z]: Spot) {
  const shade = bits.spine(rng);
  const [r, tall] = [0.048 + rng() * 0.012, 0.13 + rng() * 0.07];
  kit.lathe(
    shade,
    [x, y, z],
    [
      [r, 0],
      [r, tall],
      [r + 0.003, tall],
      [r + 0.003, tall + 0.022],
      [0, tall + 0.024],
    ],
    { gloss: 0.6 },
    11
  );
  kit.sheet(IVORY, [x - r * 0.55, y + tall * 0.3, z + r * 0.94], [r * 1.1, 0, 0], [0, tall * 0.42, 0], {});
}

function hangings(stage: Stage) {
  const { plan, kit } = stage;
  const pub = plan.trade === 'pub';
  const { depth } = plan;
  stage.onWall('right', depth - 1.5, () => {
    if (pub) dartBoard(kit);
    else framed(kit, 'coffee', [0, 1.5], INK, { wide: 0.03 });
  });
  stage.onWall('left', 1.5, () => {
    print(kit, 'specials', [0, 1.42, 0.02], [0.7, 0.9], 0.1);
    kit.border(OAK, [0, 1.87, 0], [0.8, 1], 0.055, 0.03, WOOD);
  });
  stage.onWall('right', depth - 3.1, () => framed(kit, pub ? 'ship' : 'fruit', [0, 1.55], GILT, { wide: 0.05 }));
  stage.onWall('left', 3.1, () => framed(kit, pub ? 'hound' : 'hills', [0, 1.55], WALNUT, { wide: 0.045 }));
}

function dartBoard(kit: RoomKit) {
  kit.box(WALNUT, [0, 1.4, 0.02], [0.74, 0.74, 0.04], { ...WOOD, edge: 0.012 });
  kit.lathe(
    0x17130f,
    [0, 1.77, 0.04],
    [
      [0.235, 0],
      [0.235, 0.026],
      [0.225, 0.032],
    ],
    { gloss: 0.1, turn: [Math.PI / 2, 0, 0] },
    22
  );
  kit.disc(0xffffff, [0, 1.77, 0.073], 0.228, { ground: 'print', gloss: 0.05 }, cellOf('darts'), 22);
  for (const [x, y, hue] of [
    [0.03, 1.8, 0xc23a34],
    [-0.05, 1.75, 0x3f6c7c],
    [0.075, 1.72, 0xd9a23a],
  ]) {
    kit.rod(0xb9bdbf, [x, y, 0.074], [x, y + 0.008, 0.13], 0.004, METAL, 5);
    kit.rod(hue, [x, y + 0.008, 0.13], [x, y + 0.014, 0.17], 0.009, {}, 4);
  }
}

const customers = (stage: Stage, slot = 0) => {
  const { kit, plan, rng } = stage;
  const drinks = plan.trade === 'pub' ? 'pint' : 'cup';
  const top = 1.03;
  kit.lathe(
    0x24211f,
    [0, 0, -0.3],
    [
      [0.21, 0],
      [0.2, 0.02],
      [0.035, 0.05],
      [0.028, 0.97],
      [0.1, 1],
    ],
    METAL,
    12
  );
  kit.lathe(
    0x7a5232,
    [0, 0, -0.3],
    [
      [0.28, 1],
      [0.3, 1.01],
      [0.295, top],
      [0, top],
    ],
    { ...WOOD, gloss: 0.6 },
    20
  );
  kit.block([0, 0.98, -0.3], [0.56, 0.05, 0.56], 7);
  const [left, right] = slot % 2 ? [7, 3] : [10, 4];
  for (const [who, side] of [
    [left, -1],
    [right, 1],
  ] as const) {
    tumbler(kit, drinks, [side * 0.1, top, -0.24], 0.8);
    const pose = {
      hips: 0.93,
      feet: [
        [0.1, 0.08, 0.03],
        [-0.1, 0.08, -0.03],
      ],
      hands: [
        [0.16, 1.08, 0.3],
        [-0.14, 1.1, 0.28],
      ],
      curl: 1.2,
      nod: 0.1,
      glance: side * (0.2 + rng() * 0.2),
    } as const;
    stage.person(indoors(who), pose, [side * 0.46, 0, -0.18], side * -1.85, {
      grain: 'far',
      sway: 0.01,
      rooted: 1,
    });
  }
};

export const TRADE_THINGS = {
  pub: { counter: bar, customers },
  cafe: { counter: cakeCounter, customers },
} as const;

export function tradeWalls(stage: Stage) {
  const { plan } = stage;
  for (const { what, x } of plan.stood)
    if (what === 'counter') stage.onWall('back', x, () => (plan.trade === 'pub' ? backBar : cafeShelves)(stage));
  hangings(stage);
}
