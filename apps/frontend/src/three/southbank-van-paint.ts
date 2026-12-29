import type { UvRect } from './mesh-batch';
import { makeRng } from './rng';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';
import { lettering } from './street-shops';

const [CREAM, PINK, COCOA, MINT] = ['#f7ecd4', '#d9667d', '#4a2c25', '#86bfae'];
const ROUND = '"Cooper Black", "Hoefler Text", Georgia, serif';
const PLAIN = 'Futura, "Trebuchet MS", sans-serif';

const name: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = COCOA;
  lettering(ctx, 'SUNDAE DRIVER', w / 2 + 3, h * 0.54 + 3, w * 0.86, h * 0.68, ROUND);
  ctx.fillStyle = PINK;
  lettering(ctx, 'SUNDAE DRIVER', w / 2, h * 0.54, w * 0.86, h * 0.68, ROUND);
};

function ice(ctx: Ctx, x: number, y: number, size: number, kind: number) {
  if (kind % 3 === 0) {
    ctx.fillStyle = '#c98b45';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.3, y);
    ctx.lineTo(x + size * 0.3, y);
    ctx.lineTo(x, y + size * 0.8);
    ctx.fill();
    ctx.fillStyle = kind % 2 ? PINK : '#ecd9a6';
    for (const [dy, r] of [
      [0, 0.36],
      [-0.28, 0.27],
      [-0.5, 0.16],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y + dy * size, r * size, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.fillStyle = '#d8b98a';
  ctx.fillRect(x - size * 0.06, y + size * 0.4, size * 0.12, size * 0.42);
  for (const [i, tone] of (kind % 2 ? ['#e3563f', '#f0b13c', '#79a94a'] : ['#7a4632', '#7a4632', PINK]).entries()) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    if (i === 0) ctx.arc(x, y - size * 0.3, size * 0.27, Math.PI, 0);
    ctx.rect(x - size * 0.27, y - size * 0.3 + i * size * 0.25, size * 0.54, size * 0.26);
    ctx.fill();
  }
}

const menu: Painter = (ctx, _, w, h) => {
  const rng = makeRng(907);
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = MINT;
  ctx.fillRect(0, 0, w, h * 0.13);
  ctx.fillStyle = COCOA;
  lettering(ctx, 'ICES', w / 2, h * 0.07, w * 0.7, h * 0.1, ROUND);
  for (let i = 0; i < 6; i++) {
    const [x, y] = [w * (i % 2 ? 0.74 : 0.27), h * (0.27 + Math.floor(i / 2) * 0.27)];
    ice(ctx, x, y, w * 0.24, i);
    ctx.fillStyle = PINK;
    ctx.beginPath();
    ctx.arc(x + w * 0.16, y + h * 0.07, w * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    lettering(ctx, `${2 + Math.floor(rng() * 3)}`, x + w * 0.16, y + h * 0.073, w * 0.1, h * 0.05, PLAIN);
  }
};

const flank: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = PINK;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = CREAM;
  for (let i = 0; i <= 14; i++) {
    ctx.beginPath();
    ctx.arc((i / 14) * w, 0, w / 27, 0, Math.PI);
    ctx.fill();
  }
  lettering(ctx, 'WHIPS • LOLLIES • FLOATS', w / 2, h * 0.62, w * 0.9, h * 0.36, PLAIN);
};

const tail: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = MINT;
  for (const y of [0, h * 0.88]) ctx.fillRect(0, y, w, h * 0.12);
  ctx.fillStyle = COCOA;
  lettering(ctx, 'MIND THE QUEUE', w / 2, h * 0.54, w * 0.9, h * 0.62, PLAIN);
};

const cab =
  (ahead: boolean): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = '#2a3437';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a9c3cb';
    ctx.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.4);
    ctx.fillStyle = '#4e2f33';
    for (const x of ahead ? [0.27, 0.73] : [0.3]) {
      ctx.beginPath();
      ctx.ellipse(w * x, h * 0.4, w * (ahead ? 0.09 : 0.13), h * 0.14, 0, 0, Math.PI * 2);
      ctx.ellipse(w * x, h * 0.9, w * (ahead ? 0.16 : 0.24), h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#14181a';
    ctx.lineWidth = h * 0.05;
    ctx.beginPath();
    ctx.ellipse(
      w * (ahead ? 0.28 : 0.72),
      h * 0.98,
      w * (ahead ? 0.13 : 0.08),
      h * 0.34,
      ahead ? 0 : 0.4,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.fillStyle = '#1b2123';
    ctx.fillRect(0, h * 0.9, w, h * 0.1);
    if (ahead) {
      ctx.fillStyle = '#f1e7cf';
      ctx.fillRect(w * 0.88, h * 0.72, w * 0.05, h * 0.13);
    }
    ctx.fillStyle = 'rgba(214, 234, 240, 0.24)';
    ctx.beginPath();
    for (const [x, y] of [
      [0.5, 0],
      [0.86, 0],
      [0.5, 1],
      [0.14, 1],
    ])
      ctx.lineTo(w * x, h * y);
    ctx.fill();
  };

const plate: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f3f1e6';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#17191b';
  lettering(ctx, 'C0N 99E', w / 2, h * 0.55, w * 0.88, h * 0.8, PLAIN);
};

export interface VanPictures {
  name: UvRect;
  menu: UvRect;
  flank: UvRect;
  tail: UvRect;
  screen: UvRect;
  window: UvRect;
  plate: UvRect;
}

export function vanPictures(atlas: StreetAtlas): VanPictures {
  return {
    name: atlas.cell('van-name', 460, 76, name),
    menu: atlas.cell('van-menu', 130, 230, menu),
    flank: atlas.cell('van-flank', 400, 88, flank),
    tail: atlas.cell('van-tail', 260, 36, tail),
    screen: atlas.cell('van-screen', 180, 96, cab(true)),
    window: atlas.cell('van-window', 110, 84, cab(false)),
    plate: atlas.cell('van-plate', 110, 26, plate),
  };
}
