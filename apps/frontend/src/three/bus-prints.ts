import { area, line, oval, shaded, tone } from './painted-people';
import { type Picture, printBook } from './print-book';
import { enamel, INK, letter, NAVY, PAPER, pane, paragraph, RED, SANS, SERIF, strip } from './print-kit';
import type { Ctx } from './street-atlas';

const ADVERT = { wide: 0.92, tall: 0.23 };
const heavy = { face: SERIF, weight: 800 } as const;
const plain = { face: SANS, weight: 600 } as const;

function advert(ground: string, draw: (ctx: Ctx) => void): Picture {
  const { wide, tall } = ADVERT;
  return pane(wide, tall, 420, (ctx) => {
    ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.06, 0.9);
    ctx.fillRect(-wide / 2, 0, wide, tall);
    draw(ctx);
  });
}

function moustache(ctx: Ctx, x: number, y: number, size: number, ink: string) {
  for (const side of [-1, 1])
    area(ctx, ink, [
      [x, y + size * 0.1],
      [x + side * size * 0.4, y + size * 0.22],
      [x + side * size, y + size * 0.02],
      [x + side * size * 1.25, y + size * 0.26],
      [x + side * size * 0.9, y - size * 0.24],
      [x + side * size * 0.3, y - size * 0.2],
      [x, y - size * 0.06],
    ]);
}

const pictures = {
  gum: advert('#d9a72a', (ctx) => {
    oval(ctx, '#e8637c', [-0.33, 0.115], 0.082, 0.082);
    oval(ctx, '#f7b0bd', [-0.36, 0.145], 0.02, 0.014);
    letter(ctx, 'GUMSHOE GUM', [0.08, 0.145], 0.075, '#5b1217', { ...heavy, wide: 0.6 });
    letter(ctx, 'Sticks to any suspect', [0.08, 0.066], 0.042, INK, { ...plain, wide: 0.56 });
  }),
  wax: advert('#1f4a43', (ctx) => {
    moustache(ctx, -0.31, 0.12, 0.09, '#0c1a18');
    letter(ctx, 'DOBBS’ MOUSTACHE WAX', [0.1, 0.148], 0.058, '#f0d58a', { ...heavy, wide: 0.6 });
    letter(ctx, 'Your own mother will ask who you are', [0.1, 0.07], 0.036, PAPER, { ...plain, wide: 0.6 });
  }),
  clue: advert('#e9dfc6', (ctx) => {
    letter(ctx, 'THE DAILY CLUE', [0, 0.152], 0.082, INK, { ...heavy, wide: 0.8 });
    line(ctx, INK, 0.004, [
      [-0.4, 0.106],
      [0.4, 0.106],
    ]);
    letter(ctx, 'He reads it. So should you.', [0, 0.06], 0.046, RED, { ...plain, wide: 0.76 });
  }),
  coat: advert('#7c2320', (ctx) => {
    area(ctx, '#c79a5b', [
      [-0.38, 0.02],
      [-0.35, 0.19],
      [-0.31, 0.21],
      [-0.27, 0.19],
      [-0.24, 0.02],
    ]);
    line(ctx, '#6d4a22', 0.008, [
      [-0.375, 0.1],
      [-0.245, 0.1],
    ]);
    letter(ctx, 'TRENCH & SONS', [0.1, 0.148], 0.068, '#f3dfae', { ...heavy, wide: 0.58 });
    letter(ctx, 'Coats with one more pocket than you think', [0.1, 0.068], 0.034, PAPER, { ...plain, wide: 0.6 });
  }),
  tea: advert('#29406b', (ctx) => {
    area(ctx, '#f0ead8', [
      [-0.4, 0.14],
      [-0.37, 0.05],
      [-0.27, 0.05],
      [-0.24, 0.14],
    ]);
    for (const x of [-0.35, -0.29])
      line(ctx, tone('#f0ead8', 1, 0.6), 0.007, [
        [x, 0.155],
        [x + 0.012, 0.175],
        [x, 0.2],
      ]);
    letter(ctx, 'INTERROGATION BLEND', [0.1, 0.148], 0.058, '#f6cf6a', { ...heavy, wide: 0.6 });
    letter(ctx, 'Two cups and they tell you everything', [0.1, 0.07], 0.036, PAPER, { ...plain, wide: 0.6 });
  }),
  lamp: advert('#3a2c55', (ctx) => {
    oval(ctx, tone('#ffe08a', 1, 0.3), [-0.32, 0.12], 0.1, 0.1);
    oval(ctx, '#ffe08a', [-0.32, 0.12], 0.045, 0.045);
    letter(ctx, 'FOGG’S LAMPS', [0.09, 0.148], 0.072, '#ffe08a', { ...heavy, wide: 0.58 });
    letter(ctx, 'See him first', [0.09, 0.066], 0.046, PAPER, { ...plain, wide: 0.5 });
  }),
  seats: pane(0.34, 0.05, 900, strip('Seated 28 below · 36 above', 0.34, 0.05, NAVY, PAPER)),
  bell: pane(0.3, 0.05, 900, strip('One ring to stop', 0.3, 0.05, '#7a1d1d', PAPER)),
  mind: pane(0.44, 0.055, 900, strip('Mind your head and your secrets', 0.44, 0.055, '#7a1d1d', PAPER)),
  rules: pane(0.3, 0.36, 700, (ctx) => {
    enamel(ctx, 0.3, 0.36, PAPER, NAVY);
    letter(ctx, 'PASSENGERS', [0, 0.315], 0.034, NAVY, { ...heavy, wide: 0.25 });
    paragraph(
      ctx,
      ['must not follow', 'other passengers', 'more closely than', 'is polite.', '', 'False beards', 'travel free.'],
      0.265,
      0.025,
      0.034,
      0.25
    );
  }),
  opened: pane(0.2, 0.06, 900, strip('Pull', 0.2, 0.06, '#c9b98a', INK)),
} satisfies Record<string, Picture>;

export type BusPrint = keyof typeof pictures;
export const ADVERTS = ['gum', 'wax', 'clue', 'coat', 'tea', 'lamp'] as const satisfies readonly BusPrint[];
export const busPrints = printBook<BusPrint>('bus-inside', pictures);
