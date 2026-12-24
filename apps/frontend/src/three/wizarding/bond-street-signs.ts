import { nameBoard } from '../name-board';
import type { Ctx, Painter } from '../street-atlas';

const FONT = '700 {} "Palatino Linotype", Palatino, Georgia, serif';
const GILT = '#f6d68a';

export const shopName = (text: string, field: string): Painter =>
  nameBoard({ text, field, ink: GILT, edge: '#b5853c', font: FONT, glow: 0.7, size: 0.66 });

export const warning: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#b3945a';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = '#1a140a';
  glow.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#8a1a24';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, y, size, ink] of [
    ['DO NOT TOUCH', 0.36, 0.46, '#5c0812'],
    ['it touches back', 0.76, 0.3, '#24120a'],
  ] as const) {
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === glow ? '#000000' : ink;
      layer.font = `${size > 0.4 ? 'bold' : 'italic'} ${h * size}px Georgia, serif`;
      layer.fillText(text, w / 2, h * y, w * 0.88);
    }
  }
};

const hung =
  (field: string, emblem: (ctx: Ctx, s: number) => void): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += w / 7) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(x, 0, w / 16, h);
    }
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.5],
    ] as const) {
      layer.save();
      layer.globalAlpha = strength;
      layer.fillStyle = layer.strokeStyle = GILT;
      layer.lineWidth = w * 0.025;
      layer.strokeRect(w * 0.06, h * 0.03, w * 0.88, h * 0.94);
      for (const [x, y] of [
        [0.2, 0.13],
        [0.8, 0.13],
        [0.2, 0.87],
        [0.8, 0.87],
        [0.5, 0.14],
        [0.5, 0.88],
      ]) {
        layer.beginPath();
        for (let i = 0; i < 8; i++) {
          const [r, a] = [w * (i % 2 ? 0.02 : 0.055), (i * Math.PI) / 4];
          layer.lineTo(w * x + Math.sin(a) * r, h * y - Math.cos(a) * r);
        }
        layer.fill();
      }
      layer.translate(w / 2, h / 2);
      emblem(layer, w);
      layer.restore();
    }
  };

export const jewelBanner = hung('#123c34', (ctx, s) => {
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.arc(0, -s * 0.16, s * 0.27, Math.PI * 0.02, Math.PI * 0.98);
  ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (0.04 + (i / 8) * 0.92);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s * 0.27, -s * 0.16 + Math.sin(a) * s * 0.27, s * 0.032, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  for (const [x, y] of [
    [0, 0.14],
    [0.13, 0.27],
    [0, 0.5],
    [-0.13, 0.27],
  ])
    ctx.lineTo(x * s, y * s);
  ctx.fill();
  ctx.fillStyle = '#58f0b0';
  ctx.beginPath();
  for (const [x, y] of [
    [0, 0.19],
    [0.085, 0.28],
    [0, 0.43],
    [-0.085, 0.28],
  ])
    ctx.lineTo(x * s, y * s);
  ctx.fill();
});

export const hatBanner = hung('#4a1450', (ctx, s) => {
  ctx.beginPath();
  ctx.ellipse(0, s * 0.26, s * 0.36, s * 0.085, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.21, s * 0.24);
  ctx.quadraticCurveTo(-s * 0.12, -s * 0.2, s * 0.02, -s * 0.36);
  ctx.quadraticCurveTo(s * 0.14, -s * 0.5, s * 0.3, -s * 0.34);
  ctx.quadraticCurveTo(s * 0.13, -s * 0.33, s * 0.13, -s * 0.16);
  ctx.quadraticCurveTo(s * 0.18, s * 0.06, s * 0.22, s * 0.24);
  ctx.fill();
  ctx.fillStyle = '#4a1450';
  ctx.fillRect(-s * 0.205, s * 0.12, s * 0.415, s * 0.07);
});
