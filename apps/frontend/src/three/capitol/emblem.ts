import type { Ctx, Painter } from '../street-atlas';

const GILT = '#e7c15a';

function laurel(ctx: Ctx, x: number, y: number, r: number, ink: string) {
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const turn = (i / 18) * Math.PI * 2;
    ctx.save();
    ctx.translate(x + Math.cos(turn) * r * 0.8, y + Math.sin(turn) * r * 0.8);
    ctx.rotate(turn + 0.9);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.14, r * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function torch(ctx: Ctx, x: number, y: number, r: number, ink: string) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.1, y + r * 0.55);
  ctx.lineTo(x + r * 0.1, y + r * 0.55);
  ctx.lineTo(x + r * 0.2, y);
  ctx.lineTo(x - r * 0.2, y);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.58);
  ctx.bezierCurveTo(x + r * 0.42, y - r * 0.2, x + r * 0.2, y - r * 0.02, x, y - r * 0.04);
  ctx.bezierCurveTo(x - r * 0.3, y - r * 0.04, x - r * 0.3, y - r * 0.3, x, y - r * 0.58);
  ctx.fill();
}

/** The Capitol's own mark: a torch inside a laurel ring. */
export function emblem(ctx: Ctx, x: number, y: number, r: number, ink = GILT) {
  laurel(ctx, x, y, r, ink);
  torch(ctx, x, y, r, ink);
}

export const bannerPicture =
  (field = '#a3231f'): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = GILT;
    ctx.fillRect(0, 0, w, h * 0.03);
    ctx.fillRect(0, h * 0.95, w, h * 0.05);
    ctx.fillRect(w * 0.06, 0, w * 0.03, h);
    ctx.fillRect(w * 0.91, 0, w * 0.03, h);
    emblem(ctx, w / 2, h * 0.36, w * 0.3);
    glow.fillStyle = '#000';
    glow.fillRect(0, 0, w, h);
  };

export const sealPicture: Painter = (ctx, glow, w, h) => {
  const r = Math.min(w, h) / 2;
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#1b1716' : '#000';
    layer.fillRect(0, 0, w, h);
  }
  emblem(ctx, w / 2, h / 2, r * 0.82);
  glow.globalAlpha = 0.7;
  emblem(glow, w / 2, h / 2, r * 0.82);
};
