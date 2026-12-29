import { type StillPose, seated } from './still-figure';
import * as bits from './window-bits';
import { CLOTH, framed, GILT, HIDE, INK, IVORY, lying, METAL, OAK, print, STEEL, WALNUT, WOOD } from './window-bits';
import { dim, type Look, type Shade, type Spot } from './window-kit';
import { indoors } from './window-looks';
import type { HANGINGS, THINGS } from './window-plan';
import { cellOf, type PrintName, sizeOf } from './window-prints';
import type { Stage } from './window-stage';

const TYPING: Partial<StillPose> = { lean: 0.16, nod: 0.24 };

function worker(stage: Stage, who: number, [x, z]: readonly [number, number], glance: number, top = 0.76) {
  const reach = 0.42;
  const pose = seated(0.47, {
    ...TYPING,
    glance,
    turn: glance * 0.2,
    hands: [
      [0.17, top + 0.055, reach],
      [-0.15, top + 0.055, reach + 0.02],
    ],
    curl: 0.9,
  });
  stage.person(indoors(who), pose, [x, 0, z], 0, { rooted: 0.7, sway: 0.008 });
  stage.kit.block([x, 0.45, z], [0.44, 0.95, 0.3], 5);
}

function pedestalDesk(stage: Stage, wood: Shade, wide: number) {
  const { kit } = stage;
  const deep = 0.8;
  for (const side of [-1, 1]) {
    const x = side * (wide / 2 - 0.26);
    kit.box(wood, [x, 0.06, -deep / 2], [0.44, 0.64, deep - 0.1], WOOD);
    kit.box(dim(wood, 0.8), [x, 0, -deep / 2], [0.47, 0.075, deep - 0.06], { ...WOOD, edge: 0.014 });
    kit.panel(dim(wood, 1.12), [x, 0.4, -0.05], [0.33, 0.46], 0.012, 0.024, WOOD);
    kit.within([x + side * 0.22, 0, -deep / 2], (side * Math.PI) / 2, () => {
      for (const at of [-0.17, 0.17]) kit.panel(dim(wood, 1.1), [at, 0.4, 0], [0.29, 0.46], 0.01, 0.022, WOOD);
    });
  }
  kit.box(dim(wood, 0.86), [0, 0.2, -0.13], [wide - 0.95, 0.5, 0.025], WOOD);
  kit.panel(dim(wood, 1.05), [0, 0.45, -0.117], [wide - 1.12, 0.36], 0.01, 0.024, WOOD);
  kit.box(wood, [0, 0.66, -deep / 2], [wide - 0.06, 0.05, deep - 0.05], { ...WOOD, edge: 0.01 });
  kit.box(dim(wood, 1.15), [0, 0.7, -deep / 2], [wide, 0.034, deep], { ...WOOD, edge: 0.012 });
  kit.block([0, 0, -deep / 2], [wide, 0.73, deep], 7);
}

function desk(stage: Stage) {
  const { kit, rng, plan, folk } = stage;
  const wood = 0x5d3c26;
  pedestalDesk(stage, wood, 1.72);
  const top = 0.736;
  kit.sheet(0x24483a, [-0.52, top, -0.14], [1.04, 0, 0], [0, 0, -0.52], { ground: 'leather', gloss: 0.4 });
  bits.bankerLamp(kit, [0.62, top, -0.3], plan.light > 0);
  if (plan.light > 0) kit.lamp([0.62, top + 0.22, -0.3], [1, 0.75, 0.45], 0.55, 5);
  bits.telephone(kit, [-0.68, top, -0.34], 0.5);
  bits.paperPile(kit, rng, [-0.34, top, -0.24], 'report', 0.034, 0.24);
  lying(kit, 'page', [0.02, top + 0.004, -0.3], -0.32);
  lying(kit, 'mugOne', [0.24, top + 0.007, -0.2], 0.4);
  lying(kit, 'plan', [0.28, top + 0.004, -0.46], 0.18, 0.9);
  bits.folder(kit, 0xc9a566, [-0.72, top, -0.62], -0.1);
  bits.folder(kit, 0xb98a4a, [-0.71, top + 0.02, -0.61], 0.12);
  bits.mug(kit, 0xb8433a, [0.4, top, -0.2], 0.9);
  bits.penPot(kit, rng, [0.36, top, -0.63], 0x3a2c22);
  kit.box(GILT, [-0.02, top, -0.075], [0.26, 0.012, 0.05], { ...METAL, edge: 0.003 });
  worker(stage, folk.length ? 10 : 2, [-0.16, -1.04], 0.12);
  bits.deskChair(kit, [-0.16, 0, -1.08], 0, 0x3f2a22, 1.12);
}

function bureau(stage: Stage) {
  const { kit, rng, plan, folk } = stage;
  const wood = 0x9c7a50;
  const top = 0.736;
  kit.box(wood, [0, 0.7, -0.4], [1.72, 0.034, 0.8], { ...WOOD, edge: 0.01 });
  for (const side of [-1, 1]) {
    for (const z of [-0.06, -0.74]) kit.rod(0x2a2c31, [side * 0.78, 0, z], [side * 0.78, 0.7, z], 0.02, METAL, 6);
    kit.rod(0x2a2c31, [side * 0.78, 0.68, -0.06], [side * 0.78, 0.68, -0.74], 0.016, METAL, 6);
  }
  kit.box(0xd5d2c8, [0, 0.32, -0.1], [1.5, 0.36, 0.018], { edge: 0.006, gloss: 0.3 });
  kit.box(0x5a636b, [0.56, 0.05, -0.42], [0.42, 0.58, 0.6], { gloss: 0.4 });
  kit
    .block([0, 0.3, -0.1], [1.5, 0.4, 0.04], 7)
    .block([0, 0.69, -0.4], [1.72, 0.05, 0.8], 7)
    .block([0.56, 0, -0.42], [0.42, 0.62, 0.6], 6);
  bits.monitor(kit, [0.44, top, -0.4], -0.95, 'screenList', plan.light > 0);
  if (plan.light > 0) kit.lamp([0.2, top + 0.3, -0.5], [0.5, 0.72, 1], 0.32, 6);
  kit.box(0x2a2c31, [-0.14, top, -0.56], [0.43, 0.016, 0.15], { edge: 0.005, gloss: 0.3 });
  lying(kit, 'keyboard', [-0.14, top + 0.019, -0.56], Math.PI);
  bits.paperPile(kit, rng, [-0.62, top, -0.26], 'memo', 0.05, 0.14);
  bits.paperPile(kit, rng, [-0.62, top, -0.6], 'rota', 0.02, -0.2);
  lying(kit, 'page', [-0.24, top + 0.004, -0.2], 0.2);
  bits.mug(kit, 0x3b6b7a, [0.02, top, -0.2], 0.2);
  bits.plant(kit, rng, 'fern', [0.74, top, -0.16], 0.24, { pot: 0xd8cfb8 });
  bits.penPot(kit, rng, [-0.38, top, -0.68]);
  worker(stage, folk.length > 1 ? 0 : 3, [-0.16, -1.02], -0.25);
  bits.deskChair(kit, [-0.16, 0, -1.06], 0, 0x4b5663, 1);
}

function drawing(stage: Stage) {
  const { kit, rng, plan } = stage;
  const lit = plan.light > 0;
  const back = -1.35;
  kit.within([0, 0, back + 0.75], 0, () => {
    kit.box(0x6d4a30, [0, 0.7, -0.375], [1.72, 0.036, 0.75], { ...WOOD, edge: 0.01 });
    for (const side of [-1, 1]) {
      kit.box(0x5c3e28, [side * 0.8, 0, -0.375], [0.04, 0.7, 0.68], WOOD);
      kit.block([side * 0.8, 0, -0.375], [0.06, 0.7, 0.68], 6);
    }
    kit.box(0x5c3e28, [0, 0.28, -0.7], [1.56, 0.42, 0.02], WOOD);
    kit.box(0x6d4a30, [0.56, 0.09, -0.4], [0.42, 0.58, 0.62], WOOD);
    for (const y of [0.13, 0.32, 0.51]) {
      kit.panel(0x7a5538, [0.56, y + 0.08, -0.088], [0.38, 0.165], 0.012, 0.01, WOOD);
      kit.rod(0xb98d3e, [0.5, y + 0.09, -0.066], [0.62, y + 0.09, -0.066], 0.006, METAL, 5);
    }
    kit.block([0, 0.69, -0.375], [1.72, 0.05, 0.75], 7).block([0.56, 0.05, -0.4], [0.42, 0.62, 0.62], 6);
    const top = 0.738;
    bits.monitor(kit, [-0.42, top, -0.44], 0.16, 'screenMap', lit);
    bits.monitor(kit, [0.18, top, -0.46], -0.12, 'screenList', lit);
    if (lit) kit.lamp([-0.12, top + 0.28, -0.12], [0.45, 0.68, 1], 0.4, 4.5);
    kit.box(0x2a2c31, [-0.14, top, -0.14], [0.43, 0.016, 0.15], { edge: 0.005, gloss: 0.3 });
    lying(kit, 'keyboard', [-0.14, top + 0.019, -0.14]);
    bits.paperPile(kit, rng, [0.62, top, -0.2], 'report', 0.045, -0.16);
    lying(kit, 'plan', [-0.6, top + 0.004, -0.16], 0.12, 0.8);
    for (let i = 0; i < 4; i++) binder(stage, 0.52 + i * 0.075, top, -0.5, i);
    bits.mug(kit, 0xd9a648, [0.3, top, -0.14], 0.4);
  });
  bits.deskChair(kit, [-0.2 + (rng() - 0.5) * 0.2, 0, -0.34], Math.PI + 0.5 * (rng() - 0.3), 0x5a2f34, 0.98);
}

const BINDERS: readonly Shade[] = [0x2f4a63, 0x7a2f2c, 0x3b5a44, 0x24262a, 0xb58a3c, 0x5a4a6a];

function binder({ kit }: Stage, x: number, y: number, z: number, which: number, tall = 0.315) {
  const wide = 0.066;
  kit.box(BINDERS[which % BINDERS.length], [x, y, z - 0.13], [wide, tall, 0.26], { open: true, gloss: 0.3 });
  kit.sheet(0xefe8d8, [x - 0.022, y + tall * 0.42, z + 0.002], [0.044, 0, 0], [0, tall * 0.42, 0], { gloss: 0.05 });
  kit.sheet(INK, [x - 0.015, y + tall * 0.68, z + 0.004], [0.03, 0, 0], [0, 0.012, 0], {});
  kit.disc(STEEL, [x, y + tall * 0.16, z + 0.003], 0.013, METAL, undefined, 6);
}

function meeting(stage: Stage) {
  const { kit, rng } = stage;
  const at: Spot = [-0.06, 0, -0.78];
  kit.within(at, 0, () => {
    kit.lathe(
      dim(OAK, 0.8),
      [0, 0, 0],
      [
        [0.36, 0],
        [0.34, 0.04],
        [0.12, 0.09],
        [0.09, 0.3],
        [0.13, 0.6],
        [0.3, 0.69],
      ],
      WOOD,
      14
    );
    const top: Look = { ...WOOD, gloss: 0.6 };
    kit.lathe(
      OAK,
      [0, 0, 0],
      [
        [0.72, 0.692],
        [0.75, 0.7],
        [0.756, 0.72],
        [0.74, 0.733],
        [0, 0.733],
      ],
      top,
      28
    );
    kit.block([0, 0.68, 0], [1.3, 0.06, 1.3], 7);
    lying(kit, 'map', [-0.12, 0.74, 0.1], 0.2, 0.52);
    lying(kit, 'mugTwo', [0.36, 0.742, 0.22], -0.4);
    lying(kit, 'mugThree', [0.44, 0.744, 0.02], 0.3);
    bits.folder(kit, 0xc9a566, [-0.02, 0.735, -0.42], 2.9);
    for (const [x, z, shade] of [
      [0.2, -0.24, 0xe9e1cf],
      [-0.5, -0.2, 0x3b6b7a],
      [0.1, 0.52, 0xb8433a],
    ] as const)
      bits.mug(kit, shade, [x, 0.735, z], x * 5);
    kit.lathe(
      0xbfc9cc,
      [-0.22, 0.735, -0.3],
      [
        [0.055, 0],
        [0.07, 0.05],
        [0.05, 0.17],
        [0.042, 0.2],
        [0.052, 0.23],
      ],
      { gloss: 0.9 },
      12
    );
  });
  const seats: readonly (readonly [number, number, number])[] = [
    [-0.72, -0.24, 2.5],
    [0.62, -0.18, -2.45],
    [-0.8, -1.3, 0.75],
    [0.64, -1.38, -0.65],
  ];
  for (const [x, z, turn] of seats) bits.chair(kit, [x, 0, z], turn + (rng() - 0.5) * 0.3, 0x4a3426, 0x4b5663);
}

function chesterfield(stage: Stage) {
  const { kit, rng } = stage;
  const hide = 0x6a2a24;
  const look: Look = { ...HIDE, gloss: 0.6 };
  const z = -1.12;
  kit.box(dim(hide, 0.75), [0, 0.1, z], [1.7, 0.22, 0.78], { ...look, edge: 0.04 });
  for (const x of [-0.46, 0.46]) kit.soft(hide, [x, 0.3, z + 0.06], [0.9, 0.18, 0.68], 0.3, look, 16, 6);
  kit.soft(hide, [0, 0.28, z - 0.33], [1.76, 0.48, 0.24], 0.3, look, 18, 6);
  kit.soft(hide, [0, 0.68, z - 0.35], [1.94, 0.17, 0.27], 0.75, look, 20, 7);
  for (const side of [-1, 1]) {
    kit.box(hide, [side * 0.91, 0.1, z], [0.17, 0.5, 0.8], { ...look, edge: 0.05 });
    kit.rod(hide, [side * 0.92, 0.66, z - 0.4], [side * 0.92, 0.66, z + 0.41], 0.115, look, 12);
    kit.disc(dim(hide, 1.15), [side * 0.92, 0.66, z + 0.413], 0.112, look, undefined, 14);
    for (const deep of [-0.32, 0.34])
      kit.lathe(
        WALNUT,
        [side * 0.84, 0, z + deep],
        [
          [0.022, 0],
          [0.04, 0.05],
          [0.03, 0.11],
        ],
        WOOD,
        8
      );
  }
  for (const [row, count] of [
    [0.62, 9],
    [0.5, 8],
  ])
    for (let i = 0; i < count; i++)
      kit.soft(
        dim(hide, 0.5),
        [((i + 0.5) / count - 0.5) * 1.62, row, z - 0.215],
        [0.024, 0.024, 0.014],
        1,
        look,
        6,
        4
      );
  kit.block([0, 0.08, z], [1.9, 0.4, 0.8], 7).block([0, 0.4, z - 0.34], [1.9, 0.42, 0.24], 7);
  kit.soft(0x2f4a5a, [-0.6, 0.47, z - 0.13], [0.42, 0.4, 0.16], 0.45, { ...CLOTH, turn: [-0.35, 0.3, 0.1] }, 12, 7);

  const table = -0.36;
  kit.box(WALNUT, [0, 0.38, table], [1.02, 0.035, 0.5], { ...WOOD, edge: 0.012 });
  kit.box(dim(WALNUT, 0.9), [0, 0.14, table], [0.9, 0.02, 0.4], WOOD);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kit.rod(WALNUT, [sx * 0.46, 0, table + sz * 0.2], [sx * 0.45, 0.38, table + sz * 0.19], 0.018, WOOD, 6);
  kit.block([0, 0.36, table], [1.02, 0.05, 0.5], 6);
  bits.paperPile(kit, rng, [-0.3, 0.415, table], 'report', 0.03, 0.3);
  lying(kit, 'mugFour', [-0.04, 0.42, table + 0.08], -0.2);
  lying(kit, 'mugOne', [0.12, 0.422, table - 0.04], 0.5);
  bits.mug(kit, 0xe9e1cf, [0.36, 0.415, table + 0.1], 0.3);
  bits.mug(kit, 0x3b6b7a, [0.32, 0.415, table - 0.12], 2.2);
  bits.bookPile(kit, rng, [-0.2, 0.16, table], 3);
}

export const OFFICE_THINGS: Record<(typeof THINGS)['office'][number], (stage: Stage) => void> = {
  desk,
  bureau,
  drawing,
  meeting,
  chesterfield,
};

function cupboard({ kit }: Stage, wood: Shade, wide: number, tall: number, deep: number, doors: number) {
  kit.box(dim(wood, 0.75), [0, 0, deep / 2 - 0.02], [wide - 0.04, 0.07, deep - 0.06], { ...WOOD, edge: 0 });
  kit.box(wood, [0, 0.065, deep / 2], [wide, tall - 0.095, deep], WOOD);
  kit.box(dim(wood, 1.12), [0, tall - 0.032, deep / 2 + 0.01], [wide + 0.05, 0.032, deep + 0.03], {
    ...WOOD,
    edge: 0.01,
  });
  const each = wide / doors;
  for (let i = 0; i < doors; i++) {
    const x = (i + 0.5) * each - wide / 2;
    kit.panel(dim(wood, 1.06), [x, tall / 2 + 0.015, deep], [each - 0.03, tall - 0.16], 0.014, 0.006, WOOD);
    kit.panel(dim(wood, 1.12), [x, tall / 2 + 0.015, deep + 0.014], [each - 0.14, tall - 0.28], 0.008, 0.02, WOOD);
    const side = i % 2 ? -1 : 1;
    kit.soft(0xb98d3e, [x + side * (each / 2 - 0.05), tall / 2, deep + 0.028], [0.03, 0.03, 0.026], 1, METAL, 8, 5);
  }
  kit.block([0, 0, deep / 2], [wide, tall, deep], 7);
  return tall;
}

function binders(stage: Stage) {
  const { kit, rng } = stage;
  const [wide, tall, deep] = [1.4, 2.06, 0.36];
  for (const x of [-1, 1])
    for (const z of [0.02, deep - 0.02])
      kit.box(STEEL, [x * (wide / 2 - 0.015), 0, z], [0.03, tall, 0.03], { ...METAL, edge: 0 });
  for (let row = 0; row < 6; row++) {
    const y = 0.08 + row * 0.392;
    kit.box(STEEL, [0, y, deep / 2], [wide, 0.024, deep], { ...METAL, edge: 0.004 });
    if (row === 5) break;
    kit.block([0, y, deep / 2], [wide - 0.04, 0.34, deep], 3);
    const boxed = (row + stage.plan.seed) % 5;
    if (boxed === 0) {
      for (let i = 0; i < 3; i++) box(stage, [(i - 1) * 0.44, y + 0.024, deep / 2], 0.27);
      continue;
    }
    let x = -wide / 2 + 0.07;
    while (x < wide / 2 - 0.06) {
      if (rng() < 0.12) {
        x += 0.09;
        continue;
      }
      binder(stage, x, y + 0.024, deep - 0.03, Math.floor(rng() * 6), 0.3);
      x += 0.0705;
    }
  }
  box(stage, [-0.3, 0.08 + 5 * 0.392 + 0.024, deep / 2], 0.26);
}

function box({ kit, rng }: Stage, [x, y, z]: Spot, tall: number) {
  const card = dim(0xb48a58, 0.9 + rng() * 0.2);
  kit.box(card, [x, y, z], [0.39, tall - 0.04, 0.3], { edge: 0.004, gloss: 0.03 });
  kit.box(dim(card, 1.1), [x, y + tall - 0.075, z], [0.41, 0.075, 0.32], { edge: 0.004, gloss: 0.03 });
  kit.sheet(0xefe8d8, [x - 0.08, y + tall * 0.24, z + 0.153], [0.16, 0, 0], [0, 0.075, 0], {});
  for (const row of [0.05, 0.025])
    kit.sheet(INK, [x - 0.06, y + tall * 0.24 + row, z + 0.155], [0.12 - row, 0, 0], [0, 0.009, 0], {});
}

function whiteboard(stage: Stage) {
  const { kit, rng } = stage;
  print(kit, 'board', [0, 0.98, 0.022], undefined, 0.55);
  kit.border(0xc9cdd0, [0, 1.44, 0], [1.52, 1], 0.04, 0.032, METAL);
  kit.box(0xc9cdd0, [0, 0.94, 0.045], [1.1, 0.014, 0.07], { ...METAL, edge: 0.004 });
  for (const [i, ink] of [0xa3231f, 0x26415f, 0x2f7a4a].entries())
    kit.rod(ink, [-0.3 + i * 0.16, 0.963, 0.05], [-0.18 + i * 0.16, 0.963, 0.052], 0.008, { gloss: 0.4 }, 6);
  for (const x of [-0.36, 0.36]) {
    kit.box(0x737b74, [x, 0, 0.23], [0.68, 0.7, 0.44], { ...METAL, gloss: 0.35 });
    for (const y of [0.05, 0.37]) {
      kit.panel(0x7e8680, [x, y + 0.145, 0.45], [0.63, 0.29], 0.01, 0.006, { ...METAL, gloss: 0.35 });
      kit.rod(0xb9bdbf, [x - 0.07, y + 0.21, 0.474], [x + 0.07, y + 0.21, 0.474], 0.007, METAL, 5);
      kit.sheet(0xefe8d8, [x - 0.05, y + 0.095, 0.4625], [0.1, 0, 0], [0, 0.045, 0], {});
    }
  }
  kit.block([0, 0, 0.23], [1.4, 0.7, 0.44], 7);
  bits.plant(kit, rng, 'ivy', [0.56, 0.7, 0.24], 0.4, { pot: 0xd8cfb8 });
  bits.bookPile(kit, rng, [-0.5, 0.7, 0.24], 4);
  bits.paperPile(kit, rng, [-0.12, 0.7, 0.26], 'memo', 0.05, 0.2);
}

function map(stage: Stage) {
  const { kit, rng } = stage;
  framed(kit, 'map', [0, 1.08], 0x4b2f1d, { wide: 0.055 });
  bits.clock(kit, [0.46, 2.28]);
  const top = cupboard(stage, OAK, 1.4, 0.82, 0.42, 3);
  bits.bookRow(kit, rng, [-0.36, top, 0.2], 0.5, 0.24);
  bits.bookPile(kit, rng, [0.02, top, 0.22], 3);
  bits.plant(kit, rng, 'fern', [0.46, top, 0.2], 0.3, { pot: 0x3f6c7c });
}

const DOORS: readonly PrintName[] = ['doorChief', 'doorRecords', 'doorLost'];

function door(stage: Stage) {
  const { kit, plan } = stage;
  const [frame, leaf] = [0x6b4629, 0x8a5f3c];
  for (const x of [-1, 1]) kit.box(frame, [x * 0.505, 0, 0.038], [0.11, 2.2, 0.076], { ...WOOD, edge: 0.014 });
  kit.box(frame, [0, 2.12, 0.044], [1.18, 0.13, 0.09], { ...WOOD, edge: 0.016 });
  kit.box(dim(frame, 1.1), [0, 2.24, 0.045], [1.26, 0.035, 0.1], { ...WOOD, edge: 0.01 });
  kit.box(leaf, [0, 0.01, 0.024], [0.92, 2.12, 0.048], { ...WOOD, edge: 0 });
  for (const x of [-0.2, 0.2]) {
    kit.border(dim(leaf, 0.86), [x, 0.47, 0.048], [0.34, 0.66], 0.03, 0.01, WOOD);
    kit.panel(dim(leaf, 1.08), [x, 0.47, 0.048], [0.27, 0.59], 0.011, 0.03, WOOD);
  }
  kit.border(dim(leaf, 0.8), [0, 1.44, 0.048], [0.76, 1.06], 0.042, 0.018, WOOD);
  const name = DOORS[plan.seed % DOORS.length];
  print(kit, name, [0, 0.95, 0.054], [0.68, 0.98], 0.7);
  kit.box(0xb98d3e, [0.415, 0.88, 0.052], [0.05, 0.22, 0.008], { ...METAL, edge: 0.003 });
  kit.rod(0xb98d3e, [0.415, 1, 0.055], [0.415, 1, 0.095], 0.01, METAL, 6);
  kit.soft(0xb98d3e, [0.415, 0.97, 0.11], [0.06, 0.06, 0.05], 1, METAL, 10, 6);
  bits.coatStand(kit, [-0.71, 0, 0.31], 1, 0x5a5040, 0x3a3028);
}

const STRINGS: readonly (readonly [number, number, number, number])[] = [
  [-0.5, 1.96, -0.16, 1.72],
  [-0.16, 1.72, 0.22, 1.99],
  [0.22, 1.99, 0.53, 1.62],
  [-0.16, 1.72, 0.08, 1.4],
  [0.08, 1.4, 0.53, 1.62],
  [-0.5, 1.96, -0.5, 1.46],
];

function evidence(stage: Stage) {
  const { kit, rng } = stage;
  kit.sheet(0xb48a5a, [-0.72, 1.16, 0.016], [1.44, 0, 0], [0, 0.98, 0], { ground: 'plaster', gloss: 0.02 });
  kit.border(OAK, [0, 1.65, 0], [1.56, 1.08], 0.06, 0.036, WOOD);
  const pinned: readonly (readonly [PrintName, number, number, number, number])[] = [
    ['plan', -0.14, 1.52, 0.8, 0.03],
    ['mugOne', -0.5, 1.8, 1.1, -0.06],
    ['mugTwo', 0.22, 1.83, 1, 0.05],
    ['mugThree', 0.53, 1.47, 1, -0.07],
    ['mugFour', -0.5, 1.28, 1, 0.06],
    ['page', 0.5, 1.75, 0.8, 0.04],
    ['envelope', 0.1, 1.28, 0.95, -0.05],
    ['report', 0.32, 1.22, 0.75, 0.05],
    ['photoOne', -0.3, 1.24, 0.9, -0.03],
  ];
  for (const [i, [name, x, y, scale, tilt]] of pinned.entries()) {
    const [w, h] = sized(name, scale);
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
    kit.sheet(
      0xffffff,
      [x - (w / 2) * c, y - (w / 2) * s, 0.024 + i * 0.0006],
      [w * c, w * s, 0],
      [-h * s, h * c, 0.012],
      { ground: 'print', gloss: 0.12 },
      cellOf(name)
    );
    kit.soft([0.55, 0.04, 0.03], [x - s * h, y + h - 0.02, 0.036], [0.018, 0.018, 0.018], 1, { gloss: 0.7 }, 6, 4);
  }
  for (const [x0, y0, x1, y1] of STRINGS)
    kit.rod([0.62, 0.05, 0.04], [x0, y0, 0.05], [x1, y1, 0.05], 0.0032, { ground: 'wool' }, 4);
  kit.box(0x5a3a26, [0, 0.72, 0.24], [1.5, 0.04, 0.48], { ...WOOD, edge: 0.01 });
  for (const sx of [-1, 1])
    for (const z of [0.06, 0.42]) kit.box(0x4a2f1f, [sx * 0.7, 0, z], [0.055, 0.72, 0.055], WOOD);
  kit.block([0, 0.7, 0.24], [1.5, 0.06, 0.48], 7);
  box(stage, [-0.46, 0.76, 0.22], 0.28);
  box(stage, [-0.44, 0, 0.24], 0.3);
  box(stage, [0.06, 0, 0.22], 0.28);
  bits.paperPile(kit, rng, [0.02, 0.76, 0.28], 'report', 0.06, 0.12);
  bits.bankerLamp(kit, [0.5, 0.76, 0.2], stage.plan.light > 0, 0x1f4660);
}

function portraits(stage: Stage) {
  const { kit } = stage;
  framed(kit, 'officer', [-0.6, 1.5], GILT, { wide: 0.06 });
  framed(kit, 'judge', [0, 1.58], GILT, { wide: 0.065, scale: 1.06 });
  framed(kit, 'inspector', [0.6, 1.5], GILT, { wide: 0.06 });
  for (const x of [-0.6, 0, 0.6])
    kit.sheet(0xb98d3e, [x - 0.07, x ? 1.36 : 1.42, 0.012], [0.14, 0, 0], [0, 0.035, 0], METAL);
  bits.radiator(kit, [0, 0, 0.02], 1.24, 0.72);
  kit.box(IVORY, [0, 0.78, 0.13], [1.4, 0.03, 0.24], { ...WOOD, edge: 0.008 });
  kit.lathe(
    0xb98d3e,
    [-0.42, 0.81, 0.13],
    [
      [0.05, 0],
      [0.045, 0.015],
      [0.014, 0.03],
      [0.018, 0.09],
      [0.075, 0.13],
      [0.09, 0.2],
      [0.084, 0.2],
      [0.05, 0.15],
      [0, 0.14],
    ],
    METAL,
    14
  );
  bits.bookPile(kit, stage.rng, [0.44, 0.81, 0.13], 3);
}

function pigeonholes(stage: Stage) {
  const { kit, rng } = stage;
  const [wide, low, tall, deep, columns, rows] = [1.36, 0.84, 1.24, 0.32, 6, 5];
  const wood = 0x7a5232;
  cupboard(stage, wood, wide, low, 0.42, 4);
  const board: Look = { ...WOOD, gloss: 0.3 };
  kit.sheet(dim(wood, 0.5), [-wide / 2, low, 0.02], [wide, 0, 0], [0, tall, 0], board);
  for (let i = 0; i <= columns; i++)
    kit.box(wood, [(i / columns - 0.5) * (wide - 0.02), low, deep / 2], [0.018, tall, deep], { ...board, edge: 0 });
  for (let i = 0; i <= rows; i++)
    kit.box(wood, [0, low + (i / rows) * (tall - 0.018), deep / 2], [wide, 0.018, deep], { ...board, edge: 0 });
  kit.box(dim(wood, 1.15), [0, low + tall, deep / 2], [wide + 0.07, 0.04, deep + 0.05], { ...WOOD, edge: 0.012 });
  kit.block([0, low, deep / 2], [wide, tall, deep], 4);
  for (let i = 0; i < columns; i++)
    for (let row = 0; row < rows; row++) {
      const x = ((i + 0.5) / columns - 0.5) * (wide - 0.02);
      const y = low + (row / rows) * (tall - 0.018) + 0.018;
      const what = rng();
      if (what < 0.22) continue;
      if (what < 0.5) {
        const pile = 0.03 + rng() * 0.09;
        kit.box(0xe4ddcb, [x, y, deep / 2 + 0.03], [0.17, pile, 0.22], { edge: 0, gloss: 0.02 });
        for (let k = 1; k < 4; k++)
          kit.sheet(
            dim(0xb7ad98, 0.8),
            [x - 0.085, y + (pile * k) / 4, deep / 2 + 0.143],
            [0.17, 0, 0],
            [0, 0.0025, 0],
            {}
          );
      } else if (what < 0.72) {
        for (let k = 0; k < 4; k++) {
          const at: Spot = [x - 0.06 + (k % 3) * 0.058, y + 0.026 + Math.floor(k / 3) * 0.05, 0.06];
          kit.rod(
            dim(0xe9dfc8, 0.85 + rng() * 0.2),
            at,
            [at[0], at[1], deep - 0.02 - rng() * 0.05],
            0.025,
            { gloss: 0.03 },
            8
          );
          kit.disc(0x8f8266, [at[0], at[1], deep - 0.02], 0.022, {}, undefined, 8);
        }
      } else {
        for (let k = 0; k < 4; k++)
          kit.box(bits.spine(rng), [x - 0.07 + k * 0.04, y, deep / 2 + 0.02], [0.034, 0.15 + rng() * 0.05, 0.22], {
            open: true,
            gloss: 0.2,
          });
      }
    }
}

function notices(stage: Stage) {
  const { kit, rng } = stage;
  bits.clock(kit, [0, 2.36]);
  kit.sheet(0x3a5446, [-0.62, 1.12, 0.014], [1.24, 0, 0], [0, 0.94, 0], { ground: 'cloth', gloss: 0.02 });
  kit.border(0x4a2e1e, [0, 1.59, 0], [1.34, 1.04], 0.055, 0.034, WOOD);
  for (const [name, x, y, scale] of [
    ['wanted', -0.38, 1.36, 0.95],
    ['rota', 0.04, 1.62, 1.1],
    ['memo', 0.3, 1.68, 0.95],
    ['page', 0.02, 1.2, 1.1],
    ['coffee', 0.4, 1.16, 0.7],
    ['envelope', -0.4, 1.18, 1],
  ] as const) {
    const size = sized(name, scale);
    print(kit, name, [x, y, 0.022], size, 0.1);
    kit.soft([0.75, 0.62, 0.2], [x, y + size[1] - 0.025, 0.026], [0.015, 0.015, 0.015], 1, { gloss: 0.7 }, 6, 4);
  }
  kit.box(0xe3e6e6, [-0.4, 0, 0.2], [0.33, 0.94, 0.33], { gloss: 0.4, edge: 0.02 });
  kit.box(0x2a2c31, [-0.4, 0.62, 0.37], [0.2, 0.16, 0.01], { gloss: 0.5, edge: 0.004 });
  for (const [x, ink] of [
    [-0.45, 0x2f5a8a],
    [-0.35, 0xa3231f],
  ])
    kit.box(ink, [x, 0.72, 0.38], [0.04, 0.035, 0.035], { gloss: 0.5, edge: 0.006 });
  kit.lathe(
    0x7fb0c9,
    [-0.4, 0.94, 0.2],
    [
      [0.06, 0],
      [0.07, 0.05],
      [0.135, 0.12],
      [0.14, 0.38],
      [0.11, 0.42],
      [0, 0.43],
    ],
    { gloss: 0.95 },
    16
  );
  kit.block([-0.4, 0, 0.2], [0.33, 1.3, 0.33], 5);
  bits.chair(kit, [0.24, 0, 0.32], 0.1, 0x4a3426, 0x7a4a3a);
  bits.bin(kit, rng, [0.68, 0, 0.2]);
}

const sized = (name: PrintName, scale: number) => {
  const [w, h] = sizeOf(name);
  return [w * scale, h * scale] as const;
};

export const OFFICE_HANGINGS: Record<(typeof HANGINGS)['office'][number], (stage: Stage) => void> = {
  binders,
  whiteboard,
  map,
  door,
  evidence,
  portraits,
  pigeonholes,
  notices,
};
