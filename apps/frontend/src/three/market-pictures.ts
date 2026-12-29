import { CROWD, face, line, NECK, oval, torso } from './painted-people';
import type { PiazzaShop } from './piazza-shops';
import { write } from './stock-art';
import type { Ctx, Painter } from './street-atlas';
import { shopfront } from './street-shops';
import { inMetres, type Picture, sitter, wash } from './window-scenes';

const FASCIA = 0.2;

export function windowAndDoor({ goods, paint }: PiazzaShop, mirrored: boolean): Painter {
  const whole = shopfront({ name: '', goods, paint, letters: '#b08a48' }, true, mirrored);
  return (ctx, glow, w, h) => {
    const full = h / (1 - FASCIA);
    for (const layer of [ctx, glow]) {
      layer.save();
      layer.translate(0, h - full);
    }
    whole(ctx, glow, w, full);
    for (const layer of [ctx, glow]) layer.restore();
    dim(ctx, w, h, 0.3);
  };
}

/** Without it, a blue light that drives past would fill the whole window. */
function dim(ctx: Ctx, w: number, h: number, dark = 0.5) {
  ctx.fillStyle = `rgba(12, 8, 10, ${dark})`;
  ctx.fillRect(0, 0, w, h);
}

const CAFE = { wide: 5.24, high: 2.72, door: [1.8, 3.44], sill: 0.7, top: 2.64 } as const;
const JOINERY = '#24524a';

const cafeRoom: Picture = (ctx) => {
  const { wide, high } = CAFE;
  wash(ctx, [0, 1.05, wide, high - 1.05], '#e8bd78', '#fff0c8');
  wash(ctx, [0, 0, wide, 1.05], '#5a2f1a', '#99582f');
  ctx.fillStyle = '#22302c';
  ctx.fillRect(1.94, 1.28, 0.58, 0.8);
  write(ctx, 'Today', [2.23, 1.96], 0.15, '#f4ead4');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(244, 234, 212, .75)';
    ctx.fillRect(2 + (i % 2) * 0.02, 1.38 + i * 0.12, 0.28 - (i % 3) * 0.04, 0.03);
    ctx.fillRect(2.38, 1.38 + i * 0.12, 0.08, 0.03);
  }
  for (const [from, to] of [
    [0.1, 1.7],
    [3.54, 5.14],
  ]) {
    ctx.fillStyle = '#6b3f24';
    ctx.fillRect(from, 1.72, to - from, 0.035);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = ['#b8382e', '#f6f1e6', '#3f6f8c', '#e0a83a'][(i * 3) % 4];
      ctx.fillRect(from + 0.08 + i * 0.17, 1.755, 0.09, 0.09 + (i % 3) * 0.03);
    }
  }
  for (const x of [0.9, 2.62, 4.34]) {
    line(ctx, '#2a1a14', 0.014, [
      [x, high],
      [x, 2.42],
    ]);
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.ellipse(x, 2.34, 0.2, 0.11, 0, 0, Math.PI);
    ctx.fill();
  }
  const barista = CROWD[6];
  torso(ctx, [3.03, 1.3], barista);
  face(ctx, [3.03, 1.3 + NECK], barista, -0.2);
  for (const [x, first, second] of [
    [0.9, 1, 7],
    [4.34, 4, 2],
  ] as const) {
    sitter(ctx, CROWD[first], [x - 0.36, 1.26], 0.6, 0.84);
    sitter(ctx, CROWD[second], [x + 0.36, 1.26], -0.6, 0.84);
    ctx.fillStyle = '#4a2a1c';
    ctx.fillRect(x - 0.03, 0.6, 0.06, 0.24);
    oval(ctx, '#f0e6d2', [x, 0.84], 0.4, 0.045);
    for (const dx of [-0.16, 0.14]) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + dx - 0.04, 0.85, 0.08, 0.075);
    }
  }
};

export const cafeFront: Painter = (ctx, glow, w, h) => {
  const { wide, high, door, sill, top } = CAFE;
  inMetres(wide, high, cafeRoom, 0.8)(ctx, glow, w, h);
  dim(ctx, w, h);
  const [left, right] = door;
  const middle = (left + right) / 2;
  for (const [layer, wood, deep, brass] of [
    [ctx, JOINERY, '#1c4039', '#c79a4a'],
    [glow, '#000', '#000', '#000'],
  ] as const) {
    layer.save();
    layer.translate(0, h);
    layer.scale(w / wide, -h / high);
    layer.fillStyle = wood;
    layer.fillRect(0, 0, wide, 0.06);
    layer.fillRect(0, top, wide, high - top);
    layer.fillRect(0, 2.13, wide, 0.07);
    for (const [from, to] of [
      [0, left],
      [right, wide],
    ]) {
      layer.fillStyle = wood;
      layer.fillRect(from, 0, to - from, sill);
      layer.fillRect((from + to) / 2 - 0.02, sill, 0.04, top - sill);
      layer.fillStyle = deep;
      for (const share of [0.25, 0.75]) layer.fillRect(from + (to - from) * share - 0.38, 0.17, 0.76, 0.38);
    }
    layer.fillStyle = wood;
    layer.fillRect(left, 0, right - left, 0.9);
    for (const x of [0, left, middle, right, wide]) layer.fillRect(x - 0.05, 0, 0.1, high);
    for (const side of [-1, 1]) {
      layer.fillStyle = deep;
      layer.fillRect(middle + side * 0.41 - 0.27, 0.24, 0.54, 0.5);
      layer.fillStyle = brass;
      layer.fillRect(middle + side * 0.41 - 0.34, 0.06, 0.68, 0.13);
      layer.fillRect(middle + side * 0.13 - 0.013, 0.86, 0.026, 0.27);
    }
    layer.restore();
  }
};

export const upperWindow: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    const room = layer.createLinearGradient(0, 0, 0, h);
    room.addColorStop(0, '#ffdf9c');
    room.addColorStop(1, '#a8602e');
    layer.fillStyle = room;
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = layer === glow ? '#4a1c14' : '#8a3a2c';
    for (const [x, to] of [
      [0, 0.24],
      [w, 0.76],
    ]) {
      layer.beginPath();
      layer.moveTo(x, 0);
      layer.quadraticCurveTo(to * w, h * 0.5, x + (to * w - x) * 0.55, h);
      layer.lineTo(x, h);
      layer.fill();
    }
  }
  ctx.fillStyle = '#d8cbb0';
  glow.fillStyle = '#000';
  for (const layer of [ctx, glow]) {
    for (const x of [0, 0.31, 0.64, 0.95]) layer.fillRect(x * w, 0, w * 0.05, h);
    for (const y of [0, 0.23, 0.47, 0.72, 0.95]) layer.fillRect(0, y * h, w, h * 0.05);
  }
  dim(ctx, w, h);
};
