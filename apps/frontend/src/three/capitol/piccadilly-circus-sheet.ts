import { paintTexture } from '../canvas-textures';
import { rebelBadge } from '../panem-regalia';
import type { Ctx } from '../street-atlas';
import { hair, odds, wanted } from './piccadilly-circus-adverts';
import { calm, host, mandatory, standBy } from './piccadilly-circus-broadcasts';
import { words } from './piccadilly-circus-brush';

type Cell = readonly [x: number, y: number, width: number, height: number];

/** In pixels from the top left corner. The order is the one the wall's shader counts in. */
export const CELLS = {
  mandatory: [4, 4, 1016, 640],
  host: [1028, 4, 1016, 640],
  standBy: [4, 652, 1016, 640],
  calm: [1028, 652, 1016, 640],
  hair: [4, 1300, 520, 592],
  odds: [532, 1300, 520, 592],
  wanted: [1060, 1300, 520, 592],
  badge: [1588, 1300, 440, 440],
  interrupt: [1588, 1748, 440, 70],
  applause: [1588, 1824, 440, 70],
  /** The rose from the card, for the outer walls. */
  rose: [60, 956, 295, 294],
  ticker: [4, 1904, 2040, 64],
} as const satisfies Record<string, Cell>;

export type Picture = keyof typeof CELLS;
export const SHEET = [2048, 1976] as const;

const [WIDE, TALL] = [
  [1656, 1180],
  [1038, 1180],
] as const;

const NEWS = [
  ['APPLAUSE IS MANDATORY', 24, 480],
  ['THE PRESIDENT IS MERELY ELSEWHERE', 560, 640],
  ['DISTRICT 13 DOES NOT EXIST, SAYS DISTRICT 13', 1256, 730],
] as const;

const drawings: readonly (readonly [Picture, readonly [number, number], (ctx: Ctx) => void])[] = [
  ['mandatory', WIDE, mandatory],
  ['host', WIDE, host],
  ['standBy', WIDE, standBy],
  ['calm', WIDE, calm],
  ['hair', TALL, hair],
  ['odds', TALL, odds],
  ['wanted', TALL, wanted],
  ['badge', [100, 100], (ctx) => rebelBadge(ctx, 50, 50, 46, '#ffffff')],
  ['interrupt', [1038, 165], (ctx) => words(ctx, 'WE INTERRUPT', 519, 86, 150, '#ffffff', 960)],
  ['applause', [1038, 165], (ctx) => words(ctx, 'YOUR APPLAUSE', 519, 86, 150, '#ffffff', 960)],
  [
    'ticker',
    [2040, 64],
    (ctx) => {
      ctx.font = '700 42px "Gill Sans", "Trebuchet MS", sans-serif';
      ctx.textBaseline = 'middle';
      for (const [line, x, wide] of NEWS) {
        ctx.fillStyle = '#ffd98a';
        ctx.fillText(line, x, 33, wide);
        ctx.fillStyle = '#ff6a3c';
        ctx.fillRect(x - 32, 26, 14, 14);
      }
    },
  ],
];

/** Everything the wall ever shows, painted once. */
export const programmeSheet = (scale: number) =>
  paintTexture(SHEET[0] * scale, SHEET[1] * scale, (ctx) => {
    ctx.scale(scale, scale);
    for (const [name, [w, h], draw] of drawings) {
      const [x, y, width, height] = CELLS[name];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, width, height);
      ctx.clip();
      ctx.translate(x, y);
      ctx.scale(width / w, height / h);
      draw(ctx);
      ctx.restore();
    }
  });
