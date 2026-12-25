import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';
import { emblem } from './emblem';
import { SOOT } from './pieces';

export interface OrderLine {
  text: string;
  /** Letter height and the line's middle, both as parts of the sheet's height. */
  size: number;
  y: number;
  ink?: string;
}

/** A printed order of the Capitol's: its mark on a crimson band, then black capitals on white. */
export const ordersPicture =
  (lines: readonly OrderLine[], { field = '#f1ede4', ink = '#1d1b1c', band = '#8f1d1b' } = {}): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, w, h * 0.2);
    ctx.fillRect(0, h * 0.965, w, h * 0.035);
    emblem(ctx, w / 2, h * 0.1, h * 0.075);
    glow.fillStyle = field;
    glow.globalAlpha = 0.3;
    glow.fillRect(0, 0, w, h);
    glow.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const { text, size, y, ink: own = ink } of lines) {
      ctx.fillStyle = own;
      ctx.font = `700 ${h * size}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(text, w / 2, h * y, w * 0.88);
    }
  };

/** A board on two posts, facing +z, with its lower edge at `foot` above the ground. */
export function postedNotice(
  kit: StreetKit,
  picture: UvRect,
  [x, y, z]: Point,
  [w, h]: readonly [number, number],
  yaw = 0,
  foot = 1
) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-1, 1]) kit.post('solid', SOOT, [side * (w / 2 - 0.08), 0, -0.07], 0.04, foot + h);
    kit.slab('solid', SOOT, [0, foot + h / 2, -0.04], [w + 0.1, h + 0.1, 0.05]);
    kit.pane(picture, 0, foot, 0, w, h);
  });
}
