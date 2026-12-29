import type { Painter } from '../street-atlas';

const SANS = '"Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';

/** The wall behind a stall: its name, what it sells and its shelves, kept clear where the person serving stands. */
export const concourse =
  (stall: string, offer: readonly string[], tone: string): Painter =>
  (ctx, glow, w, h) => {
    for (const layer of [ctx, glow]) {
      layer.globalAlpha = layer === glow ? 0.72 : 1;
      layer.fillStyle = '#f4ddb2';
      layer.fillRect(0, 0, w, h);
      layer.fillStyle = '#e3c48f';
      for (let i = 1; i < 8; i++) layer.fillRect((i / 8) * w, h * 0.52, 1.5, h * 0.34);
      for (let i = 1; i < 4; i++) layer.fillRect(0, h * (0.52 + i * 0.085), w, 1.5);
      layer.fillStyle = '#c99b62';
      layer.fillRect(0, h * 0.86, w, h * 0.14);
      layer.fillStyle = tone;
      layer.fillRect(0, h * 0.05, w, h * 0.17);
      layer.fillStyle = '#2a2320';
      layer.fillRect(w * 0.06, h * 0.27, w * 0.56, h * 0.22);
      layer.fillRect(w * 0.7, h * 0.27, w * 0.23, h * 0.16);
      layer.fillStyle = '#8a5f38';
      for (const y of [0.63, 0.75]) layer.fillRect(w * 0.05, h * y, w * 0.6, h * 0.014);
      for (const [row, y] of [0.63, 0.75].entries())
        for (let i = 0; i < 9; i++) {
          const [x, tall] = [w * (0.07 + i * 0.064), h * (0.05 + ((i * 7 + row * 3) % 4) * 0.011)];
          layer.fillStyle = [tone, '#fff6df', '#d9822b', '#5f7f92'][(i + row * 2) % 4];
          layer.fillRect(x, h * y - tall, w * 0.048, tall);
          layer.fillStyle = '#7a5230';
          layer.fillRect(x, h * y - tall * 0.55, w * 0.048, 2);
        }
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.fillStyle = '#fff6df';
      layer.font = `800 ${h * 0.12}px ${SANS}`;
      layer.fillText(stall, w / 2, h * 0.14, w * 0.9);
      layer.fillStyle = '#ffd27a';
      layer.font = `700 ${h * 0.056}px ${SANS}`;
      for (const [i, line] of offer.entries())
        layer.fillText(line, w * 0.34, h * (0.38 + (i - (offer.length - 1) / 2) * 0.066), w * 0.5);
      layer.fillText('SERVING', w * 0.815, h * 0.305, w * 0.19);
      layer.font = `800 ${h * 0.09}px ${SANS}`;
      layer.fillText('3', w * 0.815, h * 0.375, w * 0.19);
      layer.globalAlpha = 1;
    }
  };

export const hallTiles: Painter = (ctx, glow, w, h) => {
  for (const [layer, dim] of [
    [ctx, 1],
    [glow, 0.5],
  ] as const) {
    layer.fillStyle = '#000000';
    layer.fillRect(0, 0, w, h);
    layer.globalAlpha = dim;
    for (let i = 0; i < 36; i++) {
      const [x, y] = [i % 6, Math.floor(i / 6)];
      layer.fillStyle = (x + y) % 2 ? '#b9a88c' : '#8f8070';
      layer.fillRect((x / 6) * w, (y / 6) * h, w / 6, h / 6);
      layer.fillStyle = '#6f6254';
      layer.fillRect((x / 6) * w, (y / 6) * h, w / 6, 1);
      layer.fillRect((x / 6) * w, (y / 6) * h, 1, h / 6);
    }
    layer.globalAlpha = 1;
  }
};
