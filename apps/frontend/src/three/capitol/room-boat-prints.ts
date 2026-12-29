import { area, line, oval, type Spot, shaded, tone } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, letter, pane, screws } from '../print-kit';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';

const DECO = '"Gill Sans", "Gill Sans MT", Futura, "Helvetica Neue", sans-serif';
const HAND = '"Marker Felt", "Chalkboard SE", "Comic Sans MS", "Bradley Hand", cursive';
const heavy = { face: DECO, weight: 800 } as const;
const plain = { face: DECO, weight: 600 } as const;
const chalk = { face: HAND, weight: 500 } as const;
const [GILT, PAPER, INK, SEA] = ['#e7c15a', '#efe0bd', '#33281c', '#7fb0ad'];

function border(ctx: Ctx, wide: number, tall: number, inset: number, ink: string, width: number) {
  const [x, y0, y1] = [wide / 2 - inset, inset, tall - inset];
  line(ctx, ink, width, [
    [-x, y0],
    [x, y0],
    [x, y1],
    [-x, y1],
    [-x, y0],
  ]);
}

function paper(ctx: Ctx, wide: number, tall: number, seed: number) {
  ctx.fillStyle = shaded(ctx, PAPER, [-wide / 2, tall], [wide / 2, 0], 1.05, 0.86);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  const rng = makeRng(seed);
  for (let i = 0; i < 9; i++) {
    const [x, y, r] = [(rng() - 0.5) * wide, rng() * tall, 0.02 + rng() * 0.05];
    oval(ctx, 'rgba(140, 96, 48, 0.1)', [x, y], r, r * 0.8);
  }
}

function bird(ctx: Ctx, [x, y]: Spot, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  oval(ctx, '#f7f3ea', [0, 0.2], 0.17, 0.22);
  oval(ctx, '#9aa3a8', [-0.11, 0.17], 0.075, 0.18);
  oval(ctx, '#f7f3ea', [0.03, 0.47], 0.105, 0.1);
  area(ctx, '#e39a2a', [
    [0.12, 0.49],
    [0.27, 0.45],
    [0.12, 0.42],
  ]);
  oval(ctx, '#15110f', [0.07, 0.49], 0.018, 0.018);
  line(ctx, '#15110f', 0.012, [
    [0.03, 0.535],
    [0.1, 0.52],
  ]);
  ctx.fillStyle = '#1d3557';
  ctx.fillRect(-0.09, 0.53, 0.23, 0.045);
  oval(ctx, '#f2ead6', [0.02, 0.6], 0.12, 0.05);
  oval(ctx, GILT, [0.03, 0.58], 0.02, 0.02);
  ctx.restore();
}

const label = (loud: string, quiet: string, ground: string, ink: string) =>
  pane(0.44, 0.17, 560, (ctx) => {
    ctx.fillStyle = shaded(ctx, ground, [-0.22, 0.17], [0.22, 0], 1.08, 0.86);
    ctx.fillRect(-0.22, 0, 0.44, 0.17);
    letter(ctx, loud, [0, 0.108], 0.062, ink, { ...heavy, wide: 0.4 });
    letter(ctx, quiet, [0, 0.042], 0.034, ink, { ...plain, wide: 0.4 });
  });

const ORDERS = [
  ['FULL', '#3f7f5a'],
  ['HALF', '#8fae4c'],
  ['NAP', '#e0b13c'],
  ['FISH', '#c7532f'],
] as const;

const pictures = {
  named: pane(0.96, 0.24, 520, (ctx) => {
    letter(ctx, 'MARIGOLD', [0, 0.152], 0.132, '#fff3d6', { ...heavy, wide: 0.9 });
    letter(ctx, 'DISTRICT FOUR', [0, 0.046], 0.056, '#fff3d6', { ...plain, wide: 0.7 });
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#7d4b13';
    ctx.fillRect(-0.48, 0, 0.96, 0.24);
    ctx.globalCompositeOperation = 'source-over';
    border(ctx, 0.96, 0.24, 0.012, GILT, 0.007);
  }),
  catch: pane(0.6, 0.72, 520, (ctx) => {
    ctx.fillStyle = '#7a4d2c';
    ctx.fillRect(-0.3, 0, 0.6, 0.72);
    ctx.fillStyle = shaded(ctx, '#28332f', [-0.26, 0.68], [0.26, 0.04], 1.25, 0.9);
    ctx.fillRect(-0.265, 0.035, 0.53, 0.65);
    const rows: readonly (readonly [string, number, string])[] = [
      ['Catch of the day', 0.062, '#ffd98a'],
      ['Mon: fish', 0.05, '#f4eee0'],
      ['Tue: fish again', 0.05, '#f4eee0'],
      ['Wed: a boot', 0.05, '#f4eee0'],
      ['Thu: ask the gull', 0.05, '#f4eee0'],
      ['Fri: a cold', 0.05, '#f7b6a4'],
    ];
    for (const [i, [text, size, ink]] of rows.entries())
      letter(ctx, text, [0, 0.61 - i * 0.095 - (i ? 0.012 : 0)], size, ink, { ...chalk, wide: 0.47 });
    line(ctx, 'rgba(244, 238, 224, 0.8)', 0.005, [
      [-0.2, 0.562],
      [0.2, 0.568],
    ]);
  }),
  employee: pane(0.3, 0.4, 700, (ctx) => {
    ctx.fillStyle = '#7a4d2c';
    ctx.fillRect(-0.15, 0, 0.3, 0.4);
    ctx.fillStyle = shaded(ctx, SEA, [-0.13, 0.38], [0.13, 0.1], 1.25, 0.85);
    ctx.fillRect(-0.13, 0.02, 0.26, 0.36);
    bird(ctx, [-0.01, 0.105], 0.38);
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.13, 0.02, 0.26, 0.085);
    letter(ctx, 'EMPLOYEE', [0, 0.08], 0.032, INK, { ...heavy, wide: 0.23 });
    letter(ctx, 'of the month, all months', [0, 0.042], 0.019, INK, { ...plain, wide: 0.24 });
  }),
  chart: pane(0.66, 0.44, 620, (ctx) => {
    paper(ctx, 0.66, 0.44, 11);
    ctx.fillStyle = 'rgba(90, 156, 156, 0.3)';
    ctx.fillRect(-0.31, 0.02, 0.62, 0.4);
    const shore: Spot[] = [
      [-0.31, 0.42],
      [-0.31, 0.27],
      [-0.22, 0.24],
      [-0.17, 0.3],
      [-0.08, 0.31],
      [-0.05, 0.37],
      [0.05, 0.42],
    ];
    area(ctx, '#d8b77c', shore);
    line(ctx, INK, 0.003, shore.slice(1));
    for (const [x, y, r] of [
      [0.17, 0.27, 0.05],
      [0.23, 0.1, 0.035],
    ]) {
      oval(ctx, '#d8b77c', [x, y], r * 1.3, r);
      for (const wide of [1.35, 1.8]) {
        const ring = Array.from({ length: 25 }, (_, i): Spot => {
          const turn = (i / 24) * Math.PI * 2;
          return [x + Math.cos(turn) * r * 1.3 * wide, y + Math.sin(turn) * r * wide];
        });
        line(ctx, 'rgba(51, 40, 28, 0.35)', 0.0015, ring);
      }
    }
    const way: Spot[] = [
      [-0.2, 0.22],
      [-0.12, 0.14],
      [-0.01, 0.19],
      [0.05, 0.08],
      [0.12, 0.14],
      [0.02, 0.24],
    ];
    ctx.setLineDash([0.012, 0.009]);
    line(ctx, '#b3322a', 0.004, way);
    ctx.setLineDash([]);
    letter(ctx, 'HERE BE FISH', [-0.13, 0.075], 0.03, INK, { ...chalk, wide: 0.26 });
    letter(ctx, 'here be none', [0.18, 0.187], 0.02, INK, { ...chalk, wide: 0.2 });
    letter(ctx, 'lost', [0.055, 0.265], 0.022, '#b3322a', { ...chalk, wide: 0.1 });
    letter(ctx, 'Capitol (smile)', [-0.2, 0.36], 0.02, INK, { ...chalk, wide: 0.2 });
    border(ctx, 0.66, 0.44, 0.012, INK, 0.003);
  }),
  orders: pane(0.3, 0.3, 700, (ctx) => {
    oval(ctx, '#7c5220', [0, 0.15], 0.15, 0.15);
    for (const [i, [word, colour]] of ORDERS.entries()) {
      const [from, to] = [Math.PI * (1.08 - i * 0.29), Math.PI * (1.08 - (i + 1) * 0.29)];
      const rim = Array.from({ length: 9 }, (_, k): Spot => {
        const turn = from + ((to - from) * k) / 8;
        return [Math.cos(turn) * 0.135, 0.15 + Math.sin(turn) * 0.135];
      });
      area(ctx, colour, [[0, 0.15], ...rim]);
      const middle = (from + to) / 2;
      ctx.save();
      ctx.translate(Math.cos(middle) * 0.093, 0.15 + Math.sin(middle) * 0.093);
      ctx.rotate(middle - Math.PI / 2);
      letter(ctx, word, [0, 0], 0.034, '#fff6e0', { ...heavy, wide: 0.1 });
      ctx.restore();
    }
    oval(ctx, '#e8d6a8', [0, 0.15], 0.045, 0.045);
    letter(ctx, 'ORDERS', [0, 0.062], 0.024, '#fff6e0', { ...plain, wide: 0.12 });
  }),
  wireless: pane(0.3, 0.17, 700, (ctx) => {
    ctx.fillStyle = shaded(ctx, '#6d3d22', [-0.15, 0.17], [0.15, 0], 1.15, 0.8);
    ctx.fillRect(-0.15, 0, 0.3, 0.17);
    oval(ctx, '#2a1a10', [-0.075, 0.085], 0.056, 0.056);
    for (let i = -3; i <= 3; i++) {
      const half = Math.sqrt(0.05 ** 2 - (i * 0.014) ** 2);
      line(ctx, '#a97b46', 0.003, [
        [-0.075 - half, 0.085 + i * 0.014],
        [-0.075 + half, 0.085 + i * 0.014],
      ]);
    }
    ctx.fillStyle = '#ffdf9a';
    ctx.fillRect(0.005, 0.095, 0.125, 0.05);
    letter(ctx, 'CAPITOL · CAPITOL · OTHER', [0.067, 0.12], 0.014, INK, { ...plain, wide: 0.115 });
    for (const x of [0.03, 0.105]) oval(ctx, GILT, [x, 0.05], 0.022, 0.022);
  }),
  first: pane(0.62, 0.15, 620, (ctx) => {
    enamel(ctx, 0.62, 0.15, '#7a2350', GILT);
    letter(ctx, 'FIRST CLASS', [0, 0.094], 0.056, '#ffe9bd', { ...heavy, wide: 0.52 });
    letter(ctx, 'Mostly dry', [0, 0.04], 0.034, '#ffe9bd', { ...plain, wide: 0.4 });
    screws(ctx, 0.62, 0.15, 0.01);
  }),
  mind: pane(0.52, 0.17, 620, (ctx) => {
    enamel(ctx, 0.52, 0.17, '#1d3b57', '#f2ead6');
    letter(ctx, 'MIND THE GULL', [0, 0.11], 0.054, '#fff6e0', { ...heavy, wide: 0.44 });
    letter(ctx, 'It is on duty', [0, 0.05], 0.036, '#fff6e0', { ...plain, wide: 0.4 });
    screws(ctx, 0.52, 0.17, 0.01);
  }),
  best: label('BEST FISH', 'for the Capitol', '#caa06a', '#7a1f1a'),
  rest: label('OTHER FISH', 'for the crew', '#b98a56', '#3b2a1a'),
  bell: pane(0.3, 0.13, 620, (ctx) => {
    ctx.fillStyle = tone('#caa06a', 0.95);
    ctx.fillRect(-0.15, 0, 0.3, 0.13);
    letter(ctx, 'Ring if sinking', [0, 0.084], 0.036, INK, { ...chalk, wide: 0.26 });
    letter(ctx, 'or for tea', [0, 0.037], 0.032, INK, { ...chalk, wide: 0.24 });
  }),
} satisfies Record<string, Picture>;

export type BoatPrint = keyof typeof pictures;
export const boatPrints = printBook('panem-boat', pictures);
