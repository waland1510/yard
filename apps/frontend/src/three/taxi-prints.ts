import { area, face, line, oval, shaded, tone } from './painted-people';
import { type Picture, printBook } from './print-book';
import {
  enamel,
  grain,
  INK,
  letter,
  NAVY,
  PAPER,
  pane,
  paragraph,
  RED,
  SANS,
  SERIF,
  screws,
  speckle,
  strip,
} from './print-kit';
import { dialFace } from './stock-art';
import type { Ctx } from './street-atlas';

const heavy = { face: SERIF, weight: 800 } as const;
const plain = { face: SANS, weight: 600 } as const;
const BRASS = '#c9a14c';

function licence(ctx: Ctx) {
  const [wide, tall] = [0.17, 0.2];
  enamel(ctx, wide, tall, '#f4efe2', '#2a2a2c');
  letter(ctx, 'LONDON', [0, 0.17], 0.021, INK, { ...heavy, wide: 0.13 });
  letter(ctx, '163', [0, 0.118], 0.074, RED, { ...heavy, wide: 0.13 });
  paragraph(ctx, ['LICENSED TO CARRY', '4 PASSENGERS', 'AND ONE SECRET'], 0.066, 0.0145, 0.019, 0.14);
  screws(ctx, wide, tall, 0.013, '#9a9a96');
}

function fares(ctx: Ctx) {
  const [wide, tall] = [0.2, 0.24];
  enamel(ctx, wide, tall, PAPER, NAVY);
  letter(ctx, 'FARES', [0, 0.207], 0.03, NAVY, { ...heavy, wide: 0.15 });
  const rows = [
    ['To the river', '£3.80'],
    ['Over the river', '£4.60'],
    ['Round in circles', '£9.90'],
    ['“Follow that cab!”', 'free'],
    ['Silence', 'extra'],
  ];
  for (const [i, [words, price]] of rows.entries()) {
    const y = 0.166 - i * 0.031;
    letter(ctx, words, [-0.034, y], 0.0155, INK, { ...plain, wide: 0.105 });
    letter(ctx, price, [0.066, y], 0.0165, RED, { ...heavy, wide: 0.045 });
    line(ctx, tone('#7d6d52', 1, 0.4), 0.001, [
      [-0.086, y - 0.014],
      [0.086, y - 0.014],
    ]);
  }
}

function newspaper(ctx: Ctx) {
  const [wide, tall] = [0.3, 0.2];
  ctx.fillStyle = shaded(ctx, '#ddd5bf', [-wide / 2, tall], [wide / 2, 0], 1.08, 0.84);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  letter(ctx, 'THE DAILY CLUE', [0, 0.18], 0.03, INK, { ...heavy, wide: 0.27 });
  line(ctx, INK, 0.0014, [
    [-0.14, 0.161],
    [0.14, 0.161],
  ]);
  letter(ctx, 'MR X TOOK A TAXI', [0, 0.138], 0.032, INK, { ...heavy, wide: 0.27 });
  ctx.fillStyle = '#77705f';
  ctx.fillRect(-0.135, 0.02, 0.1, 0.092);
  area(ctx, '#2b2824', [
    [-0.12, 0.02],
    [-0.115, 0.052],
    [-0.1, 0.062],
    [-0.07, 0.062],
    [-0.055, 0.052],
    [-0.05, 0.02],
  ]);
  oval(ctx, '#3b3630', [-0.085, 0.076], 0.012, 0.015);
  area(ctx, '#1f1c19', [
    [-0.108, 0.083],
    [-0.1, 0.09],
    [-0.095, 0.104],
    [-0.075, 0.104],
    [-0.07, 0.09],
    [-0.062, 0.083],
  ]);
  for (const x of [-0.02, 0.062])
    for (let row = 0; row < 11; row++) {
      ctx.fillStyle = tone('#3d382f', 1, 0.65);
      ctx.fillRect(x, 0.108 - row * 0.0085, 0.07 - (row % 4 === 3 ? 0.024 : 0), 0.0032);
    }
  line(ctx, tone('#5b5242', 1, 0.45), 0.002, [
    [-0.15, 0.101],
    [0.15, 0.099],
  ]);
}

const DRIVER = {
  skin: '#c98e6c',
  hair: '#6f675b',
  cut: 'crop',
  garment: 'jacket',
  cloth: '#2f3a49',
  under: '#d8d2c4',
} as const;

function mirror(ctx: Ctx) {
  ctx.fillStyle = shaded(ctx, '#2f353d', [-0.12, 0.07], [0.12, 0], 1.3, 0.6);
  ctx.fillRect(-0.12, 0, 0.24, 0.07);
  ctx.save();
  ctx.translate(-0.03, 0.02);
  ctx.scale(1.15, 1.15);
  face(ctx, [0, 0], DRIVER, 0.25);
  area(ctx, '#4a4232', [
    [-0.1, 0.036],
    [0.1, 0.036],
    [0.09, 0.08],
    [-0.09, 0.08],
  ]);
  area(ctx, '#2f2a20', [
    [-0.096, 0.03],
    [0.092, 0.03],
    [0.1, 0.04],
    [-0.1, 0.04],
  ]);
  ctx.restore();
  area(ctx, 'rgba(210, 225, 245, 0.13)', [
    [0.02, 0],
    [0.06, 0],
    [0.11, 0.07],
    [0.07, 0.07],
  ]);
}

function lost(ctx: Ctx) {
  const [wide, tall] = [0.36, 0.28];
  enamel(ctx, wide, tall, '#1f4a43', BRASS);
  letter(ctx, 'LOST SOMETHING?', [0, 0.232], 0.037, '#f3dfae', { ...heavy, wide: 0.31 });
  oval(ctx, tone('#f3dfae', 1, 0.16), [-0.1, 0.135], 0.056, 0.056);
  for (const [ink, thick] of [
    ['#0f2723', 0.016],
    [BRASS, 0.011],
  ] as const) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.arc(-0.1, 0.135, 0.053, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, ink, thick * 1.4, [
      [-0.062, 0.097],
      [-0.03, 0.064],
    ]);
  }
  letter(ctx, 'WE FOUND IT', [0.075, 0.158], 0.026, PAPER, { ...plain, wide: 0.17 });
  letter(ctx, 'YESTERDAY', [0.075, 0.122], 0.026, PAPER, { ...plain, wide: 0.17 });
  letter(ctx, '221c Baker Street, ring twice', [0, 0.032], 0.021, '#f3dfae', { ...plain, wide: 0.31 });
}

function dials(ctx: Ctx) {
  grain(ctx, 31, [-0.17, 0, 0.34, 0.15], '#6d4223', false);
  for (const [x, words, turn] of [
    [-0.078, 'M.P.H.', 0.62],
    [0.078, 'PETROL', -0.75],
  ] as const) {
    oval(ctx, '#8f8a7d', [x, 0.075], 0.064, 0.064);
    oval(ctx, '#0f1012', [x, 0.075], 0.058, 0.058);
    for (let i = 0; i <= 10; i++) {
      const at = -2.3 + i * 0.46;
      line(ctx, '#e9dcb0', i % 2 ? 0.0016 : 0.003, [
        [x + Math.sin(at) * 0.044, 0.075 + Math.cos(at) * 0.044],
        [x + Math.sin(at) * 0.053, 0.075 + Math.cos(at) * 0.053],
      ]);
    }
    letter(ctx, words, [x, 0.052], 0.011, '#e9dcb0', { ...plain, wide: 0.05 });
    line(ctx, '#ff6a3c', 0.003, [
      [x, 0.075],
      [x + Math.sin(turn) * 0.046, 0.075 + Math.cos(turn) * 0.046],
    ]);
    oval(ctx, '#2b2a28', [x, 0.075], 0.008, 0.008);
  }
}

function streets(ctx: Ctx) {
  const [wide, tall] = [0.13, 0.17];
  ctx.fillStyle = shaded(ctx, '#a32a24', [-wide / 2, tall], [wide / 2, 0], 1.12, 0.8);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.fillStyle = PAPER;
  ctx.fillRect(-0.052, 0.09, 0.104, 0.06);
  letter(ctx, 'LONDON', [0, 0.132], 0.022, INK, { ...heavy, wide: 0.094 });
  letter(ctx, 'and how to leave it', [0, 0.105], 0.0125, INK, { ...plain, wide: 0.094 });
  speckle(ctx, 5, wide, tall, 40, ['#7d1c18', '#c4524a']);
}

const pictures = {
  licence: pane(0.17, 0.2, 1100, licence),
  fares: pane(0.2, 0.24, 1000, fares),
  hush: pane(0.3, 0.042, 1100, strip('The driver has seen nothing', 0.3, 0.042, NAVY, PAPER)),
  latch: pane(0.2, 0.036, 1100, strip('Leave while standing still', 0.2, 0.036, '#7a1d1d', PAPER)),
  hold: pane(0.24, 0.034, 1000, strip('Hold on to seat and hat', 0.24, 0.034, '#c9b98a', INK)),
  newspaper: pane(0.3, 0.2, 900, newspaper),
  mirror: pane(0.24, 0.07, 1300, mirror),
  lost: pane(0.36, 0.28, 800, lost),
  dials: pane(0.34, 0.15, 900, dials),
  streets: pane(0.13, 0.17, 800, streets),
  clock: pane(0.09, 0.09, 1200, (ctx) => {
    ctx.fillStyle = '#4b2c17';
    ctx.fillRect(-0.045, 0, 0.09, 0.09);
    dialFace(ctx, [0, 0.045], 0.035, 8.2, BRASS);
  }),
} satisfies Record<string, Picture>;

export type TaxiPrint = keyof typeof pictures;
export const taxiPrints = printBook<TaxiPrint>('taxi-inside', pictures);
