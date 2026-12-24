import { DISC } from './front-shapes';
import { mannequin, plinth } from './shop-window';
import { BULB, lit, type Point, type Shade, type StreetKit } from './street-kit';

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
    goods.rod('solid', pick(goods), [x, y, -depth + 0.24], [x, y + 0.22, -depth + 0.24], 0.088);
    goods.rod('solid', 0xb9b4ac, [x, y + 0.22, -depth + 0.24], [x, y + 0.26, -depth + 0.24], 0.07);
  });
  goods.box('solid', 0xb8767f, [0.4, floor, -1.2], [width * 0.6, 0.92, 0.5], 0xe2d6c8);
  for (let i = 0; i < 9; i++) {
    const at: Point = [0.4 + (i - 4) * 0.28, floor + 0.98, -1.2];
    goods.ball('solid', pick(goods), at, [0.1, 0.075, 0.13]);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.9;
    goods.rod('solid', 0xd9d0c4, [x, floor, -0.35], [x, floor + 0.5, -0.35], 0.012);
    goods.shape(DISC, 'solid', pick(goods), [x, floor + 0.62, -0.34], [0.15, 0.15, 1]);
    goods.shape(DISC, 'solid', 0xe8dcc8, [x, floor + 0.62, -0.335], [0.09, 0.09, 1]);
  }
};

const curios: Stock = (goods, width, floor, depth) => {
  shelves(goods, width - 0.3, -depth + 0.24, [floor + 0.62, floor + 1.14, floor + 1.7], (x, y) => {
    const roll = goods.extra();
    const tone = pick(goods);
    if (roll < 0.4) goods.box('solid', tone, [x, y, -depth + 0.26], [0.13 + roll * 0.2, 0.2 + roll * 0.4, 0.2]);
    else if (roll < 0.75) goods.ball('solid', tone, [x, y + 0.11, -depth + 0.26], [0.1, 0.12, 0.1]);
    else goods.rod('solid', tone, [x, y, -depth + 0.26], [x, y + 0.34, -depth + 0.26], 0.045);
  });
  for (const [i, tone] of [0x7a4a2c, 0x4d3a2e, 0x8b6a45].entries()) {
    goods.box('solid', tone, [-1.3, floor + i * 0.27, -0.8], [0.9 - i * 0.12, 0.26, 0.5]);
    goods.box('solid', 0xc79f5a, [-1.3, floor + i * 0.27 + 0.1, -0.54], [0.12, 0.06, 0.02]);
  }
  plinth(goods, [1.2, floor, -0.8], [0.5, 0.72, 0.5], WOOD);
  goods.ball('solid', 0x4b7f95, [1.2, floor + 1.02, -0.8], [0.25, 0.25, 0.25]);
  goods.ball('solid', 0xb99a5e, [1.13, floor + 1.06, -0.72], [0.18, 0.17, 0.18]);
  goods.rod('solid', 0xc79f5a, [1.2, floor + 0.72, -0.8], [1.2, floor + 1.32, -0.8], 0.014);
  goods.box('solid', 0x5c3a22, [0.05, floor, -0.9], [0.5, 1.5, 0.34]);
  goods.shape(DISC, 'solid', 0xe8dcbc, [0.05, floor + 1.22, -0.72], [0.17, 0.17, 1]);
};

const cafe: Stock = (goods, width, floor, depth) => {
  shelves(goods, width - 0.4, -depth + 0.2, [floor + 1.2, floor + 1.66], (x, y) => {
    goods.rod('solid', pick(goods), [x, y, -depth + 0.2], [x, y + 0.24, -depth + 0.2], 0.036);
    goods.rod('solid', 0x2a2420, [x, y + 0.24, -depth + 0.2], [x, y + 0.33, -depth + 0.2], 0.014);
  });
  goods.box('solid', 0x3c5a52, [0, floor, -1.5], [width - 1, 1, 0.55], 0xd9cbb4);
  goods.box('solid', 0xa9adb3, [-0.8, floor + 1, -1.55], [0.75, 0.42, 0.4], 0xd3d6da);
  for (const dx of [-0.2, 0.2])
    goods.rod('solid', 0x2a2420, [-0.8 + dx, floor + 1.12, -1.3], [-0.8 + dx, floor + 1.12, -1.16], 0.02);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.05;
    goods.rod('solid', 0x8c8f96, [x, floor, -0.9], [x, floor + 0.7, -0.9], 0.03);
    goods.rod('solid', 0x9c3a2e, [x, floor + 0.7, -0.9], [x, floor + 0.77, -0.9], 0.18);
    goods.rod('solid', 0x1f1b1a, [x, floor + 2.05, -1.2], [x, floor + 2.66, -1.2], 0.008);
    goods.shape(BULB, 'glow', lit(0xffc27a, 4), [x, floor + 1.94, -1.2], [0.09, 0.11, 0.09]);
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
  goods.box('solid', 0x5a2024, [0, floor, -1.35], [width - 1.2, 1.02, 0.5], 0xb98a4a);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.3;
    goods.box('solid', 0xc7a258, [x, floor + 1.02, -1.35], [0.05, 0.72, 0.05]);
    goods.box('solid', 0x2c2a30, [x + 0.45, floor + 1.02, -1.4], [0.34, 0.26, 0.24]);
  }
  goods.box('solid', 0xc7a258, [0, floor + 1.72, -1.35], [width - 1.2, 0.07, 0.1]);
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
    goods.box('solid', 0xd8d0be, [x, floor, -0.55], [0.5, 0.3 + (x > 0 ? 0.12 : 0), 0.38], 0xe9e2d0);
    goods.sheet('solid', 0x2a2624, [x - 0.2, floor + 0.08, -0.35], [0.4, 0, 0], [0, 0.09, 0]);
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
    goods.shape(
      BULB,
      'glow',
      lit(i % 2 ? 0x57d6ff : 0xffb45a, 3),
      [(i - 2.5) * 0.12, floor + 0.74, -0.765],
      [0.02, 0.02, 0.02]
    );
  }
  shelves(goods, width - 0.4, -depth + 0.2, [floor + 1.3, floor + 1.85], (x, y) => {
    goods.box(
      'solid',
      goods.extra() < 0.5 ? 0x2a2a30 : pick(goods),
      [x, y, -depth + 0.2],
      [0.2, 0.16 + goods.extra() * 0.14, 0.2]
    );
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
    goods.rod('solid', 0x1b1a20, [x, floor + 1.88, -0.9], [x, floor + 1.9, -0.9], 0.17);
    goods.rod('solid', 0x1b1a20, [x, floor + 1.9, -0.9], [x, floor + (i ? 2.02 : 2.1), -0.9], 0.1);
  }
  shelves(goods, width - 0.4, -depth + 0.2, [floor + 1.5, floor + 2], (x, y) => {
    goods.rod('solid', pick(goods), [x, y, -depth + 0.2], [x, y + 0.12, -depth + 0.2], 0.075);
    goods.rod('solid', 0x2a2420, [x, y, -depth + 0.2], [x, y + 0.02, -depth + 0.2], 0.12);
  });
};

const STOCK: Record<Counter['trade'], Stock> = { sweets, curios, cafe, tickets, news, 'hi-fi': hifi, hats };

export function furnish(goods: StreetKit, { trade }: Counter, width: number, floor: number, depth: number) {
  STOCK[trade](goods, width, floor, depth);
}
