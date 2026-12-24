import type { Ctx, Painter } from './street-atlas';

interface Board {
  text: string;
  field: string;
  ink: string;
  /** `{}` stands for the size, as in `700 {} Georgia`. */
  font: string;
  edge?: string;
  /** How brightly the letters shine at night, 0 to 1. */
  glow?: number;
  /** Letter height as a part of the board's. */
  size?: number;
}

export const nameBoard =
  ({ text, field, ink, font, edge, glow = 0.8, size = 0.62 }: Board): Painter =>
  (ctx, light, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = h * 0.05;
      ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
    }
    const letter = (layer: Ctx) => {
      layer.fillStyle = ink;
      layer.font = font.replace('{}', `${h * size}px`);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.fillText(text, w / 2, h * 0.53, w * 0.9);
    };
    letter(ctx);
    light.globalAlpha = glow;
    letter(light);
  };
