import type { UvRect } from './mesh-batch';
import { arm, CROWD, face, type Look, line, NECK, oval, shaded, torso } from './painted-people';
import { makeRng } from './rng';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';
import { inMetres, type Picture, sitter, wash } from './window-scenes';

export const PAINTED = { wide: 5.32, high: 2.22, door: [1.5, 2.82] } as const;
const SCALE = 118;

function lamp(ctx: Ctx, x: number, y: number, r = 0.24) {
  line(ctx, '#2a1410', 0.012, [
    [x, PAINTED.high],
    [x, y + r * 0.7],
  ]);
  const pool = ctx.createRadialGradient(x, y - 0.1, 0.02, x, y - 0.1, 0.9);
  pool.addColorStop(0, 'rgba(255, 226, 150, 0.75)');
  pool.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(x - 0.9, y - 1, 1.8, 1.8);
  ctx.fillStyle = shaded(ctx, '#c22a1a', [x - r, y], [x + r, y]);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.74, 0, 0, Math.PI);
  ctx.fill();
  oval(ctx, '#fff6d4', [x, y], r * 0.94, r * 0.16);
}

function steamers(ctx: Ctx, x: number, y: number, levels: number, r = 0.11) {
  for (let i = 0; i < levels; i++) {
    const at = y + i * 0.07;
    ctx.fillStyle = shaded(ctx, '#c79a5c', [x - r, at], [x + r, at]);
    ctx.fillRect(x - r, at, r * 2, 0.062);
    line(ctx, '#7d5426', 0.008, [
      [x - r, at + 0.062],
      [x + r, at + 0.062],
    ]);
  }
  oval(ctx, '#e8c78e', [x, y + levels * 0.07], r, r * 0.24);
}

function table(ctx: Ctx, x: number, y: number, r: number) {
  ctx.fillStyle = shaded(ctx, '#e9dcc2', [x - r, 0], [x + r, 0], 1.05, 0.6);
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 1.08, 0);
  ctx.lineTo(x + r * 1.08, 0);
  ctx.lineTo(x + r, y);
  ctx.fill();
  for (let i = -3; i <= 3; i++)
    line(ctx, 'rgba(120, 84, 50, 0.35)', 0.012, [
      [x + i * r * 0.27, y - 0.09],
      [x + i * r * 0.31, 0],
    ]);
  oval(ctx, '#fff6e2', [x, y], r, r * 0.2);
  for (const [dx, dy, colour] of [
    [-0.4, 0.02, '#9a3a16'],
    [0.02, -0.06, '#5d7a2a'],
    [0.42, 0.01, '#c4622a'],
  ] as const) {
    oval(ctx, '#ffffff', [x + dx * r, y + dy], 0.105, 0.034);
    oval(ctx, colour, [x + dx * r, y + dy + 0.018], 0.07, 0.03);
  }
  steamers(ctx, x + r * 0.16, y + 0.05, 2, 0.085);
  oval(ctx, '#2f5f78', [x - r * 0.14, y + 0.1], 0.062, 0.066);
  line(ctx, '#2f5f78', 0.022, [
    [x - r * 0.14 - 0.05, y + 0.1],
    [x - r * 0.14 - 0.12, y + 0.15],
  ]);
}

const diners: Picture = (ctx) => {
  const { wide, high } = PAINTED;
  const rng = makeRng(70);
  wash(ctx, [0, 0.74, wide, high - 0.74], '#d49a55', '#ffe3a6');
  wash(ctx, [0, 0, wide, 0.74], '#3c120e', '#7c201a');
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 0.73, wide, 0.035);
  oval(ctx, '#d9a441', [1.72, 1.4], 0.3, 0.3);
  oval(ctx, '#8f1218', [1.72, 1.4], 0.26, 0.26);
  oval(ctx, '#f0c25a', [1.72, 1.4], 0.09, 0.09);
  wash(ctx, [3.36, 0.82, 0.86, 0.46], '#15717a', '#6fd8d2');
  ctx.strokeStyle = '#1b1214';
  ctx.lineWidth = 0.04;
  ctx.strokeRect(3.36, 0.82, 0.86, 0.46);
  for (let i = 0; i < 6; i++)
    oval(ctx, i % 2 ? '#ff9a2e' : '#ff5a22', [3.46 + rng() * 0.66, 0.92 + rng() * 0.28], 0.045, 0.02);
  const people = [...CROWD.keys()].sort((a, b) => ((a * 7) % 12) - ((b * 7) % 12));
  [0.95, 2.66, 4.4].forEach((x, i) => {
    const y = i % 2 ? 0.3 : 0.2;
    lamp(ctx, x, 1.62);
    for (const side of [-1, 1]) {
      const look = CROWD[people[(i * 2 + (side > 0 ? 1 : 0)) % people.length]];
      sitter(ctx, look, [x + side * 0.36, y + 0.5], -side * (0.3 + rng() * 0.4), y);
    }
    table(ctx, x, y, 0.68);
  });
};

function duck(ctx: Ctx, x: number, top: number, colour: string) {
  line(ctx, '#8f9598', 0.012, [
    [x, top + 0.12],
    [x, top],
  ]);
  line(ctx, colour, 0.05, [
    [x, top],
    [x + 0.01, top - 0.24],
  ]);
  ctx.fillStyle = shaded(ctx, colour, [x - 0.12, top - 0.4], [x + 0.12, top - 0.4], 1.35, 0.55);
  ctx.beginPath();
  ctx.ellipse(x, top - 0.45, 0.115, 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1])
    line(ctx, colour, 0.034, [
      [x + side * 0.05, top - 0.62],
      [x + side * 0.075, top - 0.8],
    ]);
  oval(ctx, 'rgba(255, 226, 170, 0.6)', [x - 0.045, top - 0.38], 0.02, 0.1, 0.1);
}

const COOK: Look = {
  skin: '#d59c78',
  hair: '#1a1210',
  cut: 'crop',
  garment: 'apron',
  cloth: '#e8e2d4',
  under: '#e8e2d4',
  accent: '#f4efe4',
};

const roasts: Picture = (ctx) => {
  const { wide, high } = PAINTED;
  wash(ctx, [0, 0, wide, high], '#b57f45', '#ffe2a4');
  ctx.strokeStyle = 'rgba(120, 74, 36, 0.35)';
  ctx.lineWidth = 0.01;
  for (let x = 0; x < wide; x += 0.24) ctx.strokeRect(x, 0.3, 0.24, high);
  for (let y = 0.3; y < high; y += 0.24) ctx.strokeRect(0, y, wide, 0.24);
  for (const x of [1.45, 3.95]) {
    torso(ctx, [x, 0.96], COOK);
    face(ctx, [x, 0.96 + NECK], COOK, x < 2 ? 0.5 : -0.4);
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.roundRect(x - 0.1, 1.21, 0.2, 0.17, 0.05);
    ctx.fill();
    for (const side of [-1, 1])
      arm(ctx, COOK, [
        [x + side * 0.19, 0.85],
        [x + side * 0.29, 0.62],
        [x + side * 0.12, 0.5],
      ]);
  }
  wash(ctx, [0, 0, wide, 0.34], '#6f7578', '#c9ced0');
  ctx.fillStyle = '#eef1f1';
  ctx.fillRect(0, 0.33, wide, 0.035);
  for (const [x, colour] of [
    [0.5, '#a8431a'],
    [1.45, '#c98a3a'],
    [2.6, '#8a2a14'],
    [3.95, '#b5702c'],
    [4.8, '#a8431a'],
  ] as const) {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(x - 0.3, 0.36, 0.6, 0.05);
    oval(ctx, colour, [x, 0.46], 0.22, 0.07);
    oval(ctx, 'rgba(255, 230, 180, 0.55)', [x - 0.05, 0.485], 0.1, 0.02);
  }
  line(ctx, '#aeb4b6', 0.03, [
    [0, 2.02],
    [wide, 2.02],
  ]);
  const skins = ['#9a3d14', '#7c2a10', '#c07a30', '#8a3216'];
  for (let i = 0; i * 0.33 + 0.2 < wide; i++) {
    const x = 0.2 + i * 0.33;
    if (i % 5 !== 3) duck(ctx, x, 1.92, skins[(i * 3) % 4]);
    else
      for (const dx of [-0.05, 0.05])
        line(ctx, '#8a1c14', 0.06, [
          [x + dx, 1.9],
          [x + dx, 1.34],
        ]);
  }
};

const LABELS = ['#b3261e', '#1f5a4a', '#e2a83e', '#2f4a86', '#d8d0bc', '#7a3a1c'];

const groceries: Picture = (ctx) => {
  const { wide, high } = PAINTED;
  const rng = makeRng(71);
  wash(ctx, [0, 0, wide, high], '#5a3420', '#d8a463');
  for (let shelf = 0; shelf < 4; shelf++) {
    const y = 0.52 + shelf * 0.4;
    for (let x = 0.06; x < wide - 0.08; ) {
      const [w, tall] = [0.09 + rng() * 0.07, 0.17 + rng() * 0.14];
      const colour = LABELS[Math.floor(rng() * LABELS.length)];
      const jar = rng() > 0.55;
      ctx.fillStyle = shaded(ctx, jar ? '#c9a24e' : colour, [x, y], [x + w, y], 1.25, 0.6);
      ctx.beginPath();
      ctx.roundRect(x, y, w, tall, jar ? 0.03 : 0.008);
      ctx.fill();
      ctx.fillStyle = jar ? colour : '#f3e6c8';
      ctx.fillRect(x + w * 0.14, y + tall * 0.25, w * 0.72, tall * 0.4);
      ctx.fillStyle = jar ? '#7a1a14' : 'rgba(60, 30, 20, 0.6)';
      ctx.fillRect(x + (jar ? 0 : w * 0.3), jar ? y + tall - 0.02 : y + tall * 0.4, jar ? w : w * 0.4, 0.02);
      x += w + 0.015;
    }
    ctx.fillStyle = '#4a2a18';
    ctx.fillRect(0, y - 0.05, wide, 0.05);
    ctx.fillStyle = 'rgba(255, 224, 160, 0.5)';
    ctx.fillRect(0, y - 0.008, wide, 0.01);
  }
  for (const [x, who, turn] of [
    [1.15, 3, 0.5],
    [3.75, 0, -0.5],
  ] as const) {
    const look = CROWD[who];
    torso(ctx, [x, 0.86], look, { turn });
    face(ctx, [x + turn * 0.008, 0.86 + NECK], look, turn);
  }
  wash(ctx, [0, 0, wide, 0.3], '#4a2616', '#8a4a26');
  for (let i = 0; i < 9; i++) {
    const x = 0.32 + i * 0.585;
    ctx.fillStyle = shaded(ctx, '#a97c46', [x - 0.24, 0], [x + 0.24, 0]);
    ctx.fillRect(x - 0.24, 0, 0.48, 0.26);
    const fruit = ['#e2702a', '#5d8a2e', '#d9c24a', '#c2331f', '#e9e2cc'][i % 5];
    for (let k = 0; k < 9; k++)
      oval(
        ctx,
        shaded(ctx, fruit, [x - 0.2, 0.36], [x + 0.2, 0.2]),
        [x - 0.18 + (k % 5) * 0.09, 0.28 + Math.floor(k / 5) * 0.07],
        0.05,
        0.05
      );
  }
  for (const x of [0.9, 2.66, 4.4]) lamp(ctx, x, 1.86, 0.18);
};

/** Its wood is grey, for the colour of the shop to go over it. */
const door: Painter = (ctx, glow, w, h) => {
  const wood = ctx.createLinearGradient(0, 0, w, 0);
  wood.addColorStop(0, '#8d8d8d');
  wood.addColorStop(0.5, '#e6e6e6');
  wood.addColorStop(1, '#a9a9a9');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(w * 0.12, h * 0.17, w * 0.76, h * 0.9);
  ctx.strokeRect(w * 0.25, h * 0.79, w * 0.5, h * 0.14);
  for (const [x, y, pw, ph] of [
    [0.07, 0.03, 0.86, 0.11],
    [0.23, 0.23, 0.54, 0.3],
    [0.23, 0.57, 0.54, 0.17],
  ]) {
    ctx.fillStyle = '#2b1a10';
    ctx.fillRect(x * w - 2, y * h - 2, pw * w + 4, ph * h + 4);
    const room = glow.createLinearGradient(0, y * h, 0, (y + ph) * h);
    room.addColorStop(0, '#ffdf9e');
    room.addColorStop(1, '#a8652c');
    glow.fillStyle = room;
    glow.fillRect(x * w, y * h, pw * w, ph * h);
  }
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(w * 0.79, h * 0.5, w * 0.035, h * 0.16);
};

export interface PaintedShops {
  tables: UvRect;
  roast: UvRect;
  shelves: UvRect;
  door: UvRect;
}

export function paintedShops(atlas: StreetAtlas): PaintedShops {
  const { wide, high, door: size } = PAINTED;
  const window = (name: string, picture: Picture) =>
    atlas.cell(name, Math.round(wide * SCALE), Math.round(high * SCALE), inMetres(wide, high, picture));
  return {
    tables: window('shop tables', diners),
    roast: window('shop roasts', roasts),
    shelves: window('shop groceries', groceries),
    door: atlas.cell('shop door', Math.round(size[0] * 84), Math.round(size[1] * 84), door),
  };
}
