import * as THREE from 'three';
import { CONE, DISC, HALF_DRUM, RING } from './front-shapes';
import { VASE } from './goods-shapes';
import {
  barStool,
  cakeStand,
  coffeeMachine,
  counter,
  footRail,
  globe,
  longcaseClock,
  scales,
  sweetTray,
  till,
  wireless,
} from './shop-props';
import { mannequin, plinth } from './shop-window';
import { turned } from './street-furniture';
import { lit, type Point, type Shade, type StreetKit, tinted } from './street-kit';

export interface Counter {
  trade: 'sweets' | 'curios' | 'cafe' | 'tickets' | 'news' | 'hi-fi' | 'hats';
  back: Shade;
  floor: Shade;
}

type Stock = (goods: StreetKit, width: number, floor: number, depth: number) => void;

const WOOD = 0x6b4a30;
const DYES = [0xb4483a, 0xd9a441, 0x3f7a6a, 0x3c5a8c, 0xd8cbb0, 0x7a3b5e, 0x8fae5a, 0xc96f3b] as const;

const pick = (goods: StreetKit) => DYES[Math.floor(goods.extra() * DYES.length)];

function shelves(
  goods: StreetKit,
  width: number,
  z: number,
  heights: readonly number[],
  place: (x: number, y: number) => void
) {
  for (const y of heights) {
    goods.box('solid', WOOD, [0, y - 0.04, z], [width, 0.04, 0.34]);
    const count = Math.floor(width / 0.27);
    for (let i = 0; i < count; i++) place(((i + 0.5) / count - 0.5) * (width - 0.1), y);
  }
}

const sweets: Stock = (goods, width, floor, depth) => {
  shelves(goods, width - 0.3, -depth + 0.22, [floor + 0.7, floor + 1.12, floor + 1.54, floor + 1.96], (x, y) => {
    goods.shape(HALF_DRUM, 'solid', pick(goods), [x, y, -depth + 0.24], [0.09, 0.22, 0.09]);
    goods.post('solid', 0xb9b4ac, [x, y + 0.22, -depth + 0.24], 0.076, 0.04);
  });
  const wide = width * 0.6;
  counter(goods, [0.4, floor, -1.2], wide, { body: 0x8f4a58, panel: 0xd9a3a6, field: 0xc4828a, top: 0xe8dfd2 });
  for (let i = 0; i < 3; i++) sweetTray(goods, [0.4 + (i / 3 - 0.36) * wide, floor + 1, -1.16], pick(goods));
  scales(goods, [0.4 + wide / 2 - 0.3, floor + 1, -1.22]);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.9;
    goods.rod('solid', 0xd9d0c4, [x, floor, -0.35], [x, floor + 0.5, -0.35], 0.012);
    goods.shape(DISC, 'solid', pick(goods), [x, floor + 0.62, -0.34], [0.15, 0.15, 1]);
    goods.shape(DISC, 'solid', 0xe8dcc8, [x, floor + 0.62, -0.335], [0.09, 0.09, 1]);
  }
};

type Piece = (goods: StreetKit, at: Point, tone: number) => void;

const GILT = 0xc79f5a;
const CANDLESTICK = turned(
  'curio-candlestick',
  [
    [0.92, 0],
    [1, 0.05],
    [0.34, 0.12],
    [0.24, 0.3],
    [0.46, 0.4],
    [0.22, 0.5],
    [0.24, 0.86],
    [0.56, 0.93],
    [0.5, 1],
  ],
  8
);

const books: Piece = (goods, [x, y, z]) => {
  for (const [i, tall] of [0.25, 0.21, 0.27, 0.23].entries()) {
    const [at, tone] = [x - 0.085 + i * 0.046, pick(goods)];
    const lean = i === 3 ? 0.16 : 0;
    goods.slab('solid', tone, [at + lean * 0.12, y + tall / 2, z], [0.042, tall, 0.17], [0, 0, lean]);
    if (!lean)
      for (const up of [0.2, 0.8]) goods.box('solid', GILT, [at, y + tall * up, z + 0.085], [0.044, 0.012, 0.004]);
  }
};

const vase: Piece = (goods, [x, y, z], tone) => {
  const [wide, tall] = [0.075 + goods.extra() * 0.02, 0.25 + goods.extra() * 0.08];
  goods.shape(VASE, 'solid', tone, [x, y, z], [wide, tall, wide]);
  goods.shape(DISC, 'solid', 0x16110f, [x, y + tall * 0.95, z], [wide * 0.6, wide * 0.6, 1], [-Math.PI / 2, 0, 0]);
  for (const [up, across] of [
    [0.42, 1.01],
    [1, 0.66],
  ])
    goods.shape(RING, 'solid', GILT, [x, y + tall * up, z], [wide * across, wide * across, 0.07], [Math.PI / 2, 0, 0]);
};

const candlesticks: Piece = (goods, [x, y, z]) => {
  for (const [side, tall] of [
    [-0.055, 0.2],
    [0.055, 0.15],
  ]) {
    goods.shape(CANDLESTICK, 'solid', GILT, [x + side, y, z - side * 0.4], [0.046, tall, 0.046]);
    goods.post('solid', 0xf1e6cd, [x + side, y + tall, z - side * 0.4], 0.013, 0.11);
  }
};

const framedView: Piece = (goods, [x, y, z], tone) => {
  goods.within(new THREE.Matrix4().makeRotationX(-0.16).setPosition(x, y + 0.012, z - 0.02), () => {
    goods.box('solid', GILT, [0, 0, 0], [0.23, 0.29, 0.024]);
    goods.sheet('solid', 0xf3d9a4, [-0.088, 0.03, 0.014], [0.176, 0, 0], [0, 0.23, 0], 0x86a9bd);
    goods.shape(DISC, 'solid', 0xfbeec2, [0.035, 0.17, 0.015], [0.022, 0.022, 1]);
    goods.sheet('solid', 0x2f4a43, [-0.088, 0.03, 0.017], [0.176, 0, 0], [0, 0.085, 0], tone);
  });
};

const mask: Piece = (goods, [x, y, z], tone) => {
  goods.post('solid', 0x2a211b, [x, y, z], 0.055, 0.02);
  goods.rod('solid', 0x2a211b, [x, y, z], [x, y + 0.14, z - 0.01], 0.009);
  goods.ball('solid', 0xf0e6d2, [x, y + 0.2, z], [0.082, 0.112, 0.05]);
  for (const side of [-1, 1]) {
    goods.ball('solid', tone, [x + side * 0.034, y + 0.222, z + 0.036], [0.031, 0.021, 0.016]);
    goods.ball('solid', 0x16110f, [x + side * 0.034, y + 0.22, z + 0.045], [0.018, 0.009, 0.011]);
  }
  goods.shape(CONE, 'solid', 0xe6d8bf, [x, y + 0.168, z + 0.044], [0.014, 0.05, 0.022]);
  goods.ball('solid', 0xa23a34, [x, y + 0.142, z + 0.038], [0.022, 0.009, 0.012]);
  goods.shape(RING, 'solid', GILT, [x, y + 0.2, z], [0.084, 0.114, 0.12]);
};

const casket: Piece = (goods, [x, y, z], tone) => {
  goods.box('solid', tone, [x, y, z], [0.21, 0.1, 0.15]);
  goods.box('solid', tinted(tone, 1.15), [x, y + 0.1, z], [0.22, 0.035, 0.16]);
  goods.box('solid', tone, [x, y + 0.135, z], [0.16, 0.022, 0.1]);
  for (const side of [-1, 1]) goods.box('solid', GILT, [x + side * 0.07, y, z], [0.02, 0.137, 0.164]);
  goods.box('solid', GILT, [x, y + 0.08, z + 0.08], [0.034, 0.04, 0.012]);
};

const plate: Piece = (goods, [x, y, z], tone) => {
  for (const side of [-1, 1])
    goods.rod('solid', 0x3a2a1e, [x + side * 0.05, y, z + 0.05], [x + side * 0.03, y + 0.17, z - 0.06], 0.008);
  for (const [wide, colour, out] of [
    [0.118, 0xefe6d2, 0],
    [0.1, tone, 0.004],
    [0.066, 0xefe6d2, 0.008],
    [0.026, tone, 0.012],
  ] as const)
    goods.shape(DISC, 'solid', colour, [x, y + 0.128, z + out], [wide, wide, 1], [-0.22, 0, 0]);
};

const hourglass: Piece = (goods, [x, y, z], tone) => {
  for (const up of [0, 0.236]) goods.post('solid', tone, [x, y + up, z], 0.066, 0.02);
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2;
    const [px, pz] = [x + Math.sin(turn) * 0.054, z + Math.cos(turn) * 0.054];
    goods.rod('solid', GILT, [px, y + 0.02, pz], [px, y + 0.236, pz], 0.006);
  }
  goods.shape(CONE, 'solid', 0xe8c98a, [x, y + 0.02, z], [0.04, 0.108, 0.04]);
  goods.shape(CONE, 'solid', 0xd9e2e0, [x, y + 0.236, z], [0.04, -0.108, 0.04]);
};

const PIECES = [books, vase, candlesticks, framedView, mask, casket, plate, hourglass];

const curios: Stock = (goods, width, floor, depth) => {
  let last = 0;
  shelves(goods, width - 0.3, -depth + 0.24, [floor + 0.62, floor + 1.14, floor + 1.7], (x, y) => {
    last = (last + 1 + Math.floor(goods.extra() * (PIECES.length - 1))) % PIECES.length;
    PIECES[last](goods, [x, y, -depth + 0.26], pick(goods));
  });
  for (const [i, tone] of [0x7a4a2c, 0x4d3a2e, 0x8b6a45].entries()) {
    goods.box('solid', tone, [-1.3, floor + i * 0.27, -0.8], [0.9 - i * 0.12, 0.26, 0.5]);
    goods.box('solid', 0xc79f5a, [-1.3, floor + i * 0.27 + 0.1, -0.54], [0.12, 0.06, 0.02]);
  }
  plinth(goods, [1.2, floor, -0.8], [0.5, 0.72, 0.5], WOOD);
  globe(goods, [1.2, floor + 0.72, -0.8]);
  longcaseClock(goods, [0.05, floor, -0.9]);
};

const cafe: Stock = (goods, width, floor, depth) => {
  shelves(goods, width - 0.4, -depth + 0.2, [floor + 1.2, floor + 1.66], (x, y) => {
    goods.rod('solid', pick(goods), [x, y, -depth + 0.2], [x, y + 0.24, -depth + 0.2], 0.036);
    goods.rod('solid', 0x2a2420, [x, y + 0.24, -depth + 0.2], [x, y + 0.33, -depth + 0.2], 0.014);
  });
  const wide = width - 1;
  counter(goods, [0, floor, -1.5], wide, { body: 0x2f4a43, panel: 0x4f7a6e, field: 0x3c5f56, top: 0xe9dfcc });
  footRail(goods, [0, floor + 0.16, -1.1], wide, 0.14);
  coffeeMachine(goods, [-0.8, floor + 1, -1.52]);
  cakeStand(goods, [0.75, floor + 1, -1.5]);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.05;
    barStool(goods, [x, floor, -0.86]);
    goods.rod('solid', 0x1f1b1a, [x, floor + 2.05, -1.2], [x, floor + 2.66, -1.2], 0.008);
    goods.post('solid', 0x1f1b1a, [x, floor + 2.02, -1.2], 0.035, 0.05);
    goods.ball('glow', lit(0xffc27a, 4), [x, floor + 1.94, -1.2], [0.08, 0.095, 0.08]);
  }
};

const tickets: Stock = (goods, width, floor, depth) => {
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.94;
    goods.box('solid', 0xc7a258, [x, floor + 0.98, -depth + 0.03], [0.78, 1.2, 0.03]);
    goods.sheet('solid', pick(goods), [x - 0.35, floor + 1.02, -depth + 0.06], [0.7, 0, 0], [0, 1.12, 0], pick(goods));
    goods.shape(DISC, 'solid', 0xf0dfb8, [x, floor + 1.72, -depth + 0.07], [0.18, 0.18, 1]);
    goods.sheet('solid', 0x201820, [x - 0.27, floor + 1.14, -depth + 0.07], [0.54, 0, 0], [0, 0.13, 0]);
  }
  const wide = width - 1.2;
  counter(goods, [0, floor, -1.35], wide, { body: 0x5a2024, panel: 0x8c3a34, field: 0x742c2a, top: 0xb98a4a });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.3;
    goods.box('solid', 0xc7a258, [x, floor + 1, -1.35], [0.05, 0.74, 0.05]);
    till(goods, [x + 0.5, floor + 1, -1.42]);
  }
  for (let i = -9; i <= 9; i++) {
    const x = (i / 9.5) * (wide / 2);
    goods.rod('solid', 0xc7a258, [x, floor + 1.42, -1.35], [x, floor + 1.74, -1.35], 0.008);
  }
  for (const y of [1.42, 1.72]) goods.box('solid', 0xc7a258, [0, floor + y, -1.35], [wide, 0.04, 0.06]);
};

const news: Stock = (goods, width, floor, depth) => {
  for (let row = 0; row < 5; row++) {
    const [y, z] = [floor + 0.3 + row * 0.42, -depth + 0.42 - row * 0.05];
    goods.box('solid', WOOD, [0, y - 0.04, z], [width - 0.3, 0.05, 0.16]);
    const count = Math.floor((width - 0.4) / 0.27);
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * (width - 0.4);
      goods.sheet('solid', pick(goods), [x - 0.11, y, z + 0.06], [0.22, 0, 0], [0, 0.31, -0.07], pick(goods));
      goods.sheet('solid', 0xf2ead6, [x - 0.09, y + 0.23, z + 0.012], [0.18, 0, 0], [0, 0.05, -0.011]);
    }
  }
  for (const x of [-1.5, 0.1, 1.6]) {
    const tall = x > 0 ? 7 : 5;
    for (let i = 0; i < tall; i++)
      goods.box(
        'solid',
        i % 2 ? 0xcfc6b2 : 0xe6dfcd,
        [x + goods.extra() * 0.03, floor + i * 0.06, -0.55],
        [0.5, 0.055, 0.38]
      );
    const top = floor + tall * 0.06 + 0.004;
    goods.floor('solid', 0x2a2624, x - 0.2, -0.72, x + 0.22, -0.64, top);
    goods.floor('solid', pick(goods), x - 0.2, -0.61, x + 0.02, -0.4, top);
    for (let i = 0; i < 4; i++)
      goods.floor('solid', 0x8b857a, x + 0.05, -0.6 + i * 0.055, x + 0.22, -0.57 + i * 0.055, top);
  }
};

const hifi: Stock = (goods, width, floor, depth) => {
  for (const x of [-1.85, -1.1, 1.1, 1.85]) {
    const tall = Math.abs(x) > 1.5 ? 1.5 : 1.05;
    goods.box('solid', 0x54382a, [x, floor, -1], [0.56, tall, 0.44]);
    for (let i = 0; i < 2; i++) {
      const y = floor + tall * (0.3 + i * 0.42);
      goods.shape(DISC, 'solid', 0x17161a, [x, y, -0.775], [0.2 - i * 0.05, 0.2 - i * 0.05, 1]);
      goods.shape(DISC, 'solid', 0x55535c, [x, y, -0.77], [0.07, 0.07, 1]);
    }
  }
  plinth(goods, [0, floor, -0.95], [1.2, 0.62, 0.5], 0xb7b1a8);
  goods.box('solid', 0x2a2a30, [0, floor + 0.62, -0.95], [0.9, 0.24, 0.36]);
  for (let i = 0; i < 6; i++) {
    const lamp = lit(i % 2 ? 0x57d6ff : 0xffb45a, 3);
    goods.shape(DISC, 'glow', lamp, [(i - 2.5) * 0.12, floor + 0.74, -0.768], [0.017, 0.017, 1]);
  }
  shelves(goods, width - 0.4, -depth + 0.2, [floor + 1.3, floor + 1.85], (x, y) => {
    const tone = goods.extra() < 0.5 ? 0x2a2a30 : pick(goods);
    wireless(goods, [x, y, -depth + 0.2], 0.16 + goods.extra() * 0.14, tone);
  });
};

const hats: Stock = (goods, width, floor, depth) => {
  for (const [i, x] of [-1.45, 0.1, 1.5].entries()) {
    plinth(goods, [x, floor, -0.9], [0.8, 0.12, 0.7], 0x8d8372);
    const cloth = [0x2a3042, 0x5d4a38, 0x7a2432][i];
    mannequin(
      goods,
      [x, floor + 0.12, -0.9],
      { garment: i === 2 ? 'gown' : 'coat', cloth, trim: 0xb3a68c },
      0.4 - i * 0.4
    );
    goods.post('solid', 0x1b1a20, [x, floor + 1.88, -0.9], 0.17, 0.02);
    goods.post('solid', 0x1b1a20, [x, floor + 1.9, -0.9], 0.1, i ? 0.12 : 0.2);
  }
  shelves(goods, width - 0.4, -depth + 0.2, [floor + 1.5, floor + 2], (x, y) => {
    goods.post('solid', pick(goods), [x, y + 0.02, -depth + 0.2], 0.075, 0.1);
    goods.post('solid', 0x2a2420, [x, y, -depth + 0.2], 0.12, 0.02);
  });
};

const STOCK: Record<Counter['trade'], Stock> = { sweets, curios, cafe, tickets, news, 'hi-fi': hifi, hats };

export function furnish(goods: StreetKit, { trade }: Counter, width: number, floor: number, depth: number) {
  STOCK[trade](goods, width, floor, depth);
}
