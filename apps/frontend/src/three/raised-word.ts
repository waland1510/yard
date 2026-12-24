import type { UvRect } from './mesh-batch';
import type { Ctx, Painter } from './street-atlas';
import type { Point, Shade, StreetKit } from './street-kit';

const SHELL = 0.025;

interface Lettering {
  text: string;
  face: string;
  edge: string;
  /** `{}` stands for the size, as in `900 {} Impact`. */
  font: string;
  glow: number;
}

export const cutLetters =
  ({ text, face, edge, font, glow }: Lettering): Painter =>
  (ctx, light, w, h) => {
    const draw = (layer: Ctx) => {
      layer.font = font.replace('{}', `${h * 0.9}px`);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.lineJoin = 'round';
      layer.lineWidth = h * 0.13;
      layer.strokeStyle = edge;
      layer.strokeText(text, w / 2, h * 0.54, w * 0.92);
      layer.fillStyle = face;
      layer.fillText(text, w / 2, h * 0.54, w * 0.92);
    };
    draw(ctx);
    light.globalAlpha = glow;
    draw(light);
  };

export function raisedWord(
  kit: StreetKit,
  word: UvRect,
  [x, y, z]: Point,
  [w, h]: readonly [number, number],
  depth: number,
  side: Shade
) {
  const shells = kit.fine ? Math.round(depth / SHELL) : 0;
  for (let i = 0; i < shells; i++) {
    kit.sheet('cutout', side, [x - w / 2, y, z + i * SHELL], [w, 0, 0], [0, h, 0], side, word);
  }
  kit.pane(word, x, y, z + depth, w, h);
}
