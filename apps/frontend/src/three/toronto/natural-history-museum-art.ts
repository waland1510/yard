import type { Ctx, Painter } from '../street-atlas';

const SANS = '900 {} "Avenir Next", "Helvetica Neue", Arial, sans-serif';

function line(c: Ctx, text: string, x: number, y: number, size: number, width: number, ink: string) {
  c.font = SANS.replace('{}', `${size}px`);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(text, x, y, width);
}

function shards(c: Ctx, [x, y]: readonly [number, number], size: number, tones: readonly string[]) {
  const spikes = [
    [-0.95, 0.5, -0.2, -0.6, 0.1, 0.5],
    [-0.35, 0.5, 0.18, -1, 0.5, 0.5],
    [0.05, 0.5, 0.95, -0.45, 0.8, 0.5],
  ];
  spikes.forEach((spike, i) => {
    c.fillStyle = tones[i];
    c.beginPath();
    for (let k = 0; k < 6; k += 2) c.lineTo(x + spike[k] * size, y + spike[k + 1] * size);
    c.fill();
  });
}

export const banner: Painter = (ctx, glow, w, h) => {
  glow.globalAlpha = 0.28;
  for (const c of [ctx, glow]) {
    c.fillStyle = '#123a5c';
    c.fillRect(0, 0, w, h);
    line(c, 'THE', w / 2, h * 0.09, h * 0.075, w * 0.8, '#ffffff');
    line(c, 'ROM', w / 2, h * 0.22, h * 0.18, w * 0.88, '#ffd23f');
    shards(c, [w * 0.5, h * 0.5], w * 0.4, ['#8fd3ee', '#e9f7ff', '#4fa6cf']);
    c.fillStyle = '#c9a77a';
    c.fillRect(w * 0.1, h * 0.58, w * 0.8, h * 0.07);
    line(c, 'SORRY', w / 2, h * 0.74, h * 0.085, w * 0.84, '#ffffff');
    line(c, 'ABOUT', w / 2, h * 0.83, h * 0.085, w * 0.84, '#ffffff');
    line(c, 'THE WALL', w / 2, h * 0.92, h * 0.085, w * 0.84, '#ffffff');
  }
};

/** Metal boards with slits of glass running across them at every angle but the level one. */
export const crystalSkin: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#ccd6dc';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = '#2b353d';
  glow.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(50, 70, 84, .4)';
  for (let y = 0; y < h; y += h / 26) ctx.fillRect(0, y, w, 1.8);
  const slits = [
    [0, 0.16, 0.7, 0.26, 0.68, 0.32, 0, 0.24],
    [1, 0.06, 1, 0.16, 0.3, 0.06, 0.3, 0.02],
    [0.16, 0.5, 1, 0.38, 1, 0.47, 0.2, 0.55],
    [0, 0.68, 0.46, 0.63, 0.44, 0.7, 0, 0.78],
    [0.34, 0.84, 1, 0.72, 1, 0.8, 0.36, 0.9],
  ];
  for (const slit of slits)
    for (const c of [ctx, glow]) {
      c.fillStyle = c === ctx ? '#256a94' : '#3a9ad0';
      c.beginPath();
      for (let k = 0; k < 8; k += 2) c.lineTo(slit[k] * w, slit[k + 1] * h);
      c.fill();
    }
  ctx.strokeStyle = '#f7fbfd';
  ctx.lineWidth = w * 0.03;
  ctx.strokeRect(0, 0, w, h);
};
