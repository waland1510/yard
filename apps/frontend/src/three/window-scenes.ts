import { arm, face, type Look, NECK, type Spot, torso } from './painted-people';
import type { Ctx, Painter } from './street-atlas';

/** Drawn in metres with y up. */
export type Picture = (ctx: Ctx) => void;

export const inMetres =
  (wide: number, high: number, picture: Picture, glow = 0.68): Painter =>
  (ctx, light, w, h) => {
    for (const layer of [ctx, light]) {
      layer.save();
      layer.translate(0, h);
      layer.scale(w / wide, -h / high);
      picture(layer);
      layer.restore();
    }
    light.fillStyle = `rgba(0, 0, 0, ${1 - glow})`;
    light.fillRect(0, 0, w, h);
  };

export function wash(ctx: Ctx, [x, y, w, h]: readonly number[], low: string, high: string) {
  const colour = ctx.createLinearGradient(0, y, 0, y + h);
  colour.addColorStop(0, low);
  colour.addColorStop(1, high);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

export function sitter(ctx: Ctx, look: Look, [x, y]: Spot, turn: number, table: number) {
  torso(ctx, [x, y], look, { turn });
  face(ctx, [x + turn * 0.008, y + NECK], look, turn);
  for (const side of [-1, 1])
    arm(ctx, look, [
      [x + side * 0.19, y - 0.1],
      [x + side * 0.27, table + 0.16],
      [x + side * 0.1, table + 0.06],
    ]);
}
