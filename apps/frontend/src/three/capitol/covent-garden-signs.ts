import { nameBoard } from '../name-board';
import type { Painter } from '../street-atlas';

export const FACE = '"Gill Sans", "Trebuchet MS", sans-serif';
export const SERIF = '"Didot", "Bodoni 72", Georgia, serif';

const shop = (text: string, field = '#17181d', ink = '#f0c667') =>
  nameBoard({ text, field, ink, edge: '#b98a34', font: `600 {} ${FACE}`, glow: 0.55, size: 0.56 });

/** A card with one or more centred lines, each with a size as a share of its height. */
export const lettered =
  (
    field: string,
    edge: string,
    lines: readonly (readonly [text: string, size: number, ink: string, font?: string])[]
  ): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = edge;
    ctx.lineWidth = h * 0.02;
    ctx.strokeRect(h * 0.045, h * 0.045, w - h * 0.09, h * 0.91);
    const full = lines.reduce((sum, [, size]) => sum + size * 1.22, 0);
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.4],
    ] as const) {
      layer.globalAlpha = strength;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      let y = 0.5 - full / 2;
      for (const [text, size, ink, font = SERIF] of lines) {
        layer.fillStyle = ink;
        layer.font = `600 ${h * size}px ${font}`;
        layer.fillText(text, w / 2, h * (y + size * 0.61), w * 0.88);
        y += size * 1.22;
      }
      layer.globalAlpha = 1;
    }
  };

const NOTHING: Painter = (ctx, _glow, w, h) => ctx.clearRect(0, 0, w, h);

export const SIGNS: Readonly<Record<string, Painter>> = {
  name: NOTHING,
  apples: shop('FRONT ROW ONLY'),
  flowers: shop('FIRE EXIT (OPTIONAL)'),
  'Pippin & Rose': shop('Ash & Embers', '#5b1a16'),
  'The Tea Loft': shop('Silk & Smoke', '#123f42'),
  'Marlow Prints': shop('Feather & Sons', '#33205a'),
  'Finch Toys': shop('Gold Eyeliner', '#17181d'),
  'Quill & Co': shop('Pins & Tears', '#123f42'),
  'Honey & Rye': shop('Capes, Lit', '#5b1a16'),
  Larkspur: shop('Capes, Unlit', '#17181d'),
  'Hallam Gloves': shop('Eyebrow Repairs', '#33205a'),
};

export const title = nameBoard({
  text: 'COVENT GARDEN',
  field: '#121319',
  ink: '#ffd98a',
  edge: '#d2a03c',
  font: `600 {} ${SERIF}`,
  glow: 0.8,
  size: 0.6,
});

export const programme = lettered('#101116', '#d2a03c', [
  ['COUTURE', 0.24, '#ffd98a'],
  ['THE DRESS IS ON FIRE.', 0.105, '#f4efe4', FACE],
  ['THIS IS THE DRESS.', 0.105, '#f4efe4', FACE],
  ['Kindly do not help.', 0.1, '#ff9a5a'],
]);

export const score = lettered('#fbf7ec', '#17181d', [['11/10', 0.62, '#b3261f', FACE]]);
