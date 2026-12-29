import { area, line, oval, shaded, tone } from './painted-people';
import { type Picture, printBook } from './print-book';
import {
  enamel,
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
import type { Ctx } from './street-atlas';

const ADVERT = { wide: 0.92, tall: 0.23 };
const heavy = { face: SERIF, weight: 800 } as const;
const plain = { face: SANS, weight: 600 } as const;

function advert(ground: string, draw: (ctx: Ctx) => void): Picture {
  const { wide, tall } = ADVERT;
  return pane(wide, tall, 440, (ctx) => {
    ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.06, 0.9);
    ctx.fillRect(-wide / 2, 0, wide, tall);
    draw(ctx);
    ctx.strokeStyle = 'rgba(245, 238, 220, 0.5)';
    ctx.lineWidth = 0.005;
    ctx.strokeRect(-wide / 2 + 0.008, 0.008, wide - 0.016, tall - 0.016);
  });
}

function brolly(ctx: Ctx) {
  const [x, y] = [-0.33, 0.125];
  for (let i = 0; i < 6; i++) {
    const [a, b] = [Math.PI - (i * Math.PI) / 6, Math.PI - ((i + 1) * Math.PI) / 6];
    area(ctx, i % 2 ? '#20242c' : '#343b48', [
      [x, y + 0.085],
      [x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.07],
      [x + Math.cos(b) * 0.1, y + Math.sin(b) * 0.07],
    ]);
  }
  line(ctx, '#d9a45a', 0.006, [
    [x, y + 0.03],
    [x, y - 0.075],
    [x + 0.012, y - 0.09],
    [x + 0.026, y - 0.078],
  ]);
}

function cup(ctx: Ctx) {
  area(ctx, '#f3ead6', [
    [-0.4, 0.13],
    [-0.375, 0.045],
    [-0.285, 0.045],
    [-0.26, 0.13],
  ]);
  oval(ctx, '#4a2513', [-0.33, 0.13], 0.066, 0.013);
  for (const x of [-0.355, -0.31])
    line(ctx, tone('#f3ead6', 1, 0.55), 0.007, [
      [x, 0.15],
      [x + 0.013, 0.17],
      [x, 0.2],
    ]);
}

function boots(ctx: Ctx) {
  for (const [x, dark] of [
    [-0.37, 1],
    [-0.29, 0.8],
  ])
    area(ctx, tone('#3c2415', dark), [
      [x, 0.19],
      [x + 0.045, 0.19],
      [x + 0.045, 0.085],
      [x + 0.095, 0.066],
      [x + 0.1, 0.04],
      [x, 0.04],
    ]);
}

function topHat(ctx: Ctx, x: number, y: number, size: number, ink: string) {
  oval(ctx, ink, [x, y], size * 0.95, size * 0.16);
  area(ctx, ink, [
    [x - size * 0.56, y],
    [x - size * 0.62, y + size * 1.15],
    [x + size * 0.62, y + size * 1.15],
    [x + size * 0.56, y],
  ]);
  area(ctx, RED, [
    [x - size * 0.565, y + size * 0.08],
    [x - size * 0.58, y + size * 0.3],
    [x + size * 0.58, y + size * 0.3],
    [x + size * 0.565, y + size * 0.08],
  ]);
}

const STOPS = ['Here', 'There', 'Elsewhere', 'The Usual Place', 'Anywhere', 'Nowhere Much', 'Back Again'] as const;

function lineDiagram(ctx: Ctx) {
  const [wide, tall] = [1.24, 0.22];
  ctx.fillStyle = shaded(ctx, '#f3edda', [-wide / 2, tall], [wide / 2, 0], 1.04, 0.92);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.fillStyle = RED;
  ctx.fillRect(-0.53, 0.1, 1.06, 0.015);
  for (const [i, name] of STOPS.entries()) {
    const x = -0.51 + (i * 1.02) / (STOPS.length - 1);
    const above = i % 2 === 0;
    ctx.fillStyle = RED;
    ctx.fillRect(x - 0.0045, above ? 0.11 : 0.084, 0.009, 0.022);
    if (i === 3) {
      oval(ctx, INK, [x, 0.1075], 0.0165, 0.0165);
      oval(ctx, '#fffaf0', [x, 0.1075], 0.0105, 0.0105);
    }
    letter(ctx, name, [x, above ? 0.152 : 0.062], 0.0285, NAVY, { ...plain, wide: 0.27 });
  }
  letter(ctx, 'Change here for a clean getaway', [-0.02, 0.022], 0.0165, INK, { face: SERIF, weight: 500, wide: 0.6 });
  speckle(ctx, 9, wide, tall, 40, ['rgba(90, 70, 40, 0.16)', 'rgba(255, 255, 255, 0.3)']);
}

function noSmoking(ctx: Ctx) {
  const at = [0, 0.085] as const;
  oval(ctx, '#fbf5e6', at, 0.08, 0.08);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 0.016;
  ctx.beginPath();
  ctx.arc(0, at[1], 0.071, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(-0.042, at[1] - 0.008, 0.066, 0.016);
  ctx.fillStyle = '#d9822b';
  ctx.fillRect(0.026, at[1] - 0.008, 0.014, 0.016);
  line(ctx, RED, 0.013, [
    [-0.05, at[1] + 0.05],
    [0.05, at[1] - 0.05],
  ]);
}

function newspaper(ctx: Ctx) {
  const [wide, tall] = [0.6, 0.42];
  ctx.fillStyle = shaded(ctx, '#e6dec8', [-wide / 2, tall], [wide / 2, 0], 1.05, 0.86);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  letter(ctx, 'THE DAILY CLUE', [0.15, 0.386], 0.034, INK, { ...heavy, wide: 0.27 });
  letter(ctx, 'NOTHING SEEN', [0.15, 0.343], 0.033, INK, { ...heavy, wide: 0.27 });
  letter(ctx, 'by our eyewitness', [0.15, 0.316], 0.014, INK, { face: SERIF, weight: 500, wide: 0.2 });
  ctx.fillStyle = 'rgba(38, 33, 28, 0.55)';
  for (const [x0, top] of [
    [-0.285, 0.395],
    [-0.19, 0.395],
    [-0.095, 0.24],
    [0.018, 0.16],
    [0.112, 0.16],
    [0.206, 0.3],
  ])
    for (let y = top; y > 0.02; y -= 0.0125) ctx.fillRect(x0, y, 0.078 - ((y * 1000) % 7) * 0.003, 0.0045);
  ctx.fillStyle = '#6d675b';
  ctx.fillRect(0.018, 0.176, 0.172, 0.13);
  topHat(ctx, 0.104, 0.24, 0.034, '#26221d');
  oval(ctx, '#26221d', [0.104, 0.216], 0.03, 0.022);
  for (const x of [-0.052, 0.052]) {
    oval(ctx, '#1a1512', [x, 0.272], 0.0225, 0.0185);
    oval(ctx, '#efe6d6', [x, 0.27], 0.0165, 0.0115);
    oval(ctx, '#3a2a1c', [x + 0.004, 0.27], 0.0085, 0.0095);
    oval(ctx, '#0d0a08', [x + 0.004, 0.27], 0.004, 0.0045);
  }
  ctx.fillStyle = 'rgba(60, 48, 32, 0.4)';
  ctx.fillRect(-0.002, 0, 0.004, tall);
}

const pictures = {
  brolly: advert('#8a9aa6', (ctx) => {
    brolly(ctx);
    letter(ctx, 'BROLLY & BROLLY', [0.1, 0.148], 0.068, '#1b222c', { ...heavy, wide: 0.6 });
    letter(ctx, 'Keeps the rain off. And the witnesses.', [0.1, 0.07], 0.036, '#1b222c', { ...plain, wide: 0.6 });
  }),
  cocoa: advert('#5b2a18', (ctx) => {
    cup(ctx);
    letter(ctx, 'NIGHT SHIFT COCOA', [0.1, 0.148], 0.064, '#f4cf8a', { ...heavy, wide: 0.6 });
    letter(ctx, 'The constable’s other whistle', [0.1, 0.07], 0.038, PAPER, { ...plain, wide: 0.58 });
  }),
  boots: advert('#d7c39a', (ctx) => {
    boots(ctx);
    letter(ctx, 'HUSH SOLES', [0.1, 0.148], 0.082, '#3c2415', { ...heavy, wide: 0.58 });
    letter(ctx, 'You never heard us coming, did you?', [0.1, 0.068], 0.036, INK, { ...plain, wide: 0.6 });
  }),
  hat: advert('#e4b43c', (ctx) => {
    topHat(ctx, -0.32, 0.075, 0.08, '#1d1a19');
    letter(ctx, 'THE TALL HAT CO.', [0.1, 0.148], 0.07, '#231c16', { ...heavy, wide: 0.6 });
    letter(ctx, 'Stand out in a crowd. If you must.', [0.1, 0.07], 0.038, '#231c16', { ...plain, wide: 0.6 });
  }),
  season: advert('#234a7a', (ctx) => {
    ctx.save();
    ctx.translate(-0.32, 0.115);
    ctx.rotate(0.14);
    enamel(ctx, 0.19, 0.12, '#efe4c4', '#a3231f');
    ctx.restore();
    letter(ctx, 'SEASON', [-0.318, 0.19], 0.028, RED, { ...plain, wide: 0.12 });
    letter(ctx, 'SEASON TICKETS', [0.1, 0.148], 0.074, '#f5e9c4', { ...heavy, wide: 0.6 });
    letter(ctx, 'For the man who is always somewhere else', [0.1, 0.07], 0.034, '#f5e9c4', { ...plain, wide: 0.6 });
  }),
  glass: advert('#2f5b46', (ctx) => {
    ctx.strokeStyle = '#d9b25c';
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.arc(-0.33, 0.135, 0.058, 0, Math.PI * 2);
    ctx.stroke();
    oval(ctx, 'rgba(214, 236, 240, 0.8)', [-0.33, 0.135], 0.051, 0.051);
    line(ctx, '#7a4a26', 0.018, [
      [-0.289, 0.094],
      [-0.235, 0.04],
    ]);
    letter(ctx, 'A CLOSER LOOK', [0.1, 0.148], 0.076, '#f1dfa6', { ...heavy, wide: 0.6 });
    letter(ctx, 'Magnifying glasses for every size of clue', [0.1, 0.07], 0.034, PAPER, { ...plain, wide: 0.6 });
  }),
  line: pane(1.24, 0.22, 720, lineDiagram),
  mind: pane(0.5, 0.06, 900, strip('Mind the doors. They don’t mind you.', 0.5, 0.06, '#a3231f', PAPER)),
  smoke: pane(0.17, 0.17, 640, noSmoking),
  alarm: pane(0.3, 0.2, 700, (ctx) => {
    enamel(ctx, 0.3, 0.2, PAPER, RED);
    letter(ctx, 'TO STOP THE TRAIN', [0, 0.163], 0.027, RED, { face: SANS, weight: 800, wide: 0.26 });
    paragraph(ctx, ['pull down the handle.', 'Penalty for no reason:', 'thinking of one.'], 0.121, 0.0225, 0.032, 0.25);
    screws(ctx, 0.3, 0.2);
  }),
  number: pane(0.2, 0.06, 900, strip('1214', 0.2, 0.06, '#c9b98a', INK)),
  paper: pane(0.6, 0.42, 620, newspaper),
  livery: pane(1.7, 0.19, 420, (ctx) => {
    ctx.fillStyle = '#a8221c';
    ctx.fillRect(-0.85, 0, 1.7, 0.19);
    const gold = { face: SANS, weight: 700, wide: 1 };
    const inner = [...'NDERGROUN'];
    for (const [i, one] of inner.entries())
      letter(ctx, one, [(i - (inner.length - 1) / 2) * 0.122, 0.095], 0.115, '#e3bd62', gold);
    for (const [initial, x] of [
      ['U', -0.64],
      ['D', 0.64],
    ] as const)
      letter(ctx, initial, [x, 0.095], 0.185, '#e3bd62', gold);
    ctx.fillStyle = '#e3bd62';
    for (const y of [0.016, 0.166]) ctx.fillRect(-0.545, y, 1.09, 0.009);
  }),
  gap: pane(1.3, 0.2, 420, (ctx) => {
    ctx.fillStyle = '#8d887c';
    ctx.fillRect(-0.65, 0, 1.3, 0.2);
    letter(ctx, 'MIND THE GAP', [0, 0.1], 0.15, '#eee7d3', { face: SANS, weight: 700, wide: 1.16 });
    speckle(ctx, 21, 1.3, 0.2, 260, ['rgba(110, 106, 96, 0.9)', 'rgba(141, 136, 124, 1)', 'rgba(60, 56, 50, 0.4)']);
  }),
  next: pane(1.1, 0.3, 620, (ctx) => {
    ctx.fillStyle = '#17150f';
    ctx.fillRect(-0.55, 0, 1.1, 0.3);
    for (const [y, count, where, when] of [
      [0.214, '1', 'SOMEWHERE ELSE', 'now'],
      [0.088, '2', 'TOO LATE', '3 min'],
    ] as const) {
      letter(ctx, count, [-0.49, y], 0.082, '#ffb84a', { ...plain, wide: 0.06 });
      letter(ctx, where, [-0.09, y], 0.082, '#ffb84a', { ...plain, wide: 0.66 });
      letter(ctx, when, [0.41, y], 0.082, '#ffb84a', { ...plain, wide: 0.22 });
    }
  }),
} satisfies Record<string, Picture>;

export type TubePrint = keyof typeof pictures;
export const TUBE_ADVERTS = [
  'brolly',
  'cocoa',
  'boots',
  'hat',
  'season',
  'glass',
] as const satisfies readonly TubePrint[];
export const tubePrintBook = printBook<TubePrint>('tube-inside', pictures);
