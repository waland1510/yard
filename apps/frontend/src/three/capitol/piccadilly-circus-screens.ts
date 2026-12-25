import type { Ctx, Painter } from '../street-atlas';
import { emblem } from './emblem';

export interface ScreenLine {
  text: string;
  /** Letter height, middle and width, all as parts of the screen's own height and width. */
  size: number;
  y: number;
  x?: number;
  width?: number;
  ink?: string;
}

interface Broadcast {
  field?: string;
  /** The mark's middle and radius. The radius is a part of the screen's height. */
  seal?: readonly [x: number, y: number, radius: number];
  /** Heights at which a thin rule crosses the screen. */
  rules?: readonly number[];
  lines: readonly ScreenLine[];
}

export const AMBER = '#ffb84a';
export const PALE = '#e9edf2';

function lettered(layer: Ctx, w: number, h: number, { text, size, y, x = 0.5, width = 0.9, ink = PALE }: ScreenLine) {
  layer.fillStyle = ink;
  layer.font = `700 ${h * size}px "Helvetica Neue", Arial, sans-serif`;
  layer.textAlign = 'center';
  layer.textBaseline = 'middle';
  layer.fillText(text, w * x, h * y, w * width);
}

/** A screen of the Capitol's with any words on it. It glows as brightly as it is painted. */
export const screenPicture =
  ({ field = '#0c0e13', seal, rules = [], lines }: Broadcast): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    glow.fillStyle = field;
    glow.globalAlpha = 0.5;
    glow.fillRect(0, 0, w, h);
    glow.globalAlpha = 1;
    for (const layer of [ctx, glow]) {
      layer.fillStyle = '#a3231f';
      for (const y of rules) layer.fillRect(w * 0.06, h * y, w * 0.88, Math.max(2, h * 0.008));
      if (seal) emblem(layer, w * seal[0], h * seal[1], h * seal[2]);
      for (const line of lines) lettered(layer, w, h, line);
    }
  };

export const scoreLines = (rows: readonly (readonly [who: string, score: number])[]): ScreenLine[] =>
  rows.flatMap(([who, score], i) => {
    const y = 0.3 + i * 0.132;
    return [
      { text: who, size: 0.08, y, x: 0.38, width: 0.56 },
      { text: String(score), size: 0.1, y, x: 0.82, width: 0.2, ink: score > 9 ? AMBER : PALE },
    ];
  });
