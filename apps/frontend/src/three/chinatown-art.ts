import { type PaintedShops, paintedShops } from './chinatown-windows';
import type { Steps } from './in-turns';
import type { UvRect } from './mesh-batch';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';

const SERIF = 'Georgia, "Times New Roman", serif';
const HAN = '"Songti TC", "Noto Serif CJK TC", "PMingLiU", serif';

function both(ctx: Ctx, glow: Ctx, ink: string, light: string, draw: (layer: Ctx) => void) {
  for (const [layer, colour] of [
    [ctx, ink],
    [glow, light],
  ] as const) {
    layer.fillStyle = layer.strokeStyle = colour;
    draw(layer);
  }
}

const fascia =
  ([han, latin, ground, ink]: readonly [han: string, latin: string, ground: string, ink: string]): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 173) % w, 0, 2, h);
    glow.fillStyle = 'rgba(80, 24, 8, .5)';
    glow.fillRect(0, 0, w, h);
    both(ctx, glow, ink, ink, (layer) => {
      layer.globalAlpha = layer === glow ? 0.85 : 1;
      layer.lineWidth = 3;
      layer.strokeRect(5, 5, w - 10, h - 10);
      layer.textBaseline = 'middle';
      layer.textAlign = 'center';
      layer.font = `bold ${h * 0.68}px ${HAN}`;
      layer.fillText(han, w * 0.19, h * 0.54);
      layer.font = `bold ${h * 0.52}px ${SERIF}`;
      layer.fillText(latin, w * 0.64, h * 0.55, w * 0.62);
      layer.globalAlpha = 1;
    });
  };

const blade =
  ([han, tube, border]: readonly [han: string, tube: string, border: string]): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#120d12';
    ctx.fillRect(0, 0, w, h);
    const each = (h - 30) / han.length;
    for (const layer of [ctx, glow]) {
      layer.lineJoin = 'round';
      layer.shadowBlur = layer === glow ? 14 : 0;
      layer.shadowColor = layer.strokeStyle = border;
      layer.lineWidth = 5;
      layer.strokeRect(9, 9, w - 18, h - 18);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${Math.min(w * 0.72, each * 0.86)}px ${HAN}`;
      layer.shadowColor = tube;
      Array.from(han).forEach((sign, i) => {
        const y = 15 + each * (i + 0.53);
        layer.strokeStyle = layer.fillStyle = tube;
        layer.fillText(sign, w / 2, y);
        layer.strokeStyle = 'rgba(255,250,240,.8)';
        layer.lineWidth = 1.5;
        layer.strokeText(sign, w / 2, y);
      });
      layer.shadowBlur = 0;
    }
  };

const menu =
  (paper: string, ink: string, seed: number): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${h * 0.13}px ${HAN}`;
    ctx.fillText(['今日精選', '午市套餐', '招牌菜'][seed % 3], w / 2, h * 0.12);
    ctx.fillRect(w * 0.1, h * 0.21, w * 0.8, 2);
    for (let i = 0; i < 9; i++) {
      const y = h * (0.28 + i * 0.077);
      const long = 0.34 + (((i + seed) * 37) % 20) / 100;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(w * 0.1, y, w * long, h * 0.022);
      ctx.fillRect(w * 0.78, y, w * 0.12, h * 0.022);
    }
    ctx.globalAlpha = 1;
    glow.fillStyle = 'rgba(120, 84, 48, .55)';
    glow.fillRect(0, 0, w, h);
  };

const dishes: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#e9dcc0';
  ctx.fillRect(0, 0, w, h);
  const colours = ['#a8481c', '#d9a03a', '#6d8a3a', '#7a2417', '#e2c69a', '#b9692c', '#94302a', '#c7b04a'];
  for (let i = 0; i < 8; i++) {
    const [x, y] = [w * (0.125 + 0.25 * (i % 4)), h * (i < 4 ? 0.27 : 0.75)];
    ctx.fillStyle = '#5c2a1c';
    ctx.fillRect(x - w * 0.11, y - h * 0.2, w * 0.22, h * 0.4);
    ctx.fillStyle = '#f3efe6';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.09, h * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = colours[(i * 3 + k) % 8];
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(k * 2.4) * w * 0.035, y + Math.sin(k * 2.4) * h * 0.06, w * 0.026, h * 0.045, k, 0, 7);
      ctx.fill();
    }
  }
  glow.fillStyle = 'rgba(140, 104, 66, .6)';
  glow.fillRect(0, 0, w, h);
};

const lattice: Painter = (ctx, _, w, h) => {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(0, h * 0.03, w, h * 0.94);
  const n = 5;
  const each = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * each;
    ctx.strokeRect(x, h * 0.03, each, h * 0.94);
    ctx.lineWidth = h * 0.034;
    ctx.strokeRect(x + each * 0.24, h * 0.26, each * 0.52, h * 0.48);
    for (const [a, b, c, d] of [
      [0, 0.5, 0.24, 0.5],
      [0.76, 0.5, 1, 0.5],
      [0.5, 0, 0.5, 0.26],
      [0.5, 0.74, 0.5, 1],
      [0.24, 0.26, 0.76, 0.74],
      [0.76, 0.26, 0.24, 0.74],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x + each * a, h * b);
      ctx.lineTo(x + each * c, h * d);
      ctx.stroke();
    }
    ctx.lineWidth = h * 0.05;
  }
};

const beamwork: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#14406a';
  ctx.fillRect(0, 0, w, h);
  for (const side of [0, 1]) {
    ctx.save();
    if (side) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    for (const [i, colour] of ['#0f6a57', '#d9a441', '#16508a', '#e9ddbf', '#0f6a57', '#d9a441'].entries()) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      const x = w * (0.02 + i * 0.045);
      ctx.moveTo(x, 0);
      ctx.lineTo(x + w * 0.045, h / 2);
      ctx.lineTo(x, h);
      ctx.lineTo(x + w * 0.024, h);
      ctx.lineTo(x + w * 0.069, h / 2);
      ctx.lineTo(x + w * 0.024, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#8f1a1c';
  ctx.fillRect(w * 0.34, h * 0.1, w * 0.32, h * 0.8);
  ctx.strokeStyle = '#e8b850';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(w * 0.34, h * 0.1, w * 0.32, h * 0.8);
  ctx.lineWidth = h * 0.07;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const [x, y] = [w * (0.36 + t * 0.28), h * (0.5 + 0.23 * Math.sin(t * Math.PI * 5))];
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#e8b850';
  for (let i = 0; i < 11; i++) {
    ctx.beginPath();
    ctx.arc(w * (0.37 + i * 0.026), h * (i % 2 ? 0.24 : 0.76), h * 0.06, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 0, w, h * 0.06);
  ctx.fillRect(0, h * 0.94, w, h * 0.06);
};

const plaque: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#0a2144';
  ctx.fillRect(0, 0, w, h);
  both(ctx, glow, '#f3cd72', '#b98a3c', (layer) => {
    layer.lineWidth = 5;
    layer.strokeRect(6, 6, w - 12, h - 12);
    layer.lineWidth = 2;
    layer.strokeRect(15, 15, w - 30, h - 30);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `bold ${h * 0.46}px ${HAN}`;
    Array.from('倫敦華埠').forEach((sign, i) => layer.fillText(sign, w * (0.2 + i * 0.2), h * 0.37));
    layer.font = `bold ${h * 0.21}px ${SERIF}`;
    layer.fillText('C H I N A T O W N', w / 2, h * 0.78, w * 0.8);
  });
};

const plate: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#e8e4da';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#201a1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.fillStyle = '#201a1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${h * 0.4}px "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('GERRARD STREET', w * 0.42, h * 0.36, w * 0.72);
  ctx.font = `bold ${h * 0.34}px ${HAN}`;
  ctx.fillText('爵祿街', w * 0.42, h * 0.74);
  ctx.fillStyle = '#b01e24';
  ctx.font = `bold ${h * 0.5}px "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText('W1', w * 0.89, h * 0.52);
  glow.fillStyle = 'rgba(60, 50, 44, .3)';
  glow.fillRect(0, 0, w, h);
};

const fortune: Painter = (ctx, glow, w) => {
  ctx.fillStyle = '#b3141a';
  ctx.fillRect(0, 0, w, w);
  both(ctx, glow, '#f0c25a', '#6a4a18', (layer) => {
    layer.lineWidth = 3;
    layer.strokeRect(5, 5, w - 10, w - 10);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.save();
    layer.translate(w / 2, w / 2);
    layer.rotate(Math.PI / 4);
    layer.font = `bold ${w * 0.55}px ${HAN}`;
    layer.fillText('福', 0, 0);
    layer.restore();
  });
};

export interface ChinatownArt {
  signs: readonly UvRect[];
  blades: readonly UvRect[];
  menus: readonly UvRect[];
  dishes: UvRect;
  lattice: UvRect;
  beamwork: UvRect;
  plaque: UvRect;
  plate: UvRect;
  fortune: UvRect;
  painted?: PaintedShops;
}

export function* chinatownArt(atlas: StreetAtlas, fine: boolean): Steps<ChinatownArt> {
  const signs = (
    [
      ['點心', 'DIM SUM', '#8f0d1a', '#f6d179'],
      ['茶樓', 'TEA HOUSE', '#0c3a3c', '#f0dca6'],
      ['麵', 'NOODLES', '#5d0f2b', '#f6d179'],
      ['燒臘', 'ROAST DUCK', '#7a1a10', '#ffe2a0'],
      ['餅店', 'BAKERY', '#123a2a', '#f1d58c'],
      ['雜貨', 'GROCER', '#1c2f5c', '#f3e0ae'],
    ] as const
  ).map((sign) => atlas.cell(`sign ${sign[0]}`, 660, 84, fascia(sign)));
  yield;
  const blades = (
    [
      ['茶', '#8cf4e2', '#ff5a3a'],
      ['酒家', '#ffb347', '#ff4a55'],
      ['麵飯', '#ff6a4a', '#ffd27a'],
      ['海鮮', '#7fd0ff', '#ff7ab0'],
      ['燒臘', '#ffd866', '#ff4a3a'],
    ] as const
  ).map((sign) => atlas.cell(`blade ${sign[0]}`, 104, sign[0].length === 1 ? 124 : 230, blade(sign)));
  yield;
  return {
    signs,
    blades,
    menus: [
      atlas.cell('menu 0', 118, 170, menu('#a31218', '#f3cc6a', 0)),
      atlas.cell('menu 1', 118, 170, menu('#f0e6cf', '#7a1a14', 1)),
      atlas.cell('menu 2', 118, 170, menu('#efe0b0', '#23201c', 2)),
    ],
    dishes: atlas.cell('dishes', 330, 124, dishes),
    lattice: atlas.cell('lattice', 420, 84, lattice),
    beamwork: atlas.cell('beamwork', 512, 76, beamwork),
    plaque: atlas.cell('plaque', 420, 158, plaque),
    plate: atlas.cell('plate', 260, 56, plate),
    fortune: atlas.cell('fortune', 72, 72, fortune),
    painted: fine ? undefined : paintedShops(atlas),
  };
}
