import { darker } from '../court-kit';
import { JAR, KNOB } from '../goods-shapes';
import type { UvRect } from '../mesh-batch';
import { makeRng, pickFrom } from '../rng';
import type { Ctx, Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';

const SERIF = 'Georgia, "Times New Roman", serif';
export const HAN = '"Songti TC", "Noto Serif CJK TC", "PMingLiU", serif';
const GILT = '#f1ca78';

function grained(ctx: Ctx, ground: string, w: number, h: number) {
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(0, 0, 0, 0.13)' : 'rgba(255, 214, 160, 0.06)';
    ctx.fillRect((i * 97) % w, ((i * 53) % 100) * 0.01 * h, w * 0.3, 2);
  }
}

const board =
  (han: string, latin: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    grained(ctx, ground, w, h);
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.6],
    ] as const) {
      layer.globalAlpha = strength;
      layer.strokeStyle = layer.fillStyle = GILT;
      layer.lineWidth = 3;
      layer.strokeRect(6, 6, w - 12, h - 12);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${h * 0.68}px ${HAN}`;
      layer.fillText(han, w * 0.17, h * 0.54);
      layer.font = `bold ${h * 0.48}px ${SERIF}`;
      layer.fillText(latin, w * 0.63, h * 0.55, w * 0.66);
      layer.globalAlpha = 1;
    }
  };

const hanging =
  (han: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    grained(ctx, ground, w, h);
    const each = (h - 30) / han.length;
    for (const [layer, strength] of [
      [ctx, 1],
      [glow, 0.5],
    ] as const) {
      layer.globalAlpha = strength;
      layer.strokeStyle = layer.fillStyle = GILT;
      layer.lineWidth = 4;
      layer.strokeRect(8, 8, w - 16, h - 16);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `bold ${Math.min(w * 0.7, each * 0.84)}px ${HAN}`;
      Array.from(han).forEach((sign, i) => layer.fillText(sign, w / 2, 15 + each * (i + 0.53)));
      layer.globalAlpha = 1;
    }
  };

const street: Painter = (ctx, glow, w, h) => {
  grained(ctx, '#2a1a30', w, h);
  for (const [layer, strength] of [
    [ctx, 1],
    [glow, 0.45],
  ] as const) {
    layer.globalAlpha = strength;
    layer.strokeStyle = layer.fillStyle = GILT;
    layer.lineWidth = 2;
    layer.strokeRect(4, 4, w - 8, h - 8);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `bold ${h * 0.38}px ${SERIF}`;
    layer.fillText('GERRARD STREET', w / 2, h * 0.34, w * 0.88);
    layer.font = `bold ${h * 0.34}px ${HAN}`;
    layer.fillText('爵祿街', w / 2, h * 0.73);
    layer.globalAlpha = 1;
  }
};

export const SHOP_SIGNS: Readonly<Record<string, Painter>> = {
  'sign 點心': board('點心', 'DIM SUM ON THE WING', '#6d1420'),
  'sign 茶樓': board('茶樓', 'TEA LEAVES READ', '#153f3d'),
  'sign 麵': board('麵', 'ENDLESS NOODLES', '#4d1430'),
  'sign 燒臘': board('藥材', 'APOTHECARY', '#143a2c'),
  'sign 餅店': board('餅店', 'FORTUNE CAKES', '#5a3312'),
  'sign 雜貨': board('雜貨', 'CURIOSITIES', '#232a58'),
  'blade 茶': hanging('茶', '#143a2c'),
  'blade 酒家': hanging('酒家', '#5a1420'),
  'blade 麵飯': hanging('麵飯', '#4a2a14'),
  'blade 海鮮': hanging('草藥', '#143a2c'),
  'blade 燒臘': hanging('燒臘', '#4d1430'),
  plate: street,
};

export const HERBS = ['人參', '甘草', '當歸', '枸杞', '陳皮', '茯苓', '黃芪', '菊花', '川貝', '紅棗'];

const BAY = { wide: 2.66, tall: 2.22, columns: 7, rows: 5, shelf: 1.5, foot: 0.3 } as const;
const JARS = ['#2f8f7a', '#b9412f', '#e0a83a', '#7a4fb0', '#dfe8d8', '#3f74b8'];

function herbs(ctx: Ctx, rng: () => number, scale: number) {
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.3 + rng() * 0.4) * (BAY.wide / 6) * scale;
    const long = (0.24 + rng() * 0.08) * scale;
    ctx.lineWidth = 0.009 * scale;
    for (let k = -5; k <= 5; k++) {
      ctx.strokeStyle = pickFrom(rng, ['#7d8a3a', '#a86a34', '#5c7a44', '#93903f']);
      ctx.beginPath();
      ctx.moveTo(x, 0.05 * scale);
      ctx.quadraticCurveTo(x + k * 0.012 * scale, long * 0.5, x + k * 0.021 * scale, long * (0.92 + rng() * 0.14));
      ctx.stroke();
    }
    ctx.strokeStyle = '#d8c08a';
    ctx.lineWidth = 0.014 * scale;
    ctx.beginPath();
    ctx.moveTo(x - 0.022 * scale, 0.075 * scale);
    ctx.lineTo(x + 0.022 * scale, 0.075 * scale);
    ctx.stroke();
  }
}

function paintedDrawer(ctx: Ctx, [x, y, w, h]: readonly [number, number, number, number], herb: string, tone: number) {
  const wood = (by: number) =>
    `rgb(${[134, 70, 32].map((part) => Math.round(Math.min(255, part * tone * by))).join(', ')})`;
  const [edge, middle] = [h * 0.05, x + w / 2];
  ctx.fillStyle = wood(1.3);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = wood(0.55);
  ctx.fillRect(x + edge, y + edge, w - edge, h - edge);
  const face = ctx.createLinearGradient(0, y, 0, y + h);
  face.addColorStop(0, wood(1.12));
  face.addColorStop(1, wood(0.84));
  ctx.fillStyle = face;
  ctx.fillRect(x + edge, y + edge, w - edge * 2, h - edge * 2);
  ctx.fillStyle = '#5a1c14';
  ctx.fillRect(x + w * 0.19, y + h * 0.12, w * 0.62, h * 0.44);
  ctx.fillStyle = '#ecdcb2';
  ctx.fillRect(x + w * 0.2, y + h * 0.14, w * 0.6, h * 0.4);
  ctx.fillStyle = '#2e140c';
  ctx.font = `bold ${h * 0.34}px ${HAN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(herb, middle, y + h * 0.355, w * 0.55);
  ctx.lineCap = 'round';
  for (const [colour, wide, drop] of [
    ['rgba(20, 8, 4, 0.55)', 0.05, 0.03],
    ['#b57f2c', 0.045, 0],
    ['#ffe29a', 0.016, -0.012],
  ] as const) {
    ctx.strokeStyle = ctx.fillStyle = colour;
    ctx.lineWidth = h * wide;
    ctx.beginPath();
    ctx.arc(middle, y + h * (0.7 + drop), h * 0.13, Math.PI * 0.06, Math.PI * 0.94);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(middle, y + h * (0.685 + drop), h * wide * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function herbalistsBay(ctx: Ctx, w: number, h: number) {
  const rng = makeRng(88);
  const scale = w / BAY.wide;
  const shelf = h - BAY.shelf * scale;
  ctx.fillStyle = '#24120a';
  ctx.fillRect(0, 0, w, h);
  herbs(ctx, rng, scale);
  const count = 11;
  for (let i = 0; i < count; i++) {
    const [x, tall, r] = [(i + 0.5) * (w / count), (0.17 + rng() * 0.09) * scale, 0.062 * scale];
    const body = ctx.createLinearGradient(x - r, 0, x + r, 0);
    const jar = pickFrom(rng, JARS);
    body.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    body.addColorStop(0.3, 'rgba(255, 255, 255, 0.35)');
    body.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
    body.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
    for (const fill of [jar, body]) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x - r, shelf - tall, r * 2, tall, [r * 0.8, r * 0.8, r * 0.2, r * 0.2]);
      ctx.fill();
    }
    ctx.fillStyle = '#8a6130';
    ctx.fillRect(x - r * 0.55, shelf - tall - r * 0.45, r * 1.1, r * 0.5);
  }
  ctx.fillStyle = 'rgba(20, 8, 4, 0.35)';
  ctx.fillRect(0, 0, w, shelf);
  ctx.fillStyle = '#6d3a1c';
  ctx.fillRect(0, shelf, w, 0.05 * scale);
  const top = shelf + 0.05 * scale;
  const [dw, dh] = [w / BAY.columns, (h - BAY.foot * scale - top) / BAY.rows];
  for (let row = 0; row < BAY.rows; row++)
    for (let col = 0; col < BAY.columns; col++)
      paintedDrawer(
        ctx,
        [col * dw + dw * 0.03, top + row * dh + dh * 0.04, dw * 0.94, dh * 0.92],
        HERBS[(row * 3 + col * 7) % HERBS.length],
        0.86 + rng() * 0.32
      );
  ctx.fillStyle = '#4c2814';
  ctx.fillRect(0, h - BAY.foot * scale, w, BAY.foot * scale);
  ctx.fillStyle = '#8f5a30';
  ctx.fillRect(0, h - BAY.foot * scale, w, 0.035 * scale);
}

export const apothecary: Painter = (ctx, glow, w, h) => {
  herbalistsBay(ctx, w, h);
  herbalistsBay(glow, w, h);
  const light = glow.createLinearGradient(0, 0, 0, h);
  light.addColorStop(0, '#5a4a3a');
  light.addColorStop(0.32, '#a88a66');
  light.addColorStop(1, '#4e3a28');
  glow.globalCompositeOperation = 'multiply';
  glow.fillStyle = light;
  glow.fillRect(0, 0, w, h);
  glow.globalCompositeOperation = 'source-over';
};

const GLASS = [0x2f8f7a, 0xb9412f, 0xe0a83a, 0x7a4fb0, 0xc9d4c4, 0x3f74b8];

export function herbalist(kit: StreetKit, wall: UvRect, [x, y, z]: readonly [number, number, number]) {
  for (const side of [-1, 1]) kit.pane(wall, x + (side * BAY.wide) / 2, y, z, BAY.wide, BAY.tall);
  if (!kit.fine) return;
  kit.at(x, y, z, 0, () => {
    kit.box('solid', 0x8a4c26, [0, BAY.shelf - 0.05, 0.05], [BAY.wide * 2, 0.035, 0.1], 0xa8622f);
    kit.box('solid', 0x6d3a1c, [0, 0.28, 0.03], [BAY.wide * 2, 0.04, 0.06], 0xa8622f);
    const count = 26;
    for (let i = 0; i < count; i++) {
      const at = ((i + 0.5) / count - 0.5) * BAY.wide * 2 + (kit.extra() - 0.5) * 0.05;
      const [r, tall] = [0.034 + kit.extra() * 0.008, 0.11 + kit.extra() * 0.07];
      const glass = GLASS[(i * 5 + Math.floor(kit.extra() * 3)) % GLASS.length];
      kit.shape(JAR, 'solid', glass, [at, BAY.shelf - 0.015, 0.052], [r, tall, r]);
      kit.shape(
        KNOB,
        'solid',
        darker(0xb98a4a, 0.9),
        [at, BAY.shelf - 0.015 + tall * 0.9, 0.052],
        [r * 0.82, 0.016, r * 0.82]
      );
      kit.slab('solid', 0xeadcb6, [at, BAY.shelf + tall * 0.36, 0.052 + r], [r * 1.1, tall * 0.3, 0.003]);
    }
  });
}
