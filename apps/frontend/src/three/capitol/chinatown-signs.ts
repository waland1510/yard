import type { Ctx, Painter } from '../street-atlas';
import { emblem } from './emblem';

const SERIF = 'Georgia, "Times New Roman", serif';
const GILT = '#f4dc9a';

function both(ctx: Ctx, glow: Ctx, strength: number, draw: (layer: Ctx) => void) {
  for (const layer of [ctx, glow]) {
    layer.globalAlpha = layer === glow ? strength : 1;
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    draw(layer);
    layer.globalAlpha = 1;
  }
}

const board =
  (text: string, ground: string, ink = GILT): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    glow.fillStyle = 'rgba(70, 20, 10, .5)';
    glow.fillRect(0, 0, w, h);
    both(ctx, glow, 0.8, (layer) => {
      layer.strokeStyle = layer.fillStyle = ink;
      layer.lineWidth = 3;
      layer.strokeRect(5, 5, w - 10, h - 10);
      emblem(layer, h * 0.62, h / 2, h * 0.3, ink);
      emblem(layer, w - h * 0.62, h / 2, h * 0.3, ink);
      layer.font = `bold ${h * 0.54}px ${SERIF}`;
      layer.fillText(text, w / 2, h * 0.55, w - h * 2.6);
    });
  };

const blade =
  (text: string, tube: string, border: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#120d12';
    ctx.fillRect(0, 0, w, h);
    const each = (h - 30) / text.length;
    both(ctx, glow, 1, (layer) => {
      layer.shadowBlur = layer === glow ? 14 : 0;
      layer.shadowColor = layer.strokeStyle = border;
      layer.lineWidth = 5;
      layer.strokeRect(9, 9, w - 18, h - 18);
      layer.shadowColor = layer.fillStyle = tube;
      layer.font = `bold ${Math.min(w * 0.6, each * 0.92)}px ${SERIF}`;
      Array.from(text).forEach((letter, i) => {
        layer.fillText(letter, w / 2, 15 + each * (i + 0.53));
      });
      layer.shadowBlur = 0;
    });
  };

const plaque: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#5c1212';
  ctx.fillRect(0, 0, w, h);
  both(ctx, glow, 0.6, (layer) => {
    layer.strokeStyle = layer.fillStyle = GILT;
    layer.lineWidth = 5;
    layer.strokeRect(6, 6, w - 12, h - 12);
    layer.lineWidth = 2;
    layer.strokeRect(15, 15, w - 30, h - 30);
    emblem(layer, w / 2, h * 0.36, h * 0.24, GILT);
    layer.font = `bold ${h * 0.22}px ${SERIF}`;
    layer.fillText('SPONSORS’ QUARTER', w / 2, h * 0.78, w * 0.84);
  });
};

const plate: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f1ede4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7d1a1a';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  both(ctx, glow, 0.3, (layer) => {
    layer.fillStyle = layer === glow ? '#8a8378' : '#7d1a1a';
    layer.font = `bold ${h * 0.5}px ${SERIF}`;
    layer.fillText('PARACHUTE STREET', w / 2, h * 0.54, w * 0.9);
  });
};

export const SPONSOR_SIGNS: Readonly<Record<string, Painter>> = {
  'sign 點心': board('SILVER PARACHUTE CO.', '#7d1a1a'),
  'sign 茶樓': board('ODDS & WAGERS', '#1d1b1c'),
  'sign 麵': board('BROTH FOR TRIBUTES', '#5d0f2b'),
  'sign 燒臘': board('BURN SALVE & BALM', '#ece6d8', '#7d1a1a'),
  'sign 餅店': board('DISTRICT BREADS', '#3a2a14'),
  'sign 雜貨': board('GIFTS BY THE HOUR', '#1c2f4c'),
  'blade 茶': blade('GIFT', '#ffd27a', '#ff5a3a'),
  'blade 酒家': blade('SPONSOR', '#ffb347', '#ff4a55'),
  'blade 麵飯': blade('WAGERS', '#f6efe0', '#ffb84a'),
  'blade 海鮮': blade('SALVE', '#9fd8ff', '#f6efe0'),
  'blade 燒臘': blade('BREAD', '#ffd866', '#ff4a3a'),
  plaque,
  plate,
};
