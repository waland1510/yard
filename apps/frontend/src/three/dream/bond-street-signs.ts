import { nameBoard } from '../name-board';
import type { Ctx, Painter } from '../street-atlas';

const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';

export const shopName = (text: string, field: string, ink: string): Painter =>
  nameBoard({ text, field, ink, edge: '#f0c05a', font: SCRIPT, glow: 0.35, size: 0.8 });

const hung =
  (field: string, emblem: (ctx: Ctx, s: number) => void): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    glow.fillStyle = 'rgba(255, 150, 200, 0.12)';
    glow.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = w * 0.02;
    ctx.strokeRect(w * 0.07, h * 0.035, w * 0.86, h * 0.93);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i <= 6; i++) {
      for (const y of [0, h]) {
        ctx.beginPath();
        ctx.arc((i * w) / 6, y, w * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.save();
    ctx.translate(w / 2, h / 2);
    emblem(ctx, w);
    ctx.restore();
  };

function love(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.5);
  ctx.bezierCurveTo(x - s * 0.95, y - s * 0.15, x - s * 0.42, y - s * 0.75, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.42, y - s * 0.75, x + s * 0.95, y - s * 0.15, x, y + s * 0.5);
  ctx.fill();
}

export const perfumeBanner = hung('#ff6fae', (ctx, s) => {
  ctx.fillStyle = '#fff3f8';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.2, s * 0.3, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7c65e';
  ctx.fillRect(-s * 0.1, -s * 0.22, s * 0.2, s * 0.13);
  ctx.beginPath();
  for (const [x, y] of [
    [0, -0.56],
    [0.15, -0.4],
    [0, -0.23],
    [-0.15, -0.4],
  ])
    ctx.lineTo(x * s, y * s);
  ctx.fill();
  ctx.fillStyle = '#ff3f97';
  love(ctx, 0, s * 0.22, s * 0.3);
});

export const bagBanner = hung('#8fdcc8', (ctx, s) => {
  ctx.strokeStyle = '#f7c65e';
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.04, s * 0.2, s * 0.36, 0, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#ff5aa8';
  ctx.beginPath();
  for (const [x, y] of [
    [-0.27, -0.06],
    [0.27, -0.06],
    [0.34, 0.42],
    [-0.34, 0.42],
  ])
    ctx.lineTo(x * s, y * s);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  love(ctx, 0, s * 0.2, s * 0.24);
});

export const label: Painter = (ctx, glow, w, h) => {
  for (const [r, fill] of [
    [0.5, '#f2c25c'],
    [0.46, '#fff8f3'],
  ] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w * r, h * r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  glow.fillStyle = '#3a2830';
  glow.beginPath();
  glow.ellipse(w / 2, h / 2, w * 0.46, h * 0.46, 0, 0, Math.PI * 2);
  glow.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e0267e';
  ctx.font = SCRIPT.replace('{}', `${h * 0.38}px`);
  ctx.fillText('Blush', w / 2, h * 0.44, w * 0.8);
  ctx.font = `600 ${h * 0.11}px Georgia, serif`;
  ctx.fillText('EAU  DE  SUNSHINE', w / 2, h * 0.7, w * 0.68);
};
