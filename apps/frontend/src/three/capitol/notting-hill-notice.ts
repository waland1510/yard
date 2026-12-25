import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';
import { SOOT } from './pieces';

export const linedNotice =
  (headline: string, lines: readonly string[], { field = '#7d1a1a', ink = '#f4dc9a' } = {}): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = h * 0.03;
    ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    const row = (h * 0.54) / Math.max(1, lines.length);
    for (const layer of [ctx, glow]) {
      layer.globalAlpha = layer === glow ? 0.45 : 1;
      layer.fillStyle = ink;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.21}px Georgia, serif`;
      layer.fillText(headline, w / 2, h * 0.24, w * 0.86);
      layer.font = `700 ${Math.min(h * 0.15, row * 0.72)}px Georgia, serif`;
      lines.forEach((line, i) => {
        layer.fillText(line, w / 2, h * 0.4 + row * (i + 0.5), w * 0.86);
      });
      layer.globalAlpha = 1;
    }
  };

/** A board on a post, standing on the middle of its foot and read from +z. */
export function noticeStand(
  kit: StreetKit,
  picture: UvRect,
  [x, y, z]: Point,
  [w, h]: readonly [number, number],
  yaw = 0,
  lift = 0.75
) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', SOOT, [0, 0, 0], [0.12, lift + h * 0.5, 0.1]);
    kit.box('solid', SOOT, [0, lift - 0.05, 0.06], [w + 0.1, h + 0.1, 0.06]);
    kit.pane(picture, 0, lift, 0.125, w, h);
  });
}
