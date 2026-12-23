import type { Ctx, Painter } from './street-atlas';
import { lettering } from './street-shops';

const blob = (ctx: Ctx, colour: string, x: number, y: number, rx: number, ry: number, turn = 0) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
};

const shape = (ctx: Ctx, colour: string, points: readonly (readonly [number, number])[]) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.fill();
};

const fox: Painter = (ctx, _, w) => {
  const s = w / 500;
  ctx.scale(s, s);
  ctx.fillStyle = '#1f8f96';
  ctx.fillRect(0, 0, 500, 500);
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(250, 300);
    ctx.rotate((i * Math.PI) / 6);
    ctx.fillStyle = '#26a6a6';
    ctx.fillRect(-22, -480, 44, 480);
    ctx.restore();
  }
  shape(ctx, '#3a2f4a', [
    [60, 500],
    [130, 396],
    [250, 440],
    [370, 396],
    [440, 500],
  ]);
  shape(ctx, '#f6e7c8', [
    [190, 412],
    [250, 500],
    [310, 412],
  ]);
  shape(ctx, '#c8372f', [
    [232, 440],
    [268, 440],
    [278, 500],
    [222, 500],
  ]);
  shape(ctx, '#d9622b', [
    [96, 250],
    [92, 96],
    [196, 180],
  ]);
  shape(ctx, '#d9622b', [
    [404, 250],
    [408, 96],
    [304, 180],
  ]);
  shape(ctx, '#3a2029', [
    [116, 210],
    [112, 134],
    [168, 182],
  ]);
  shape(ctx, '#3a2029', [
    [384, 210],
    [388, 134],
    [332, 182],
  ]);
  shape(ctx, '#ee7a34', [
    [84, 252],
    [150, 176],
    [350, 176],
    [416, 252],
    [296, 408],
    [250, 432],
    [204, 408],
  ]);
  shape(ctx, '#fff3dc', [
    [84, 252],
    [190, 292],
    [250, 432],
    [204, 408],
  ]);
  shape(ctx, '#fff3dc', [
    [416, 252],
    [310, 292],
    [250, 432],
    [296, 408],
  ]);
  blob(ctx, '#241a26', 250, 410, 26, 19);
  blob(ctx, '#ffd44a', 180, 268, 24, 18);
  blob(ctx, '#1b1420', 184, 268, 8, 16);
  ctx.strokeStyle = '#1b1420';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(322, 258, 24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  blob(ctx, '#6b4a35', 250, 172, 190, 27);
  shape(ctx, '#7f5a40', [
    [140, 168],
    [160, 70],
    [226, 48],
    [250, 62],
    [274, 48],
    [340, 70],
    [360, 168],
  ]);
  ctx.fillStyle = '#c8372f';
  ctx.fillRect(144, 136, 212, 26);
};

const TICKETS = ['#f2b632', '#3a9a5c', '#d8433a', '#1d1a22', '#f7f0e0'];

const octopus: Painter = (ctx, _, w) => {
  const s = w / 500;
  ctx.scale(s, s);
  ctx.fillStyle = '#f3a548';
  ctx.fillRect(0, 0, 500, 500);
  for (let i = 0; i < 40; i++) blob(ctx, '#f7bb68', (i * 137) % 500, (i * 89) % 500, 11, 11);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const k = i % 4;
    const [ex, ey] = [250 + side * (90 + k * 44), 470 - k * 104];
    ctx.strokeStyle = '#7d3f8c';
    ctx.lineWidth = 34 - k * 3;
    ctx.beginPath();
    ctx.moveTo(250 + side * 50, 290);
    ctx.bezierCurveTo(250 + side * 120, 420 - k * 40, 250 + side * (190 + k * 10), 440 - k * 30, ex, ey);
    ctx.stroke();
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(side * (0.3 + k * 0.2));
    ctx.fillStyle = TICKETS[i % 5];
    ctx.fillRect(-34, -22, 68, 44);
    ctx.fillStyle = i % 5 === 3 ? '#fff' : '#1d1a22';
    lettering(ctx, ['TAXI', 'BUS', 'TUBE', 'X', 'X2'][i % 5], 0, 2, 56, 24, 'Helvetica, sans-serif');
    ctx.restore();
  }
  blob(ctx, '#9250a2', 250, 210, 116, 134);
  for (const side of [-1, 1]) {
    blob(ctx, '#fff6e2', 250 + side * 46, 236, 32, 38);
    blob(ctx, '#1b1420', 250 + side * 40, 242, 14, 22);
    blob(ctx, '#ffffff', 250 + side * 36, 232, 5, 6);
  }
  ctx.strokeStyle = '#1b1420';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(250, 280, 26, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  blob(ctx, '#241c28', 250, 104, 104, 15);
  ctx.fillRect(196, 24, 108, 80);
  blob(ctx, '#241c28', 250, 28, 54, 26);
  ctx.fillStyle = '#f2b632';
  ctx.fillRect(196, 82, 108, 14);
};

const missing: Painter = (ctx, _, w) => {
  const s = w / 500;
  ctx.scale(s, s);
  const bands = ['#ef5b4c', '#f58a4b', '#f8bd55', '#7cc0a4', '#3f86a8', '#4a4a86'];
  bands.forEach((colour, i) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(250, 500, 560 - i * 78, 0, Math.PI * 2);
    ctx.fill();
  });
  blob(ctx, '#1d1826', 250, 520, 176, 190);
  blob(ctx, '#1d1826', 250, 268, 74, 88);
  blob(ctx, '#1d1826', 250, 212, 148, 19);
  shape(ctx, '#1d1826', [
    [178, 212],
    [190, 118],
    [310, 118],
    [322, 212],
  ]);
  ctx.fillStyle = '#ef5b4c';
  ctx.fillRect(182, 184, 136, 18);
  for (const side of [-1, 1]) blob(ctx, '#fff6e2', 250 + side * 28, 262, 13, 8);
  shape(ctx, '#2b2438', [
    [176, 372],
    [214, 316],
    [250, 372],
    [214, 420],
  ]);
  shape(ctx, '#2b2438', [
    [324, 372],
    [286, 316],
    [250, 372],
    [286, 420],
  ]);
  ctx.fillStyle = '#fff6e2';
  lettering(ctx, 'WHERE IS X?', 250, 66, 430, 84, 'Futura, "Trebuchet MS", sans-serif');
};

export const MURALS: readonly Painter[] = [fox, octopus, missing];
