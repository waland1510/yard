import * as bits from './window-bits';
import { CHINA, CLOTH, framed, GILT, INK, IVORY, lying, METAL, OAK, print, WALNUT, WOOD } from './window-bits';
import { dim, type Look, type RoomKit, type Shade, type Spot } from './window-kit';
import type { HANGINGS, THINGS } from './window-plan';
import { cellOf, type PrintName } from './window-prints';
import type { Stage } from './window-stage';

const RUGS: readonly PrintName[] = ['rugStriped', 'rugStriped', 'rugRed', 'rugBlue'];

/** The place and the size of `roomRug` in room-painting.ts: change both or neither. */
export function rug({ kit, plan: { across, depth, luck } }: Stage) {
  const [w, d] = [across * 0.72, Math.min(depth * 0.48, 2.6)];
  const [x, z] = [across / 2, -0.46 * depth];
  const name = RUGS[Math.min(3, Math.floor(luck[3] * 4))];
  const pile: Look = { ground: 'rug', gloss: 0, shell: true };
  kit.sheet(0xffffff, [x - w / 2, 0.012, z + d / 2], [w, 0, 0], [0, 0, -d], pile, cellOf(name));
  kit.sheet(0x5a4a3a, [x - w / 2, 0, z + d / 2], [w, 0, 0], [0, 0.012, 0], CLOTH);
  for (const side of [-1, 1]) {
    const edge = x + (side * w) / 2;
    const out = side * 0.05;
    const corner: Spot = side > 0 ? [edge, 0.008, z + d / 2] : [edge + out, 0.008, z + d / 2];
    kit.sheet(0xd9ccb0, corner, [Math.abs(out), 0, 0], [0, 0, -d], { ground: 'wool', gloss: 0, shell: true });
  }
}

const striped = (a: Shade, b: Shade, each: number, axis: 0 | 1 | 2) => (x: number, y: number, z: number) =>
  Math.floor([x, y, z][axis] / each + 100) % 2 ? a : b;

function sofa(stage: Stage) {
  const { kit } = stage;
  const cloth = 0x4d6a6c;
  const z = -0.46;
  const look: Look = { ...CLOTH, gloss: 0.05 };
  kit.box(dim(cloth, 0.82), [0, 0.12, z], [1.72, 0.2, 0.82], { ...look, edge: 0.03 });
  for (const x of [-0.43, 0.43]) kit.soft(cloth, [x, 0.29, z + 0.06], [0.87, 0.19, 0.72], 0.28, look, 16, 6);
  for (const x of [-0.43, 0.43])
    kit.soft(dim(cloth, 1.06), [x, 0.42, z - 0.3], [0.88, 0.46, 0.26], 0.35, { ...look, turn: [-0.14, 0, 0] }, 16, 7);
  kit.box(dim(cloth, 0.9), [0, 0.14, z - 0.36], [1.76, 0.6, 0.14], { ...look, edge: 0.05 });
  for (const side of [-1, 1]) {
    kit.box(cloth, [side * 0.88, 0.1, z + 0.01], [0.17, 0.42, 0.84], { ...look, edge: 0.05 });
    kit.rod(cloth, [side * 0.88, 0.54, z - 0.4], [side * 0.88, 0.54, z + 0.43], 0.098, look, 12);
    kit.disc(dim(cloth, 0.85), [side * 0.88, 0.54, z + 0.432], 0.096, look, undefined, 12);
    for (const deep of [-0.34, 0.36])
      kit.lathe(
        OAK,
        [side * 0.8, 0, z + deep],
        [
          [0.018, 0],
          [0.032, 0.12],
        ],
        WOOD,
        7
      );
  }
  const cushion = (shade: Shade, x: number, turn: Spot, size = 0.42, marks?: Look['marks']) =>
    kit.soft(shade, [x, 0.48, z - 0.06], [size, size, 0.17], 0.5, { ...CLOTH, turn, marks }, 14, 8);
  cushion(0xc9863a, -0.58, [-0.32, 0.35, 0.12]);
  cushion(0xa8453c, 0.6, [-0.3, -0.3, -0.1]);
  cushion(0xe2d6bb, 0.3, [-0.34, -0.1, 0.2], 0.36, striped(0xe2d6bb, 0x7d8f7a, 0.045, 0));
  const folds = striped(0xd9cdb0, 0xa8785a, 0.07, 0);
  for (let i = 0; i < 9; i++) {
    const x = -0.44 + i * 0.045;
    kit.sheet(folds(x, 0, 0), [x, 0.93, z - 0.44], [0.045, 0, 0], [0, 0.012, 0.18], CLOTH);
    kit.sheet(folds(x, 0, 0), [x, 0.66, z - 0.135], [0.045, 0, 0], [0, 0.282, -0.125], CLOTH);
  }
  kit.block([0, 0.1, z + 0.02], [1.9, 0.36, 0.86], 7, cloth).block([0, 0.4, z - 0.34], [1.86, 0.5, 0.2], 7, cloth);
}

function table(stage: Stage) {
  const { kit, rng } = stage;
  const z = -0.72;
  kit.within([0, 0, z], 0, () => {
    kit.lathe(
      WALNUT,
      [0, 0, 0],
      [
        [0.1, 0.05],
        [0.06, 0.12],
        [0.05, 0.3],
        [0.08, 0.42],
        [0.045, 0.52],
        [0.12, 0.69],
        [0, 0.7],
      ],
      WOOD,
      12
    );
    for (let i = 0; i < 3; i++) {
      const [s, c] = [Math.sin(i * 2.094 + 0.4), Math.cos(i * 2.094 + 0.4)];
      kit.rod(WALNUT, [s * 0.05, 0.16, c * 0.05], [s * 0.36, 0.02, c * 0.36], 0.026, WOOD, 7);
      kit.soft(WALNUT, [s * 0.37, 0, c * 0.37], [0.07, 0.045, 0.07], 0.9, WOOD, 7, 4);
    }
    kit.lathe(
      IVORY,
      [0, 0, 0],
      [
        [0.618, 0.744],
        [0.6, 0.75],
        [0.53, 0.752],
        [0, 0.752],
      ],
      CLOTH,
      28
    );
    kit.lathe(
      0xb5483c,
      [0, 0, 0],
      [
        [0.535, 0.7535],
        [0.5, 0.7535],
      ],
      CLOTH,
      28
    );
    const skirt = 32;
    for (let i = 0; i < skirt; i++) {
      const point = (k: number, y: number): Spot => {
        const turn = (k / skirt) * Math.PI * 2;
        const out = 0.618 + (0.744 - y) * (0.1 + 0.09 * Math.sin(turn * 8));
        return [Math.sin(turn) * out, y, Math.cos(turn) * out];
      };
      const [a, b, up] = [point(i, 0.56), point(i + 1, 0.56), point(i, 0.746)];
      const tone = 0.86 + 0.16 * Math.sin((i / skirt) * Math.PI * 16);
      kit.sheet(dim(IVORY, tone), a, [b[0] - a[0], 0, b[2] - a[2]], [up[0] - a[0], up[1] - a[1], up[2] - a[2]], CLOTH);
    }
    kit.block([0, 0.6, 0], [1.12, 0.15, 1.12], 7, IVORY);
    const top = 0.753;
    bits.flowers(kit, rng, [0.02, top, -0.05], 0xd9743f, 0x3f6c7c, 1.15);
    teapot(kit, [-0.33, top, 0.12], 0xd8cdb6);
    for (const [x, at] of [
      [0.3, 0.2],
      [0.42, -0.12],
      [-0.12, 0.38],
    ])
      cup(kit, [x, top, at], 0xf1ece0);
    plateOf(kit, [0.08, top, 0.3], 0xf1ece0, 0.09);
    for (let i = 0; i < 4; i++)
      kit.soft(
        0xb5793f,
        [0.05 + (i % 2) * 0.05, top + 0.012, 0.28 + Math.floor(i / 2) * 0.05],
        [0.05, 0.02, 0.05],
        1,
        {},
        8,
        4
      );
  });
  bits.chair(kit, [-0.86, 0, z - 0.14], 1.35, OAK, 0x8a4a34, { tall: 0.98 });
  bits.chair(kit, [0.84, 0, z - 0.26], -1.2, OAK, 0x8a4a34, { tall: 0.98 });
}

export function cup(kit: RoomKit, [x, y, z]: Spot, shade: Shade, drink: Shade = 0x6a4326) {
  plateOf(kit, [x, y, z], shade, 0.072);
  kit.lathe(
    shade,
    [x, y + 0.008, z],
    [
      [0.022, 0],
      [0.036, 0.02],
      [0.043, 0.055],
      [0.039, 0.055],
      [0.036, 0.046],
    ],
    CHINA,
    10
  );
  kit.disc(drink, [x, y + 0.056, z], 0.038, { gloss: 0.6, turn: [-Math.PI / 2, 0, 0] }, undefined, 10);
  kit.rod(shade, [x + 0.04, y + 0.052, z + 0.004], [x + 0.064, y + 0.04, z + 0.006], 0.004, CHINA, 5);
  kit.rod(shade, [x + 0.064, y + 0.04, z + 0.006], [x + 0.036, y + 0.02, z + 0.004], 0.004, CHINA, 5);
}

export function plateOf(kit: RoomKit, at: Spot, shade: Shade, radius: number) {
  kit.lathe(
    shade,
    at,
    [
      [radius * 0.6, 0],
      [radius, 0.012],
      [radius * 0.96, 0.014],
      [radius * 0.62, 0.006],
      [0, 0.005],
    ],
    CHINA,
    14
  );
}

function teapot(kit: RoomKit, [x, y, z]: Spot, shade: Shade) {
  kit.lathe(
    shade,
    [x, y, z],
    [
      [0.05, 0],
      [0.085, 0.04],
      [0.09, 0.075],
      [0.06, 0.12],
      [0.04, 0.13],
      [0.03, 0.142],
      [0.012, 0.148],
      [0.014, 0.16],
      [0, 0.168],
    ],
    CHINA,
    14
  );
  kit.rod(shade, [x - 0.08, y + 0.05, z], [x - 0.15, y + 0.125, z], 0.013, CHINA, 7);
  const grip: Spot[] = [
    [0.08, 0.1, 0],
    [0.135, 0.105, 0],
    [0.14, 0.055, 0],
    [0.085, 0.035, 0],
  ];
  for (let i = 1; i < grip.length; i++)
    kit.rod(shade, [x + grip[i - 1][0], y + grip[i - 1][1], z], [x + grip[i][0], y + grip[i][1], z], 0.008, CHINA, 6);
}

export function armchair(kit: RoomKit, at: Spot, turn: number, cloth: Shade, seat: Shade = dim(cloth, 1.2)) {
  kit.within(at, turn, () => {
    const look: Look = { ...CLOTH, gloss: 0.06 };
    kit.box(dim(cloth, 0.85), [0, 0.12, 0], [0.6, 0.2, 0.66], { ...look, edge: 0.03 });
    kit.soft(seat, [0, 0.29, 0.05], [0.56, 0.17, 0.62], 0.3, look, 14, 6);
    kit.loft(
      cloth,
      [0, 0.2, -0.28],
      [
        [0.74, 0.2, 0],
        [0.78, 0.2, 0.3],
        [0.76, 0.19, 0.62],
        [0.62, 0.17, 0.83],
        [0.3, 0.1, 0.9],
        [0, 0, 0.905],
      ],
      { ...look, turn: [-0.12, 0, 0] },
      18
    );
    kit.soft(dim(cloth, 1.12), [0, 0.42, -0.17], [0.5, 0.52, 0.14], 0.45, { ...look, turn: [-0.14, 0, 0] }, 14, 7);
    for (const side of [-1, 1]) {
      kit.box(cloth, [side * 0.35, 0.12, 0.01], [0.13, 0.4, 0.66], { ...look, edge: 0.045 });
      kit.soft(cloth, [side * 0.355, 0.47, 0.02], [0.17, 0.13, 0.7], 0.6, look, 10, 6);
      kit.soft(cloth, [side * 0.34, 0.56, -0.2], [0.1, 0.46, 0.24], 0.7, look, 10, 6);
      for (const deep of [-0.26, 0.28])
        kit.lathe(
          WALNUT,
          [side * 0.28, 0, deep],
          [
            [0.018, 0],
            [0.03, 0.12],
          ],
          WOOD,
          7
        );
    }
    for (const x of [-0.13, 0, 0.13])
      kit.soft(dim(cloth, 0.5), [x, 0.74, -0.106], [0.022, 0.022, 0.012], 1, look, 5, 3);
  });
}

function armchairAndLamp(stage: Stage) {
  const { kit, rng, plan } = stage;
  const lit = plan.light > 0;
  armchair(kit, [-0.2, 0, -0.52], 0.3, 0x7c4336, 0x8f5140);
  kit
    .block([-0.2, 0.1, -0.56], [0.84, 0.44, 0.78], 6, 0x7c4336)
    .block([-0.28, 0.5, -0.8], [0.74, 0.56, 0.2], 6, 0x7c4336);
  kit.soft(0xd9c08a, [-0.12, 0.47, -0.6], [0.36, 0.34, 0.14], 0.5, { ...CLOTH, turn: [-0.4, 0.3, 0.15] }, 12, 7);
  const [bx, bz] = [-0.04, -0.3];
  for (const side of [-1, 1]) {
    kit.sheet(
      0xefe6d2,
      side < 0 ? [bx - 0.12, 0.475, bz + 0.09] : [bx, 0.462, bz + 0.09],
      [0.12, side < 0 ? -0.013 : 0.013, 0],
      [0, 0, -0.18],
      { gloss: 0.04 }
    );
  }
  const [x, z] = [0.62, -0.52];
  kit.lathe(
    OAK,
    [x, 0, z],
    [
      [0.13, 0],
      [0.12, 0.02],
      [0.03, 0.05],
      [0.026, 0.4],
      [0.06, 0.47],
      [0.2, 0.48],
      [0.215, 0.488],
      [0.21, 0.505],
      [0, 0.505],
    ],
    WOOD,
    18
  );
  bits.bookPile(kit, rng, [x + 0.02, 0.505, z - 0.05], 3);
  cup(kit, [x - 0.08, 0.505, z + 0.1], 0xd9a648);
  const pole: Spot = [0.86, 0, -0.86];
  bits.shadedLamp(kit, pole, 1.62, lit ? plan.lampHue : undefined, { radius: 0.21 });
  if (lit) kit.lamp([pole[0], 1.42, pole[2]], [1, 0.72, 0.42], 0.7, 1.6);
}

function sideboard(stage: Stage) {
  const { kit, rng, plan } = stage;
  const wood = 0x6a4329;
  const [wide, deep] = [1.7, 0.42];
  const front = -0.02;
  kit.within([0, 0, front - deep], 0, () => {
    for (const side of [-1, 1])
      for (const z of [0.05, deep - 0.05])
        kit.lathe(
          wood,
          [side * (wide / 2 - 0.08), 0, z],
          [
            [0.016, 0],
            [0.03, 0.15],
          ],
          WOOD,
          8
        );
    kit.box(wood, [0, 0.14, deep / 2], [wide, 0.66, deep], { ...WOOD, edge: 0.012 });
    kit.box(dim(wood, 1.2), [0, 0.8, deep / 2], [wide + 0.06, 0.035, deep + 0.04], { ...WOOD, edge: 0.012 });
    for (const x of [-0.57, 0, 0.57]) {
      kit.panel(dim(wood, 1.12), [x, 0.68, deep], [0.53, 0.17], 0.014, 0.008, WOOD);
      kit.soft(0xb98d3e, [x, 0.665, deep + 0.012], [0.032, 0.032, 0.026], 1, METAL, 8, 5);
      kit.panel(dim(wood, 1.05), [x, 0.37, deep], [0.53, 0.4], 0.012, 0.008, WOOD);
      kit.panel(dim(wood, 1.2), [x, 0.37, deep + 0.012], [0.4, 0.28], 0.009, 0.024, WOOD);
      kit.soft(0xb98d3e, [x + (x > 0 ? -0.22 : 0.22), 0.36, deep + 0.012], [0.028, 0.028, 0.024], 1, METAL, 8, 5);
    }
    kit.block([0, 0.1, deep / 2], [wide, 0.74, deep], 7);
    kit.box(0x7a4a2a, [-0.5, 0.836, 0.2], [0.5, 0.3, 0.2], { ...WOOD, edge: 0.03 });
    print(kit, 'radio', [-0.5, 0.846, 0.303], [0.46, 0.276], 0.35);
    for (const [x, name, size] of [
      [-0.12, 'photoOne', 1],
      [0.08, 'photoTwo', 1.05],
    ] as const)
      kit.within([x, 0.836, 0.2], x * -1.6, () => {
        kit.box(x < 0 ? GILT : WALNUT, [0, 0, -0.006], [0.19 * size, 0.24 * size, 0.012], {
          ...METAL,
          edge: 0.004,
          turn: [-0.14, 0, 0],
        });
        const [w, h] = [0.15 * size, 0.2 * size];
        kit.sheet(
          0xffffff,
          [-w / 2, 0.02, 0.002],
          [w, 0, 0],
          [0, h, -h * 0.14],
          { ground: 'print', gloss: 0.5 },
          cellOf(name)
        );
      });
    bits.flowers(kit, rng, [0.42, 0.836, 0.2], 0x8f68b4, IVORY, 1.1);
    for (const x of [0.66, 0.76]) candle(kit, [x, 0.836, 0.18 + (x - 0.66) * 0.7], plan.light > 0, 0.2 + (x - 0.66));
  });
}

function candle(kit: RoomKit, [x, y, z]: Spot, lit: boolean, tall = 0.24) {
  kit.lathe(
    0xb98d3e,
    [x, y, z],
    [
      [0.042, 0],
      [0.038, 0.01],
      [0.01, 0.022],
      [0.01, tall * 0.4],
      [0.02, tall * 0.44],
      [0.016, tall * 0.48],
    ],
    METAL,
    10
  );
  kit.post(0xf2ead2, [x, y + tall * 0.46, z], 0.0105, tall * 0.54, { gloss: 0.3 }, 8);
  if (!lit) return;
  kit.loft(
    [1, 0.72, 0.3],
    [x, y + tall + 0.004, z],
    [
      [0.002, 0.002, 0],
      [0.014, 0.014, 0.012],
      [0.009, 0.009, 0.03],
      [0, 0, 0.05],
    ],
    { ground: 'glow', gloss: 3.2, life: -0.12 },
    6
  );
}

export const HOME_THINGS: Record<(typeof THINGS)['home'][number], (stage: Stage) => void> = {
  sofa,
  table,
  armchair: armchairAndLamp,
  sideboard,
};

function bookcase(stage: Stage) {
  const { kit, rng } = stage;
  const wood = 0x5d3b24;
  const [wide, tall, deep] = [1.24, 2.2, 0.32];
  const board: Look = { ...WOOD, gloss: 0.35 };
  kit.sheet(dim(wood, 0.55), [-wide / 2, 0, 0.02], [wide, 0, 0], [0, tall, 0], board);
  for (const side of [-1, 1]) kit.box(wood, [side * (wide / 2 - 0.016), 0, deep / 2], [0.034, tall, deep], board);
  kit.box(dim(wood, 1.15), [0, tall, deep / 2 + 0.01], [wide + 0.1, 0.05, deep + 0.06], { ...board, edge: 0.018 });
  kit.box(wood, [0, 0, deep / 2 + 0.005], [wide, 0.1, deep], board);
  kit.block([0, 0, deep / 2], [wide, tall, deep], 5, wood);
  for (let row = 0; row < 6; row++) {
    const y = 0.09 + row * 0.35;
    kit.box(wood, [0, y, deep / 2], [wide - 0.05, 0.024, deep - 0.01], { ...board, edge: 0.004 });
    const shelf = y + 0.024;
    if (row === 3) {
      bits.bookRow(kit, rng, [-0.36, shelf, deep - 0.06], 0.42, 0.3);
      kit.lathe(
        0x3f6c7c,
        [0.02, shelf, deep / 2 + 0.03],
        [
          [0.035, 0],
          [0.07, 0.07],
          [0.055, 0.15],
          [0.025, 0.19],
          [0.038, 0.22],
        ],
        CHINA,
        12
      );
      kit.lathe(
        GILT,
        [0.36, shelf + 0.13, deep / 2 + 0.02],
        [
          [0.11, 0],
          [0.115, 0.06],
          [0.1, 0.07],
        ],
        { ...METAL, turn: [Math.PI / 2, 0, 0] },
        18
      );
      kit.disc(
        0xffffff,
        [0.36, shelf + 0.13, deep / 2 + 0.093],
        0.1,
        { ground: 'print', gloss: 0.5 },
        cellOf('clock'),
        16
      );
      kit.box(GILT, [0.36, shelf, deep / 2 + 0.05], [0.16, 0.022, 0.07], { ...METAL, edge: 0.004 });
      continue;
    }
    const share = 0.55 + rng() * 0.45;
    bits.bookRow(kit, rng, [0, shelf, deep - 0.05], wide - 0.1, 0.31, share);
    if (share < 0.8) bits.bookPile(kit, rng, [wide / 2 - 0.2, shelf, deep / 2], 2 + Math.floor(rng() * 3));
  }
}

function fireplace(stage: Stage) {
  const { kit, plan } = stage;
  const [stone, tile] = [0xddd4c2, 0x4e6a5e];
  const lit = plan.light > 0;
  const [deep, face, back] = [0.3, 0.22, 0.05];
  const marble: Look = { ground: 'plaster', gloss: 0.4 };
  for (const side of [-1, 1]) {
    kit.box(stone, [side * 0.64, 0, deep / 2], [0.24, 1, deep], { ...marble, edge: 0.012 });
    kit.panel(dim(stone, 1.04), [side * 0.64, 0.56, deep], [0.16, 0.66], 0.012, 0.018, marble);
    kit.box(stone, [side * 0.64, 0, deep / 2 + 0.012], [0.28, 0.11, deep + 0.02], { ...marble, edge: 0.012 });
    kit.soft(stone, [side * 0.64, 0.93, deep], [0.17, 0.12, 0.09], 0.8, marble, 10, 6);
  }
  kit.box(stone, [0, 0.8, deep / 2], [1.06, 0.25, deep], { ...marble, edge: 0.008 });
  kit.panel(dim(stone, 1.04), [0, 0.925, deep], [0.62, 0.14], 0.012, 0.02, marble);
  kit.box(0xebe3d2, [0, 1.04, deep / 2 + 0.02], [1.56, 0.04, deep + 0.06], { ...marble, edge: 0.014 });
  kit.box(0xebe3d2, [0, 1.08, deep / 2 + 0.035], [1.66, 0.04, deep + 0.1], { ...marble, edge: 0.012 });
  const glazed: Look = { ground: 'tiles', gloss: 0.7 };
  for (const x of [-0.52, 0.33]) kit.sheet(tile, [x, 0, face], [0.19, 0, 0], [0, 0.8, 0], glazed);
  kit.sheet(tile, [-0.33, 0.66, face], [0.66, 0, 0], [0, 0.14, 0], glazed);
  const soot = 0x1b1613;
  const sooty: Look = { ground: 'plaster', gloss: 0 };
  kit.sheet(soot, [-0.33, 0, back], [0.66, 0, 0], [0, 0.66, 0], sooty);
  kit.sheet(soot, [-0.33, 0, back], [0, 0, face - back], [0, 0.66, 0], sooty);
  kit.sheet(soot, [0.33, 0, face], [0, 0, back - face], [0, 0.66, 0], sooty);
  kit.sheet(soot, [-0.33, 0.66, back], [0.66, 0, 0], [0, 0, face - back], sooty);
  kit.sheet(soot, [-0.33, 0.004, face], [0.66, 0, 0], [0, 0, back - face], sooty);
  kit.border(0x2a2624, [0, 0.33, face], [0.7, 0.7], 0.03, 0.02, METAL);
  kit.box(0x3a3430, [0, 0, 0.5], [1.5, 0.03, 0.42], { ground: 'tiles', gloss: 0.4, edge: 0.006 });
  kit.within([0, 0, 0.055], 0, () => fire(kit, lit));
  kit.block([0, 0, deep / 2], [1.56, 1.1, deep + 0.06], 7, stone);
  const shelf = 1.12;
  for (const side of [-1, 1]) candle(kit, [side * 0.66, shelf, 0.2], lit, 0.3);
  kit.within([0, shelf, 0.2], 0, () => {
    kit.box(WALNUT, [0, 0, 0], [0.24, 0.05, 0.1], { ...WOOD, edge: 0.012 });
    kit.loft(
      WALNUT,
      [0, 0.05, 0],
      [
        [0.2, 0.09, 0],
        [0.2, 0.09, 0.1],
        [0.14, 0.09, 0.19],
        [0.04, 0.08, 0.215],
        [0, 0, 0.217],
      ],
      WOOD,
      16
    );
    kit.disc(0xffffff, [0, 0.13, 0.048], 0.07, { ground: 'print', gloss: 0.5 }, cellOf('clock'), 16);
  });
  vase(kit, [-0.36, shelf, 0.2], 0x3f6c7c);
  bits.plant(kit, stage.rng, 'ivy', [0.38, shelf, 0.2], 0.34, { pot: 0xd8cfb8 });
  if (plan.up < 2.7) return;
  kit.sheet(plan.paint, [-0.5, 1.5, 0.018], [1, 0, 0], [0, 0.82, 0], { ground: 'mirror', gloss: 0 });
  kit.border(GILT, [0, 1.91, 0], [1.14, 0.96], 0.075, 0.045, { ...METAL, gloss: 0.6 });
  kit.loft(
    GILT,
    [0, 2.38, 0.02],
    [
      [0.3, 0.05, 0],
      [0.22, 0.05, 0.05],
      [0.06, 0.04, 0.1],
      [0, 0, 0.12],
    ],
    METAL,
    12
  );
}

function vase(kit: RoomKit, at: Spot, shade: Shade) {
  kit.lathe(
    shade,
    at,
    [
      [0.04, 0],
      [0.075, 0.08],
      [0.05, 0.17],
      [0.03, 0.2],
      [0.05, 0.23],
    ],
    CHINA,
    12
  );
}

function fire(kit: RoomKit, lit: boolean) {
  const iron: Look = { ...METAL, gloss: 0.3 };
  for (const y of [0.09, 0.15]) kit.rod(0x24211f, [-0.27, y, 0.19], [0.27, y, 0.19], 0.009, iron, 6);
  for (const x of [-0.27, 0.27]) {
    kit.rod(0x24211f, [x, 0, 0.19], [x, 0.24, 0.19], 0.012, iron, 6);
    kit.soft(0xb98d3e, [x, 0.23, 0.19], [0.045, 0.045, 0.045], 1, METAL, 8, 5);
  }
  for (const [x, y, z, turn] of [
    [-0.02, 0.07, 0.11, 0.1],
    [0.06, 0.08, 0.05, -0.2],
    [0, 0.15, 0.08, 0.35],
  ]) {
    const [c, s] = [Math.cos(turn) * 0.19, Math.sin(turn) * 0.05];
    kit.rod(0x3a271a, [x - c, y, z - s], [x + c, y, z + s], 0.034, { ground: 'wood', gloss: 0.05 }, 7);
  }
  if (!lit) return;
  kit.soft([1, 0.24, 0.04], [0, 0.035, 0.09], [0.44, 0.07, 0.14], 0.7, { ground: 'glow', gloss: 1.8 }, 10, 4);
  for (const [x, z, tall, wide] of [
    [-0.13, 0.1, 0.2, 0.09],
    [-0.04, 0.08, 0.32, 0.12],
    [0.07, 0.1, 0.26, 0.11],
    [0.15, 0.08, 0.17, 0.08],
    [0.01, 0.13, 0.18, 0.08],
  ]) {
    const flame = (size: number, hue: Shade, power: number) =>
      kit.loft(
        hue,
        [x, 0.09, z + (1 - size) * 0.03],
        [
          [wide * 0.5 * size, 0.03, 0],
          [wide * size, 0.045, tall * 0.25 * size],
          [wide * 0.6 * size, 0.03, tall * 0.62 * size],
          [0, 0, tall * size],
        ],
        { ground: 'glow', gloss: power, life: -0.8 },
        7
      );
    flame(1, [1, 0.34, 0.05], 1.6);
    flame(0.66, [1, 0.68, 0.22], 2.7);
  }
  kit.lamp([0, 0.3, 0.3], [1, 0.42, 0.13], 1.1, 2.2, 'fire');
}

function dresser(stage: Stage) {
  const { kit, rng } = stage;
  const [paint, top, rack] = [0x6f8a80, 0x8f6a45, 0x5f7a70];
  const [wide, deep] = [1.36, 0.46];
  const painted: Look = { gloss: 0.3 };
  kit.box(paint, [0, 0.05, deep / 2], [wide, 0.8, deep], { ...painted, edge: 0.01 });
  kit.box(dim(paint, 0.7), [0, 0, deep / 2 - 0.02], [wide - 0.06, 0.06, deep - 0.06], { edge: 0 });
  kit.box(top, [0, 0.85, deep / 2 + 0.01], [wide + 0.06, 0.035, deep + 0.05], { ...WOOD, edge: 0.012 });
  for (const x of [-0.45, 0, 0.45]) {
    kit.panel(dim(paint, 1.08), [x, 0.745, deep], [0.41, 0.14], 0.014, 0.008, painted);
    kit.soft(OAK, [x, 0.73, deep + 0.012], [0.034, 0.034, 0.028], 1, WOOD, 8, 5);
    kit.panel(dim(paint, 1.04), [x, 0.37, deep], [0.41, 0.54], 0.012, 0.008, painted);
    kit.panel(dim(paint, 1.12), [x, 0.37, deep + 0.012], [0.29, 0.42], 0.008, 0.022, painted);
    kit.soft(OAK, [x + (x > 0 ? -0.17 : 0.17), 0.37, deep + 0.014], [0.03, 0.03, 0.026], 1, WOOD, 8, 5);
  }
  kit.sheet(dim(rack, 0.8), [-wide / 2, 0.885, 0.014], [wide, 0, 0], [0, 1.2, 0], painted);
  for (const side of [-1, 1]) kit.box(rack, [side * (wide / 2 - 0.016), 0.885, 0.1], [0.032, 1.2, 0.2], painted);
  kit.box(dim(rack, 1.15), [0, 2.08, 0.12], [wide + 0.1, 0.06, 0.28], { ...painted, edge: 0.022 });
  kit.block([0, 0, deep / 2], [wide, 0.88, deep], 7, paint).block([0, 0.9, 0.1], [wide, 1.2, 0.2], 4, rack);
  for (const [row, y] of [1.16, 1.48, 1.8].entries()) {
    kit.box(rack, [0, y - 0.02, 0.1], [wide - 0.04, 0.02, 0.19], { ...painted, edge: 0.004 });
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.25;
      if (row === 1 && i % 2) {
        kit.lathe(
          bits.spine(rng),
          [x, y, 0.11],
          [
            [0.04, 0],
            [0.062, 0.05],
            [0.04, 0.13],
            [0.05, 0.16],
          ],
          CHINA,
          10
        );
        kit.rod(IVORY, [x + 0.05, y + 0.13, 0.11], [x + 0.07, y + 0.05, 0.11], 0.007, CHINA, 5);
        continue;
      }
      kit.within([x, y, 0.045], 0, () => {
        kit.lathe(
          0xe8e2d4,
          [0, 0.12, 0],
          [
            [0.115, 0.016],
            [0.112, 0.02],
            [0.07, 0.006],
            [0, 0.006],
          ].map(([r, h]): [number, number] => [r, h]),
          { ...CHINA, turn: [Math.PI / 2 - 0.12, 0, 0] },
          16
        );
        kit.disc(
          0xffffff,
          [0, 0.12, 0.023],
          0.116,
          { ground: 'print', gloss: 0.55, turn: [-0.12, 0, 0] },
          cellOf('plate'),
          16
        );
      });
    }
    for (let i = 0; i < 4; i++)
      if (row === 0) {
        const x = -0.45 + i * 0.3;
        kit.rod(0xb98d3e, [x, y - 0.02, 0.15], [x, y - 0.045, 0.16], 0.003, METAL, 4);
        bits.mug(kit, bits.spine(rng), [x, y - 0.13, 0.15], 1.2, 0.85);
      }
  }
  const board = 0.885;
  bits.plant(kit, rng, 'fern', [-0.5, board, 0.3], 0.24, { pot: 0xa85f3f });
  kit.lathe(
    IVORY,
    [0.02, board, 0.3],
    [
      [0.07, 0],
      [0.16, 0.08],
      [0.165, 0.09],
      [0.15, 0.09],
      [0.06, 0.03],
      [0, 0.025],
    ],
    CHINA,
    16
  );
  for (const [i, shade] of [0xc9432f, 0xd98a2c, 0x8fae4a, 0xd9a23a].entries())
    kit.soft(
      shade,
      [0.02 + Math.sin(i * 1.7) * 0.065, board + 0.05, 0.3 + Math.cos(i * 1.7) * 0.065],
      [0.082, 0.078, 0.082],
      1,
      { gloss: 0.5 },
      10,
      6
    );
  kit.lathe(
    0xc23a34,
    [0.44, board, 0.28],
    [
      [0.1, 0],
      [0.11, 0.03],
      [0.1, 0.15],
      [0.04, 0.17],
      [0.03, 0.19],
      [0, 0.195],
    ],
    CHINA,
    14
  );
  kit.rod(0xc23a34, [0.34, board + 0.06, 0.28], [0.27, board + 0.15, 0.28], 0.012, CHINA, 6);
  kit.rod(INK, [0.38, board + 0.23, 0.28], [0.5, board + 0.23, 0.28], 0.01, {}, 6);
  for (const x of [0.38, 0.5]) kit.rod(INK, [x, board + 0.16, 0.28], [x, board + 0.23, 0.28], 0.005, METAL, 5);
}

function gallery(stage: Stage) {
  const { kit, rng, plan } = stage;
  framed(kit, 'thames', [-0.27, 1.24], GILT, { wide: 0.06 });
  framed(kit, 'lady', [0.44, 1.27], WALNUT, { wide: 0.045, mount: 0.03 });
  if (plan.up > 2.95) {
    framed(kit, 'fern', [-0.1, 1.93], INK, { wide: 0.028, mount: 0.04, scale: 0.86 });
    framed(kit, 'hills', [-0.55, 1.96], WALNUT, { wide: 0.035, scale: 0.62 });
    framed(kit, plan.luck[0] > 0.5 ? 'hound' : 'fruit', [0.44, 1.92], WALNUT, { wide: 0.045, scale: 0.8 });
  }
  if (plan.stood.some(({ what }) => what === 'sideboard')) return;
  const top = 0.75;
  kit.box(WALNUT, [0, top - 0.04, 0.18], [1.2, 0.04, 0.34], { ...WOOD, edge: 0.012 });
  kit.box(dim(WALNUT, 0.9), [0, top - 0.13, 0.18], [1.1, 0.09, 0.28], WOOD);
  for (const x of [-0.18, 0.18]) kit.soft(0xb98d3e, [x, top - 0.1, 0.325], [0.026, 0.026, 0.024], 1, METAL, 8, 5);
  for (const side of [-1, 1])
    for (const z of [0.07, 0.29])
      kit.lathe(
        WALNUT,
        [side * 0.52, 0, z],
        [
          [0.014, 0],
          [0.02, 0.3],
          [0.03, 0.62],
        ],
        WOOD,
        8
      );
  kit.block([0, top - 0.13, 0.18], [1.2, 0.13, 0.34], 7);
  bits.flowers(kit, rng, [0.3, top, 0.18], 0xe0b04a, 0x4f7a8c, 1.2);
  lying(kit, 'envelope', [-0.06, top + 0.004, 0.2], 0.3);
  bits.bookPile(kit, rng, [-0.36, top, 0.18], 4);
}

export const HOME_HANGINGS: Record<(typeof HANGINGS)['home'][number], (stage: Stage) => void> = {
  bookcase,
  fireplace,
  dresser,
  gallery,
};
