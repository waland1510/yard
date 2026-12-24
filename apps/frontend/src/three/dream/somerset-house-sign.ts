import type { Ctx } from '../street-atlas';

/** White script on pink enamel with a gilded edge. */
export function plaque(ctx: Ctx, glow: Ctx | null, w: number, h: number) {
  const sweet = ctx.createLinearGradient(0, 0, 0, h);
  sweet.addColorStop(0, '#ff6fb0');
  sweet.addColorStop(1, '#e5388a');
  ctx.fillStyle = sweet;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffe2a3';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
  for (const layer of glow ? [ctx, glow] : [ctx]) {
    layer.globalAlpha = layer === glow ? 0.4 : 1;
    layer.fillStyle = '#fffaf2';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `italic 700 ${h * 0.74}px "Snell Roundhand", "Brush Script MT", cursive`;
    layer.fillText('Somerset House', w / 2, h * 0.52, w * 0.88);
  }
}
