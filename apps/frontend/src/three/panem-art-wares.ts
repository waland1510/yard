import type { Ctx, Painter } from './street-atlas';

export type Trade =
  | 'wigs'
  | 'lashes'
  | 'capes'
  | 'cakes'
  | 'gifts'
  | 'souvenirs'
  | 'gems'
  | 'mutts'
  | 'stew'
  | 'roses'
  | 'odds'
  | 'heels';

const LOUD = ['#e0407e', '#2fb4a8', '#7a4fc4', '#f0a832', '#e4e8ea', '#e8502e', '#5fb04a'];
const SKIN = ['#e9c09a', '#b9825a', '#8a5a3e', '#f0d2b4'];

type Ware = (ctx: Ctx, x: number, s: number, i: number) => void;

const dot = (ctx: Ctx, x: number, y: number, rx: number, ry = rx) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
};
const path = (ctx: Ctx, points: readonly (readonly [number, number])[]) => {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.fill();
};

const WARES: Record<Trade, Ware> = {
  wigs: (ctx, x, s, i) => {
    ctx.fillStyle = '#d2a03c';
    ctx.fillRect(x - s * 0.03, -s * 0.18, s * 0.06, s * 0.18);
    ctx.fillStyle = SKIN[i % 4];
    dot(ctx, x, -s * 0.32, s * 0.12, s * 0.16);
    ctx.fillStyle = LOUD[(i * 3) % 7];
    for (const [dx, y, r] of [
      [-0.12, 0.44, 0.12],
      [0.12, 0.44, 0.12],
      [0, 0.52, 0.16],
      [0.06, 0.66, 0.13],
      [-0.05, 0.76, 0.1],
      [0.03, 0.86, 0.07],
    ])
      dot(ctx, x + dx * s, -y * s, r * s);
  },
  lashes: (ctx, x, s, i) => {
    ctx.fillStyle = '#fdf4e8';
    dot(ctx, x, -s * 0.36, s * 0.3, s * 0.15);
    ctx.fillStyle = LOUD[(i * 2 + 1) % 7];
    dot(ctx, x, -s * 0.36, s * 0.13);
    ctx.fillStyle = '#16181d';
    dot(ctx, x, -s * 0.36, s * 0.06);
    ctx.strokeStyle = i % 2 ? '#16181d' : LOUD[i % 7];
    ctx.lineWidth = s * 0.03;
    for (let k = -4; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.07, -s * (0.5 - Math.abs(k) * 0.02));
      ctx.quadraticCurveTo(x + k * s * 0.09, -s * 0.7, x + k * s * 0.12, -s * (0.86 - Math.abs(k) * 0.04));
      ctx.stroke();
    }
  },
  capes: (ctx, x, s, i) => {
    ctx.fillStyle = '#d2a03c';
    dot(ctx, x, -s * 0.94, s * 0.05);
    ctx.fillStyle = ['#b3261f', '#1c1b1e', '#4c2f7f'][i % 3];
    path(ctx, [
      [x - s * 0.1, -s * 0.86],
      [x + s * 0.1, -s * 0.86],
      [x + s * 0.32, 0],
      [x - s * 0.32, 0],
    ]);
    for (const [ink, tall] of [
      ['#f0560f', 0.42],
      ['#ffb53a', 0.24],
    ] as const) {
      ctx.fillStyle = ink;
      for (let k = -2; k <= 2; k++)
        path(ctx, [
          [x + (k - 0.5) * s * 0.13, 0],
          [x + k * s * 0.12, -s * tall * (k % 2 ? 0.7 : 1)],
          [x + (k + 0.5) * s * 0.13, 0],
        ]);
    }
  },
  cakes: (ctx, x, s, i) => {
    const icing = ['#f7c8d8', '#e9f2ee', '#cbb8ee', '#ffe4a8'][i % 4];
    for (let k = 0; k < 4; k++) {
      const wide = s * (0.34 - k * 0.075);
      ctx.fillStyle = icing;
      ctx.fillRect(x - wide, -s * (0.12 + (k + 1) * 0.18), wide * 2, s * 0.18);
      ctx.fillStyle = k % 2 ? '#d2a03c' : '#ffffff';
      for (let j = 0; j < 7 - k; j++)
        dot(ctx, x - wide + (j + 0.5) * ((wide * 2) / (7 - k)), -s * (0.13 + k * 0.18), s * 0.028);
    }
    ctx.fillStyle = '#d2a03c';
    ctx.fillRect(x - s * 0.4, -s * 0.12, s * 0.8, s * 0.04);
    ctx.fillRect(x - s * 0.04, -s * 0.1, s * 0.08, s * 0.1);
    dot(ctx, x, -s * 0.9, s * 0.06);
  },
  gifts: (ctx, x, s, i) => {
    ctx.fillStyle = '#e8eef0';
    ctx.beginPath();
    ctx.arc(x, -s * 0.62, s * 0.32, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#c4ccd2';
    ctx.lineWidth = s * 0.015;
    for (const k of [-1, -0.4, 0.4, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.3, -s * 0.62);
      ctx.lineTo(x, -s * 0.24);
      ctx.stroke();
    }
    ctx.fillStyle = LOUD[(i * 2) % 7];
    ctx.fillRect(x - s * 0.13, -s * 0.25, s * 0.26, s * 0.25);
    ctx.fillStyle = '#f0c667';
    ctx.fillRect(x - s * 0.02, -s * 0.25, s * 0.04, s * 0.25);
  },
  souvenirs: (ctx, x, s, i) => {
    if (i % 2) {
      ctx.fillStyle = '#f7f3ea';
      ctx.fillRect(x - s * 0.18, -s * 0.36, s * 0.36, s * 0.36);
      ctx.fillStyle = '#b3261f';
      dot(ctx, x, -s * 0.18, s * 0.1);
      return;
    }
    ctx.strokeStyle = '#e0ae48';
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.arc(x, -s * 0.56, s * 0.25, -1.1, Math.PI + 1.1);
    ctx.stroke();
    ctx.fillStyle = '#e0ae48';
    for (let k = 0; k < 9; k++) {
      const turn = -0.9 + k * 0.62;
      dot(ctx, x + Math.cos(turn) * s * 0.27, -s * 0.56 + Math.sin(turn) * s * 0.27, s * 0.07, s * 0.04);
    }
    ctx.fillRect(x - s * 0.17, -s * 0.12, s * 0.34, s * 0.12);
    ctx.fillRect(x - s * 0.03, -s * 0.3, s * 0.06, s * 0.2);
  },
  gems: (ctx, x, s, i) => {
    ctx.fillStyle = '#23242b';
    ctx.fillRect(x - s * 0.2, -s * 0.2, s * 0.4, s * 0.2);
    const ink = LOUD[(i * 3 + 1) % 7];
    ctx.fillStyle = ink;
    path(ctx, [
      [x - s * 0.24, -s * 0.52],
      [x - s * 0.13, -s * 0.68],
      [x + s * 0.13, -s * 0.68],
      [x + s * 0.24, -s * 0.52],
      [x, -s * 0.22],
    ]);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    path(ctx, [
      [x - s * 0.13, -s * 0.68],
      [x, -s * 0.52],
      [x - s * 0.24, -s * 0.52],
    ]);
    path(ctx, [
      [x + s * 0.13, -s * 0.68],
      [x, -s * 0.52],
      [x, -s * 0.66],
    ]);
  },
  mutts: (ctx, x, s, i) => {
    const fur = LOUD[(i * 2 + 2) % 7];
    ctx.fillStyle = fur;
    for (const [dx, y, r] of [
      [-0.2, 0.32, 0.13],
      [0.02, 0.34, 0.14],
      [0.24, 0.62, 0.15],
      [-0.34, 0.46, 0.07],
    ])
      dot(ctx, x + dx * s, -y * s, r * s);
    for (const leg of [-0.22, -0.1, 0.06, 0.16]) {
      ctx.fillRect(x + leg * s, -s * 0.26, s * 0.045, s * 0.26);
      dot(ctx, x + leg * s + s * 0.02, -s * 0.06, s * 0.05);
    }
    ctx.fillStyle = SKIN[3];
    dot(ctx, x + s * 0.35, -s * 0.57, s * 0.09, s * 0.05);
    ctx.fillStyle = '#16181d';
    dot(ctx, x + s * 0.27, -s * 0.64, s * 0.02);
    dot(ctx, x + s * 0.43, -s * 0.58, s * 0.022);
  },
  stew: (ctx, x, s, i) => {
    ctx.fillStyle = i % 2 ? '#3a3436' : '#6a4a30';
    ctx.beginPath();
    ctx.arc(x, -s * 0.34, s * 0.3, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(x - s * 0.33, -s * 0.38, s * 0.66, s * 0.06);
    ctx.fillStyle = '#b4602c';
    dot(ctx, x, -s * 0.38, s * 0.27, s * 0.05);
    ctx.strokeStyle = 'rgba(255, 246, 224, 0.75)';
    ctx.lineWidth = s * 0.035;
    for (const k of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.13, -s * 0.46);
      ctx.bezierCurveTo(
        x + (k + 0.7) * s * 0.13,
        -s * 0.6,
        x + (k - 0.7) * s * 0.13,
        -s * 0.7,
        x + k * s * 0.13,
        -s * 0.86
      );
      ctx.stroke();
    }
  },
  roses: (ctx, x, s, i) => {
    ctx.fillStyle = '#23242b';
    path(ctx, [
      [x - s * 0.1, -s * 0.34],
      [x + s * 0.1, -s * 0.34],
      [x + s * 0.06, 0],
      [x - s * 0.06, 0],
    ]);
    ctx.fillStyle = '#4d6b3c';
    dot(ctx, x, -s * 0.52, s * 0.28, s * 0.2);
    for (let k = 0; k < 11; k++) {
      const [dx, dy] = [
        Math.cos(k * 2.4 + i) * 0.23 * Math.sqrt(k / 10),
        Math.sin(k * 2.4 + i) * 0.2 * Math.sqrt(k / 10),
      ];
      ctx.fillStyle = '#fbf8f0';
      dot(ctx, x + dx * s, -s * (0.58 + dy), s * 0.075);
      ctx.fillStyle = '#d8cdb8';
      dot(ctx, x + dx * s, -s * (0.58 + dy), s * 0.03);
    }
  },
  odds: (ctx, x, s, i) => {
    ctx.fillStyle = ['#0f4a52', '#3a1f5c', '#5a1f1c'][i % 3];
    ctx.fillRect(x - s * 0.36, -s * 0.86, s * 0.72, s * 0.8);
    ctx.fillStyle = '#6ff0e6';
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(x - s * 0.3, -s * (0.72 - k * 0.16), s * (0.24 + ((i + k) % 3) * 0.06), s * 0.05);
      ctx.fillStyle = k % 2 ? '#ffd27a' : '#6ff0e6';
      ctx.fillRect(x + s * 0.17, -s * (0.72 - k * 0.16), s * 0.13, s * 0.05);
    }
  },
  heels: (ctx, x, s, i) => {
    for (const side of [-1, 1]) {
      ctx.fillStyle = LOUD[(i * 2 + 3) % 7];
      const at = x + side * s * 0.17;
      path(ctx, [
        [at - s * 0.14, 0],
        [at - s * 0.17, -s * 0.62],
        [at - s * 0.06, -s * 0.6],
        [at + s * 0.06, -s * 0.26],
        [at + s * 0.17, -s * 0.2],
        [at + s * 0.17, 0],
        [at + s * 0.03, 0],
        [at + s * 0.02, -s * 0.14],
        [at - s * 0.1, -s * 0.42],
        [at - s * 0.12, 0],
      ]);
    }
  },
};

export function vitrine(trade: Trade, wall: string): Painter {
  return (ctx, glow, w, h) => {
    for (const target of [ctx, glow]) {
      const room = target.createRadialGradient(w * 0.5, h * 0.12, 8, w * 0.5, h * 0.4, w * 0.62);
      room.addColorStop(0, '#fff6dc');
      room.addColorStop(0.42, wall);
      room.addColorStop(1, target === ctx ? '#33241c' : '#150d0a');
      target.fillStyle = room;
      target.fillRect(0, 0, w, h);
      for (const [y, size, count, first] of [
        [0.45, 0.36, 7, 0],
        [0.97, 0.48, 5, 3],
      ] as const) {
        for (let i = 0; i < count; i++) {
          target.save();
          target.translate(0, h * y);
          WARES[trade](target, ((i + 0.5) * w) / count, h * size, i + first);
          target.restore();
        }
        target.fillStyle = target === ctx ? '#1a1b20' : '#000';
        target.fillRect(0, h * y, w, 8);
        target.fillStyle = '#d2a03c';
        target.fillRect(0, h * y, w, 2);
      }
      target.fillStyle = '#fffbe8';
      for (let i = 0; i < 9; i++) dot(target, ((i + 0.5) * w) / 9, 7, 5, 3);
    }
    ctx.fillStyle = 'rgba(220, 244, 246, 0.09)';
    path(ctx, [
      [w * 0.1, h],
      [w * 0.34, 0],
      [w * 0.52, 0],
      [w * 0.28, h],
    ]);
  };
}
