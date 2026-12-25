import type { Ctx, Painter } from '../street-atlas';

const SLAB = '900 {} Rockwell, "Roboto Slab", Georgia, serif';
const BRICK = '#7d3f30';

function line(c: Ctx, text: string, x: number, y: number, size: number, width: number, ink: string) {
  c.font = SLAB.replace('{}', `${size}px`);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(text, x, y, width);
}

/** Sign writer's paint on a brick wall, lit from above and a century old. */
const ghostSign =
  (field: string, draw: (c: Ctx, w: number, h: number) => void): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    draw(ctx, w, h);
    ctx.fillStyle = BRICK;
    for (let i = 0; i < 46; i++) {
      const [x, y] = [((i * 61) % 97) / 97, ((i * 37) % 89) / 89];
      ctx.globalAlpha = 0.28 + (i % 4) * 0.1;
      ctx.fillRect(x * w, y * h, w * (0.012 + (i % 3) * 0.012), h * 0.017);
    }
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#2a120c';
    for (let y = 0; y < h; y += h / 34) ctx.fillRect(0, y, w, 1.3);
    ctx.globalAlpha = 1;
    glow.globalAlpha = 0.34;
    glow.fillStyle = field;
    glow.fillRect(0, 0, w, h);
    draw(glow, w, h);
  };

function face(c: Ctx, x: number, y: number, s: number) {
  const blob = (dx: number, dy: number, rx: number, ry: number, tone: string, turn = 0) => {
    c.fillStyle = tone;
    c.beginPath();
    c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, turn, 0, Math.PI * 2);
    c.fill();
  };
  for (const side of [-1, 1]) blob(side * 0.62, -0.62, 0.24, 0.3, '#1d1b1d');
  blob(0, 0, 0.98, 0.8, '#b9b2a8');
  for (const side of [-1, 1]) {
    blob(side * 0.46, -0.02, 0.44, 0.28, '#1d1b1d', side * 0.35);
    blob(side * 0.4, -0.06, 0.12, 0.12, '#ffffff');
    blob(side * 0.4, -0.05, 0.06, 0.06, '#1d1b1d');
  }
  blob(0, 0.42, 0.34, 0.26, '#f4ead6');
  blob(0, 0.3, 0.13, 0.1, '#1d1b1d');
  c.fillStyle = '#1d1b1d';
  c.fillRect(x - 0.62 * s, y - 0.98 * s, 1.24 * s, 0.13 * s);
  c.fillRect(x - 0.4 * s, y - 1.62 * s, 0.8 * s, 0.68 * s);
  c.fillStyle = '#c8402f';
  c.fillRect(x - 0.4 * s, y - 1.12 * s, 0.8 * s, 0.13 * s);
}

export const oldRaccoon = ghostSign('#20402f', (c, w, h) => {
  face(c, w * 0.22, h * 0.6, h * 0.31);
  line(c, 'OLD', w * 0.69, h * 0.17, h * 0.2, w * 0.54, '#f6d98c');
  line(c, 'RACCOON', w * 0.69, h * 0.43, h * 0.28, w * 0.56, '#fff3d8');
  line(c, 'AGED IN A', w * 0.69, h * 0.68, h * 0.14, w * 0.54, '#f6d98c');
  line(c, 'GREEN BIN', w * 0.69, h * 0.86, h * 0.17, w * 0.54, '#f6d98c');
});

export const weddings = ghostSign('#f0e2c2', (c, w, h) => {
  line(c, 'WEDDING', w * 0.5, h * 0.19, h * 0.27, w * 0.9, '#1f2f3f');
  line(c, '7 OF 11', w * 0.5, h * 0.53, h * 0.4, w * 0.9, '#b3262a');
  line(c, 'SMILE. NEXT!', w * 0.5, h * 0.85, h * 0.19, w * 0.88, '#1f2f3f');
});
