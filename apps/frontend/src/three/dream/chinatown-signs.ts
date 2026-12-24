import type { Ctx, Painter } from '../street-atlas';

const HAN = '"Songti TC", "Noto Serif CJK TC", "PMingLiU", serif';
const ROUND = '"Arial Rounded MT Bold", "Avenir Next", "Trebuchet MS", sans-serif';

const board =
  (han: string, latin: string, field: string, ink: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(0, 0, w, h * 0.1);
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.4],
    ] as const) {
      layer.globalAlpha = strength;
      layer.fillStyle = layer.strokeStyle = ink;
      layer.lineWidth = 3;
      layer.strokeRect(6, 6, w - 12, h - 12);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${h * 0.68}px ${HAN}`;
      layer.fillText(han, w * 0.18, h * 0.54);
      layer.font = `700 ${h * 0.52}px ${ROUND}`;
      layer.fillText(latin, w * 0.64, h * 0.55, w * 0.62);
      layer.globalAlpha = 1;
    }
  };

const blade =
  (han: string, field: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    const each = (h - 30) / han.length;
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.6],
    ] as const) {
      layer.globalAlpha = strength;
      layer.strokeStyle = layer.fillStyle = '#fff7f1';
      layer.lineWidth = 5;
      layer.strokeRect(9, 9, w - 18, h - 18);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${Math.min(w * 0.7, each * 0.84)}px ${HAN}`;
      Array.from(han).forEach((sign, i) => layer.fillText(sign, w / 2, 15 + each * (i + 0.53)));
      layer.globalAlpha = 1;
    }
  };

const plaque: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#d5307f';
  ctx.fillRect(0, 0, w, h);
  for (const [layer, ink] of [
    [ctx, '#ffe9b0'],
    [glow, '#a8874c'],
  ] as const) {
    layer.fillStyle = layer.strokeStyle = ink;
    layer.lineWidth = 6;
    layer.strokeRect(7, 7, w - 14, h - 14);
    layer.lineWidth = 2;
    layer.strokeRect(16, 16, w - 32, h - 32);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `bold ${h * 0.46}px ${HAN}`;
    Array.from('倫敦華埠').forEach((sign, i) => layer.fillText(sign, w * (0.2 + i * 0.2), h * 0.37));
    layer.font = `bold ${h * 0.21}px Georgia, serif`;
    layer.fillText('C H I N A T O W N', w / 2, h * 0.78, w * 0.8);
  }
};

function flower(ctx: Ctx, x: number, y: number, r: number, petal: string) {
  ctx.fillStyle = petal;
  for (let k = 0; k < 5; k++) {
    const angle = (k * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * r * 0.6, y + Math.sin(angle) * r * 0.6, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f0ba55';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
}

const beamwork: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#8fdcc8';
  ctx.fillRect(0, 0, w, h);
  for (const side of [0, 1]) {
    ctx.save();
    if (side) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ['#ff9cc4', '#fff4ea', '#5cc3ad', '#f3c468', '#ff9cc4', '#fff4ea'].forEach((colour, i) => {
      const x = w * (0.02 + i * 0.045);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + w * 0.045, h / 2);
      ctx.lineTo(x, h);
      ctx.lineTo(x + w * 0.024, h);
      ctx.lineTo(x + w * 0.069, h / 2);
      ctx.lineTo(x + w * 0.024, 0);
      ctx.fill();
    });
    ctx.restore();
  }
  ctx.fillStyle = '#fff4ea';
  ctx.fillRect(w * 0.34, h * 0.1, w * 0.32, h * 0.8);
  ctx.strokeStyle = '#f0ba55';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(w * 0.34, h * 0.1, w * 0.32, h * 0.8);
  for (let i = 0; i < 5; i++) flower(ctx, w * (0.38 + i * 0.06), h * 0.52, h * 0.26, i % 2 ? '#ff6fa8' : '#ffb0cc');
  ctx.fillStyle = '#f0ba55';
  ctx.fillRect(0, 0, w, h * 0.06);
  ctx.fillRect(0, h * 0.94, w, h * 0.06);
};

const street: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#e02a83';
  ctx.fillRect(0, 0, w, h);
  for (const [layer, strength] of [
    [ctx, 1],
    [glow, 0.4],
  ] as const) {
    layer.globalAlpha = strength;
    layer.fillStyle = layer.strokeStyle = '#ffffff';
    layer.lineWidth = 2.5;
    layer.strokeRect(4, 4, w - 8, h - 8);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${h * 0.36}px ${ROUND}`;
    layer.fillText('GERRARD STREET', w / 2, h * 0.34, w * 0.86);
    layer.font = `bold ${h * 0.34}px ${HAN}`;
    layer.fillText('爵祿街', w / 2, h * 0.73);
    layer.globalAlpha = 1;
  }
};

export const PASTEL_SIGNS: Readonly<Record<string, Painter>> = {
  'sign 點心': board('點心', 'DIM SUM ♥', '#ffb3cf', '#b31c62'),
  'sign 茶樓': board('茶樓', 'TEA HOUSE', '#a9e6d8', '#14635a'),
  'sign 麵': board('麵', 'NOODLE BAR', '#ffe1a3', '#a83a5e'),
  'sign 燒臘': board('奶茶', 'BUBBLE TEA', '#ff7fb2', '#ffffff'),
  'sign 餅店': board('餅店', 'CAKES', '#d9c6f5', '#7a2a8a'),
  'sign 雜貨': board('雜貨', 'SILKS & FANS', '#fff0dc', '#d5307f'),
  'blade 茶': blade('茶', '#4fbfa8'),
  'blade 酒家': blade('酒家', '#f2609c'),
  'blade 麵飯': blade('麵飯', '#f0a04a'),
  'blade 海鮮': blade('奶茶', '#f2609c'),
  'blade 燒臘': blade('燒臘', '#b48be0'),
  plaque,
  beamwork,
  plate: street,
};
