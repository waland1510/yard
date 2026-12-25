import type { Ctx, Painter } from '../street-atlas';

const SANS = '"Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';
const AMBER = '#ffb81c';

function fitted(ctx: Ctx, text: string, x: number, y: number, width: number, size: number, weight = 700) {
  ctx.font = `${weight} ${size}px ${SANS}`;
  ctx.fillText(text, x, y, width);
}

/** An amber dot-matrix board. Each row is one line of text, or a pair with the second at the right edge. */
export const ledBoard =
  (rows: readonly (string | readonly [string, string])[], ink = AMBER): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#0b0d10';
    ctx.fillRect(0, 0, w, h);
    const each = h / rows.length;
    for (const layer of [ctx, glow]) {
      layer.fillStyle = ink;
      layer.textBaseline = 'middle';
      rows.forEach((row, i) => {
        const y = each * (i + 0.54);
        const size = each * 0.68;
        layer.font = `700 ${size}px "Courier New", monospace`;
        if (typeof row === 'string') {
          layer.textAlign = 'center';
          layer.fillText(row, w / 2, y, w * 0.94);
          return;
        }
        const [left, right] = row;
        layer.textAlign = 'left';
        layer.fillText(left, w * 0.03, y, w * 0.56);
        layer.textAlign = 'right';
        layer.fillText(right, w * 0.97, y, w * 0.36);
      });
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.4);
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1.4, h);
  };

interface Notice {
  /** A heavier first line on a band of its own. */
  title?: string;
  lines: readonly string[];
  field?: string;
  ink?: string;
  band?: string;
}

/** A sheet somebody printed at the office and taped up. */
export const notice =
  ({ title, lines, field = '#fbfaf4', ink = '#1c2530', band = '#e4572e' }: Notice): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    const head = title ? h * 0.26 : h * 0.06;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (title) {
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, head);
      ctx.fillStyle = '#fffaf0';
      fitted(ctx, title, w / 2, head * 0.54, w * 0.9, head * 0.62, 800);
    }
    const each = (h * 0.96 - head) / lines.length;
    ctx.fillStyle = ink;
    lines.forEach((line, i) => {
      fitted(ctx, line, w / 2, head + each * (i + 0.5), w * 0.92, Math.min(each * 0.66, h * 0.24));
    });
  };

/** Orange with black letters, as on every second street in the city. */
export const roadworks = (...lines: readonly string[]): Painter => notice({ lines, field: '#f58220', ink: '#17130f' });

/** White letters on a painted board, for shops and stations. */
export const shopBoard =
  (text: string, field: string, ink = '#fff8e8', glows = 0.7): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = h * 0.035;
    ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
    glow.globalAlpha = glows;
    for (const layer of [ctx, glow]) {
      layer.fillStyle = ink;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `800 ${h * 0.56}px ${SANS}`;
      layer.fillText(text, w / 2, h * 0.53, w * 0.9);
    }
  };

/** The same notice with a lamp on it, for sets that stand in the dark. */
export const lamplit =
  (paint: Painter, by = 0.5): Painter =>
  (ctx, glow, w, h) => {
    paint(ctx, glow, w, h);
    glow.globalAlpha = by;
    paint(glow, glow, w, h);
  };
