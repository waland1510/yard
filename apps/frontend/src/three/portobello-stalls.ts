import * as THREE from 'three';
import type { Bystander } from './bystanders';
import { peg, WHOLE } from './court-kit';
import { bushInStreet } from './foliage';
import { DISC, RING } from './front-shapes';
import { COUNTER, crate, marketStall, price } from './market-stall';
import type { UvRect } from './mesh-batch';
import { curtain } from './pleats';
import { riser, stores, suitcase, tablecloth } from './portobello-trimmings';
import { vintage } from './portobello-vintage';
import { bevelled, turned } from './street-furniture';
import type { Point, Shade, StreetKit } from './street-kit';

const TOP = COUNTER + 0.01;
const BRASS = 0xb8893a;
const WALNUT = 0x5a3522;

interface Bits {
  dial: UvRect;
  views: readonly UvRect[];
}

const BUCKET = [
  [0.085, 0],
  [0.125, 0.27],
  [0.135, 0.275],
  [0.13, 0.29],
  [0.115, 0.25],
] as const;

const BUNCHES: readonly (readonly number[])[] = [
  [0xd9374a, 0xc42a3c],
  [0xf3c23c, 0xf7d66a],
  [0xf4efe4, 0xfaf6ec],
  [0xe88aa4, 0xf0b0bf],
  [0x8d6bb8, 0xa88bcf],
  [0xe8743c, 0xf0954f],
];

function bucket(kit: StreetKit, [x, y, z]: Point, blooms: readonly number[], size = 1) {
  const rng = kit.extra;
  kit.shape(turned('flower bucket', BUCKET, 10), 'iron', 0x9aa1a4, [x, y, z], [size, size, size]);
  kit.at(x, y + 0.28 * size, z, rng() * 3, () => {
    bushInStreet(
      kit,
      rng,
      { size: [0.15 * size, 0.16 * size, 0.15 * size], colours: [0x4f7a3c, 0x6b9148], cards: 16, leaf: 0.2 * size },
      [0, 0.1 * size, 0]
    );
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4;
      const reach = 0.13 * size * Math.sqrt(i / 6);
      const head: Point = [
        Math.cos(angle) * reach,
        (0.26 - reach * 0.55 + rng() * 0.05) * size,
        Math.sin(angle) * reach,
      ];
      const bloom = {
        size: [0.07 * size, 0.055 * size, 0.07 * size],
        colours: blooms,
        spray: 'blossom',
        cards: 7,
      } as const;
      bushInStreet(kit, rng, { ...bloom, leaf: 0.11 * size }, head);
    }
  });
}

function flowers(kit: StreetKit, width: number) {
  tablecloth(kit, width + 0.22, 0.62, 0x5c7462);
  riser(kit, width, [TOP, -0.38], [0.24, 0.34], 0x9a7750);
  const count = 7;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * width;
    bucket(kit, [x, TOP + 0.24, -0.38], BUNCHES[(i * 2 + 1) % BUNCHES.length]);
    bucket(kit, [x + 0.12, TOP, 0.12], BUNCHES[(i * 5 + 3) % BUNCHES.length], 0.92);
  }
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.5) / 5 - 0.5) * width * 0.92;
    bucket(kit, [x, 0, 1.02 + (i % 2) * 0.12], BUNCHES[(i + 2) % BUNCHES.length], 1.12);
  }
  for (const x of [-0.9, 0.35, 1.2]) price(kit, [x, COUNTER + 0.32, 0.3]);
}

const FRUIT = [
  { fill: [0xd9741f, 0xe08a2c], radius: 0.044 },
  { fill: [0xb3252b, 0xc4433a, 0xa8b04a], radius: 0.042 },
  { fill: [0x7fa33c, 0x93b04a], radius: 0.043 },
  { fill: [0xe2c02e, 0xeccf4c], radius: 0.036, stretch: [1.4, 1, 1] },
  { fill: [0xc22a24, 0xd13a2c], radius: 0.036 },
  { fill: [0x4a2342, 0x5b2f52], radius: 0.034, stretch: [1, 1, 1.6] },
  { fill: [0x5c8a38, 0x6d9a44], radius: 0.07 },
  { fill: [0xd8702a, 0xcf6424], radius: 0.026, stretch: [1, 1, 3] },
  { fill: [0xe9e2cd, 0xd9ccb0], radius: 0.055 },
  { fill: [0x8c3a52, 0x9d4a60], radius: 0.05 },
] as const;

const LEAN = 0.32;

function backed(kit: StreetKit, [x, y, z]: Point) {
  kit.box('solid', 0x6a4f33, [x, y, z - 0.165], [0.5, 0.06, 0.03]);
  kit.within(new THREE.Matrix4().makeRotationX(LEAN).setPosition(x, y, z), () => {
    for (const up of [0.008, 0.078]) kit.box('solid', 0xa98a5e, [0, up, -0.19], [0.54, 0.055, 0.012]);
  });
}

const DISH = [
  [0.001, 0.012],
  [0.13, 0.016],
  [0.17, 0.05],
  [0.175, 0.046],
  [0.135, 0],
  [0.001, 0],
] as const;

function scales(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(bevelled(0.26, 0.2, 0.24, 0.03), 'solid', 0x2d5a4a, [x, y + 0.1, z], WHOLE);
  kit.shape(DISC, 'solid', 0xf2ecd8, [x, y + 0.11, z + 0.122], [0.078, 0.078, 1]);
  kit.shape(RING, 'iron', BRASS, [x, y + 0.11, z + 0.122], [0.08, 0.08, 0.1]);
  for (let i = 0; i < 9; i++) {
    const angle = -2.1 + i * 0.525;
    const at: Point = [x + Math.sin(angle) * 0.062, y + 0.11 + Math.cos(angle) * 0.062, z + 0.1235];
    kit.slab('solid', 0x2a2a2e, at, [0.004, 0.016, 0.001], [0, 0, -angle]);
  }
  kit.slab('solid', 0xa8302a, [x + 0.018, y + 0.128, z + 0.1245], [0.006, 0.06, 0.001], [0, 0, -0.8]);
  peg(kit, 'iron', 0xb9bcbd, [x, y + 0.19, z], [x, y + 0.24, z], 0.02);
  kit.shape(turned('scale dish', DISH, 18), 'iron', 0xc3c5c4, [x, y + 0.235, z], WHOLE);
}

function greengrocer(kit: StreetKit, width: number) {
  const across = Math.floor(width / 0.6);
  const rows = [
    [TOP + 0.3, -0.42],
    [TOP + 0.13, 0],
    [TOP - 0.02, 0.42],
  ] as const;
  tablecloth(kit, width + 0.22, 0.69, 0x8c7448);
  stores(kit, width, 'fruit');
  for (const [row, [y, z]] of rows.entries()) {
    if (row < 2) riser(kit, width, [TOP, z - 0.05], [y - TOP, 0.36], 0x7a5c3c);
    for (let i = 0; i < across; i++) {
      const x = ((i + 0.5) / across - 0.5) * width;
      if (row === 2 && i === across - 1) {
        scales(kit, [x, TOP, z]);
        continue;
      }
      crate(kit, { at: [x, y, z], tilt: LEAN, ...FRUIT[(i * 3 + row * 4) % FRUIT.length] });
      backed(kit, [x, y, z]);
      if ((i + row) % 3 === 0) price(kit, [x, y + 0.2, z + 0.02]);
    }
  }
  for (const [i, x] of [-0.36, 0.05, 0.4].entries())
    crate(kit, { at: [x * width, i === 1 ? 0.02 : 0.22, 1.02], tilt: 0.2, ...FRUIT[(i * 3 + 6) % FRUIT.length] });
  for (const x of [-0.36, 0.4]) kit.at(x * width, 0, 1.0, 0, () => riser(kit, 0.56, [0, 0], [0.22, 0.38], 0x8f6d46));
}

const HORN = [
  [0.02, 0],
  [0.028, 0.16],
  [0.06, 0.34],
  [0.13, 0.47],
  [0.24, 0.55],
  [0.232, 0.55],
  [0.12, 0.46],
  [0.05, 0.33],
  [0.001, 0.2],
] as const;
const CANDLESTICK = [
  [0.06, 0],
  [0.05, 0.015],
  [0.014, 0.03],
  [0.022, 0.09],
  [0.012, 0.15],
  [0.03, 0.2],
  [0.02, 0.23],
] as const;
const VASE = [
  [0.05, 0],
  [0.1, 0.09],
  [0.105, 0.16],
  [0.045, 0.25],
  [0.06, 0.3],
] as const;
const TEAPOT = [
  [0.05, 0],
  [0.085, 0.05],
  [0.08, 0.11],
  [0.03, 0.14],
  [0.008, 0.165],
] as const;

function gramophone(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(bevelled(0.4, 0.17, 0.4, 0.016), 'solid', WALNUT, [x, y + 0.085, z], WHOLE);
  kit.shape(bevelled(0.44, 0.03, 0.44, 0.01), 'solid', 0x6c4129, [x, y + 0.015, z], WHOLE);
  kit.post('iron', 0x141316, [x, y + 0.175, z], 0.15, 0.014);
  kit.rod('iron', BRASS, [x - 0.14, y + 0.17, z - 0.14], [x - 0.14, y + 0.36, z - 0.14], 0.016);
  kit.rod('iron', BRASS, [x - 0.14, y + 0.3, z - 0.14], [x + 0.04, y + 0.22, z + 0.03], 0.01);
  kit.shape(
    turned('gramophone horn', HORN, 14),
    'iron',
    BRASS,
    [x - 0.14, y + 0.34, z - 0.14],
    [1.25, 1.25, 1.25],
    [0.95, 0, -0.42]
  );
}

function clock(kit: StreetKit, dial: UvRect, [x, y, z]: Point, r: number, wood: Shade) {
  kit.shape(bevelled(1, 1, 0.16, 0.01), 'solid', wood, [x, y + r * 1.25, z], [r * 2.5, r * 2.5, 1]);
  kit.shape(bevelled(1, 1, 0.22, 0.01), 'solid', wood, [x, y + 0.03, z], [r * 3.4, 0.06, 1]);
  kit.shape(RING, 'iron', BRASS, [x, y + r * 1.3, z + 0.085], [r, r, r * 0.7]);
  kit.pane(dial, x, y + r * 0.32, z + 0.086, r * 1.96, r * 1.96);
}

function framed(kit: StreetKit, view: UvRect, [x, y, z]: Point, [w, h]: readonly [number, number], gilt: Shade) {
  const lean = 0.16;
  kit.within(leaningBack([x, y, z], lean), () => {
    kit.slab('solid', 0x3b2a1c, [0, h / 2, -0.02], [w + 0.1, h + 0.1, 0.02]);
    for (const up of [0.12, 0.88]) kit.slab('solid', 0x7a5a3c, [0, h * up, -0.036], [w + 0.04, 0.045, 0.014]);
    peg(kit, 'iron', 0x9a9ea1, [-w / 2, h * 0.86, -0.046], [w / 2, h * 0.86, -0.046], 0.004);
    for (const side of [-1, 1]) {
      kit.slab('solid', gilt, [side * (w / 2 + 0.025), h / 2, 0.012], [0.06, h + 0.11, 0.045]);
      kit.slab('solid', gilt, [0, h / 2 + side * (h / 2 + 0.025), 0.012], [w + 0.11, 0.06, 0.045]);
    }
    kit.pane(view, 0, 0, 0.006, w, h);
  });
}

const leaningBack = (at: Point, lean: number) => new THREE.Matrix4().makeRotationX(-lean).setPosition(...at);

const antiques = (bits: Bits) => (kit: StreetKit, width: number) => {
  const rng = kit.extra;
  tablecloth(kit, width + 0.22, 0.62, 0x33513f);
  riser(kit, width, [TOP, -0.4], [0.26, 0.34], 0x6b4a30);
  const [shelf, table] = [TOP + 0.26, TOP];
  gramophone(kit, [-0.28 * width, table, 0.14]);
  clock(kit, bits.dial, [0.1, shelf, -0.4], 0.17, WALNUT);
  clock(kit, bits.dial, [0.36 * width, table, 0.1], 0.12, 0x7a4c2c);
  clock(kit, bits.dial, [-0.42 * width, shelf, -0.4], 0.11, 0x33261d);
  framed(kit, bits.views[0], [0.3 * width, shelf + 0.05, -0.42], [0.62, 0.42], BRASS);
  framed(kit, bits.views[1], [-0.2 * width, shelf + 0.05, -0.46], [0.44, 0.52], 0x8a6a34);
  for (const [i, x] of [-0.06, 0.02, 0.17, 0.24].entries()) {
    const metal = i % 2 ? 0xb9bcbd : BRASS;
    kit.shape(turned('candlestick', CANDLESTICK, 8), 'iron', metal, [x * width, table, 0.12 + (i % 2) * 0.18], WHOLE);
  }
  for (const [i, x] of [-0.12, 0.09, 0.45].entries())
    kit.shape(
      turned('vase', VASE, 12),
      'solid',
      [0x3f6f9e, 0xe4dfd0, 0x2f6b5a][i],
      [x * width, table, 0.36],
      [1, 1 + rng() * 0.3, 1]
    );
  for (const x of [-0.46, 0.3]) {
    kit.shape(turned('teapot', TEAPOT, 10), 'iron', 0xc3c5c4, [x * width, table, 0.34], WHOLE);
    kit.rod('iron', 0xc3c5c4, [x * width + 0.06, table + 0.05, 0.34], [x * width + 0.16, table + 0.11, 0.34], 0.012);
  }
  for (let i = 0; i < 6; i++)
    kit.box(
      'solid',
      [0x6b2a20, 0x2d4a56, 0x7a6238][i % 3],
      [-0.02 * width + rng() * 0.03, table + i * 0.032, 0.36],
      [0.24, 0.03, 0.17]
    );
  suitcase(kit, [0.18 * width, 0, 1.0], [0.74, 0.24, 0.5], 0x7d5230);
  suitcase(kit, [0.17 * width, 0.24, 0.98], [0.62, 0.2, 0.42], 0x9a6a3c);
  suitcase(kit, [0.19 * width, 0.44, 1.0], [0.46, 0.15, 0.32], 0x4e3a33);
  framed(kit, bits.views[2], [-0.24 * width, 0.05, 0.96], [0.7, 0.5], 0x9c7b3f);
};

export const MARKET_PEOPLE: readonly Bystander[] = [
  { at: [-12.4, -14.35], yaw: 0.2, wears: { hat: { kind: 'cap', colour: 0x4a4438 }, cut: 'jacket', coat: 0x4b5a45 } },
  { at: [-10.6, -11.3], yaw: 3.4, woman: true, wears: { bag: { kind: 'tote', colour: 0xc9b48c } } },
  { at: [-4.35, -13.9], yaw: -0.15, woman: true, wears: { cut: 'jacket', coat: 0x7d8f6a } },
  { at: [-2.75, -11.75], yaw: 4.1, act: 'chat' },
  { at: [6.05, -13.95], yaw: 0.1, wears: { beard: true, cut: 'jacket', coat: 0x6b4a33 } },
  { at: [2.75, -11.6], yaw: 2.25, woman: true, act: 'chat', wears: { bag: { kind: 'handbag', colour: 0x5a3322 } } },
  { at: [12.7, -13.9], yaw: -0.2, woman: true, wears: { cut: 'dress', coat: 0x8a4a5c } },
  { at: [10.5, -11.45], yaw: 2.9 },
  { at: [-1.75, -18.45], yaw: 3.05, wears: { rucksack: 0x2f3a45 } },
];

export function portobelloStalls(kit: StreetKit, under: StreetKit, bits: Bits) {
  const [cream, red, teal, green, blue] = [0xf1e6cd, 0xb8323c, 0x1f7472, 0x3c7048, 0x3b628c];
  const stalls = [
    {
      x: -11.9,
      z: -13.1,
      yaw: 0.06,
      goods: greengrocer,
      skirt: 0x2f5a3c,
      stall: { width: 3.9, canvas: [green, cream] },
    },
    {
      x: -5.205,
      z: -12.663,
      yaw: 0,
      goods: flowers,
      skirt: null,
      stall: { width: 4.1, canvas: [red, cream], barrow: 0x8e2a33 },
    },
    {
      x: 5.205,
      z: -12.663,
      yaw: 0,
      goods: antiques(bits),
      skirt: null,
      stall: { width: 4.1, canvas: [teal, cream], barrow: 0x1d5f5e },
    },
    {
      x: 11.9,
      z: -13.1,
      yaw: -0.06,
      goods: vintage,
      skirt: 0x46495a,
      stall: { width: 3.9, canvas: [blue, cream] },
    },
  ] as const;
  for (const { x, z, yaw, stall, goods, skirt } of stalls) {
    kit.at(x, 0, z, yaw, () => marketStall(kit, { ...stall, goods: () => undefined }));
    under.at(x, 0, z, yaw, () => {
      goods(under, stall.width - 0.3);
      const end = stall.width / 2 - 0.04;
      if (skirt !== null) curtain(under, skirt, [-end, 0.65], [end, 0.65], [0.05, COUNTER], 0.18, 0.05);
    });
  }
}
