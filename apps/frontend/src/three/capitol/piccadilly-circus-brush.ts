import type { Ctx } from '../street-atlas';

export const SANS = '"Gill Sans", "Trebuchet MS", sans-serif';
export const SERIF = 'Didot, "Bodoni 72", Georgia, serif';

export function words(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  wide: number,
  face = `800 {} ${SANS}`
) {
  ctx.font = face.replace('{}', `${size}px`);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.fillText(text, x, y, wide);
}

/** Follows the M, L, Q, C and Z of an SVG path. jsdom has no Path2D. */
function trace(ctx: Ctx, path: string) {
  ctx.beginPath();
  for (const [, step, list] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = list
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (step === 'M') ctx.moveTo(a, b);
    else if (step === 'L') ctx.lineTo(a, b);
    else if (step === 'Q') ctx.quadraticCurveTo(a, b, c, d);
    else if (step === 'C') ctx.bezierCurveTo(a, b, c, d, e, f);
    else ctx.closePath();
  }
}

export function shape(ctx: Ctx, fill: string | CanvasGradient, path: string, edge?: string, thick = 6) {
  trace(ctx, path);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!edge) return;
  ctx.strokeStyle = edge;
  ctx.lineWidth = thick;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function stroke(ctx: Ctx, ink: string, thick: number, path: string) {
  trace(ctx, path);
  ctx.strokeStyle = ink;
  ctx.lineWidth = thick;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function oval(ctx: Ctx, fill: string, x: number, y: number, rx: number, ry: number, turn = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

/** Runs from top to bottom. */
export function fade(ctx: Ctx, from: number, to: number, ...colours: readonly string[]) {
  const gradient = ctx.createLinearGradient(0, from, 0, to);
  colours.forEach((colour, i) => {
    gradient.addColorStop(i / Math.max(1, colours.length - 1), colour);
  });
  return gradient;
}

export function mirrored(ctx: Ctx, middle: number, draw: (side: 1 | -1) => void) {
  for (const side of [1, -1] as const) {
    ctx.save();
    ctx.translate(middle, 0);
    ctx.scale(side, 1);
    draw(side);
    ctx.restore();
  }
}
