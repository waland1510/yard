import {
  area,
  arm,
  CROWD,
  face,
  hand,
  type Look,
  limb,
  line,
  NECK,
  nape,
  oval,
  profile,
  type Spot,
  shaded,
  tone,
  torso,
} from './painted-people';
import type { Ctx } from './street-atlas';

const SEAT = 0.44;
const COLLAR = SEAT + 0.56;
const BACK_TOP = 1.02;
const TROUSERS = ['#23262f', '#3b3028', '#2d3a33', '#4a3a36'];
const CHROME = '#c4c8cc';

const round = (ctx: Ctx, fill: string | CanvasGradient, x: number, y: number, w: number, h: number, r: number) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

function tube(ctx: Ctx, points: readonly Spot[], width: number, metal = CHROME) {
  line(ctx, tone(metal, 0.45), width, points);
  line(
    ctx,
    tone(metal, 1.25),
    width * 0.34,
    points.map(([x, y]) => [x - width * 0.12, y + width * 0.18])
  );
}

function moquette(ctx: Ctx, cloth: string, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 0.04);
  ctx.clip();
  ctx.fillStyle = shaded(ctx, cloth, [x, y + h], [x + w * 0.4, y], 1.12, 0.62);
  ctx.fillRect(x, y, w, h);
  const pitch = 0.088;
  for (let row = 0; row * pitch * 0.72 < h + pitch; row++)
    for (let k = 0; k * pitch < w + pitch; k++) {
      const [cx, cy] = [x + (k + (row % 2) / 2) * pitch, y + row * pitch * 0.72];
      area(ctx, tone(cloth, (row + k) % 3 ? 1.24 : 0.6, 0.8), [
        [cx - 0.022, cy],
        [cx, cy + 0.026],
        [cx + 0.022, cy],
        [cx, cy - 0.026],
      ]);
      area(ctx, (row + k) % 3 ? 'rgba(236, 200, 128, 0.62)' : 'rgba(20, 26, 40, 0.6)', [
        [cx - 0.009, cy],
        [cx, cy + 0.011],
        [cx + 0.009, cy],
        [cx, cy - 0.011],
      ]);
    }
  ctx.restore();
}

export function seatFromSide(ctx: Ctx, cloth: string, x: number): void {
  tube(
    ctx,
    [
      [x - 0.2, 0],
      [x - 0.2, 0.3],
    ],
    0.034
  );
  tube(
    ctx,
    [
      [x + 0.16, 0],
      [x + 0.16, 0.3],
    ],
    0.034
  );
  round(ctx, tone(cloth, 0.42), x - 0.27, 0.28, 0.52, 0.06, 0.02);
  round(ctx, shaded(ctx, cloth, [x, 0.46], [x, 0.32], 1.2, 0.6), x - 0.25, 0.33, 0.52, 0.12, 0.045);
  ctx.save();
  ctx.translate(x - 0.23, 0.36);
  ctx.rotate(0.09);
  round(ctx, shaded(ctx, cloth, [0.06, 0.6], [-0.08, 0.1], 1.18, 0.55), -0.07, 0, 0.125, BACK_TOP - 0.38, 0.045);
  line(ctx, tone(cloth, 0.45), 0.007, [
    [-0.02, 0.03],
    [-0.02, BACK_TOP - 0.42],
  ]);
  ctx.restore();
  tube(
    ctx,
    [
      [x - 0.37, BACK_TOP - 0.06],
      [x - 0.33, BACK_TOP + 0.03],
      [x - 0.25, BACK_TOP + 0.02],
    ],
    0.026
  );
}

const inSkirt = ({ garment, cut }: Look) =>
  garment === 'dress' || (garment === 'coat' && (cut === 'long' || cut === 'bob'));

type Pastime = 'paper' | 'book' | 'bag' | 'sleep' | 'gaze';
const PASTIMES: readonly Pastime[] = ['paper', 'gaze', 'book', 'bag', 'sleep', 'gaze'];

function newsprint(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = shaded(ctx, '#ddd6c4', [-w / 2, h], [w / 2, 0], 1.1, 0.8);
  ctx.fillRect(-w / 2, 0, w, h);
  ctx.fillStyle = '#2b2723';
  ctx.fillRect(-w * 0.42, h * 0.84, w * 0.84, h * 0.07);
  ctx.fillRect(-w * 0.42, h * 0.5, w * 0.36, h * 0.26);
  ctx.fillStyle = 'rgba(43, 39, 35, 0.55)';
  for (let i = 0; i < 11; i++) {
    if (i < 5) ctx.fillRect(w * 0.0, h * (0.74 - i * 0.052), w * 0.42, h * 0.018);
    ctx.fillRect(-w * 0.42, h * (0.43 - i * 0.036), w * 0.38, h * 0.015);
    ctx.fillRect(w * 0.0, h * (0.43 - i * 0.036), w * 0.4, h * 0.015);
  }
}

export function riderFromSide(ctx: Ctx, x: number, who: number): void {
  const look = CROWD[who % CROWD.length];
  const pastime = PASTIMES[(who * 5 + (who >> 2)) % PASTIMES.length];
  const skirt = inSkirt(look);
  const lap = skirt ? look.cloth : TROUSERS[who % TROUSERS.length];
  const collar: Spot = [x - 0.075, COLLAR];
  const shoe = (foot: number) => {
    limb(ctx, skirt ? '#6d5146' : lap, skirt ? 0.07 : 0.095, [
      [foot - 0.01, SEAT - 0.02],
      [foot, 0.1],
    ]);
    ctx.fillStyle = '#17120f';
    ctx.beginPath();
    ctx.ellipse(foot + 0.045, 0.045, 0.105, 0.042, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(foot - 0.055, 0, 0.05, 0.05);
  };
  shoe(x + 0.37);
  limb(ctx, darker(lap, 0.75), 0.14, [
    [x - 0.05, SEAT + 0.07],
    [x + 0.33, SEAT + 0.06],
  ]);
  arm(ctx, look, reach(x, pastime, 0.03), 0, 0.082);
  torso(ctx, collar, look, { broad: 0.15, long: 0.54, turn: 1 });
  shoe(x + 0.31);
  limb(ctx, lap, 0.15, [
    [x - 0.06, SEAT + 0.075],
    [x + 0.3, SEAT + 0.07],
  ]);
  if (pastime === 'bag') {
    round(ctx, shaded(ctx, '#6b4226', [x, 0.8], [x + 0.2, 0.54], 1.2, 0.6), x + 0.03, SEAT + 0.13, 0.27, 0.19, 0.03);
    line(ctx, '#3d2414', 0.012, [
      [x + 0.09, SEAT + 0.32],
      [x + 0.12, SEAT + 0.42],
      [x + 0.2, SEAT + 0.42],
      [x + 0.23, SEAT + 0.32],
    ]);
    oval(ctx, '#d9b25c', [x + 0.165, SEAT + 0.24], 0.014, 0.014);
  }
  const head: Spot = pastime === 'sleep' ? [x - 0.02, COLLAR + NECK - 0.035] : [x - 0.06, COLLAR + NECK];
  ctx.save();
  ctx.translate(...head);
  ctx.rotate({ paper: -0.12, book: -0.32, bag: -0.05, sleep: -0.5, gaze: 0.02 }[pastime]);
  profile(ctx, [0, 0], look);
  ctx.restore();
  if (pastime === 'paper') {
    ctx.save();
    ctx.translate(x + 0.4, SEAT + 0.22);
    ctx.rotate(0.1);
    ctx.scale(0.3, 1);
    newsprint(ctx, 0.52, 0.48);
    ctx.restore();
  } else if (pastime === 'book') {
    ctx.save();
    ctx.translate(x + 0.27, SEAT + 0.24);
    ctx.rotate(0.5);
    round(ctx, '#7d2b2b', -0.012, -0.01, 0.034, 0.21, 0.004);
    ctx.fillStyle = '#efe7d3';
    ctx.fillRect(-0.026, 0, 0.016, 0.19);
    ctx.restore();
  }
  arm(ctx, look, reach(x, pastime, 0), 0, 0.09);
}

const darker = (hex: string, by: number) => {
  const mixed = [1, 3, 5].map((at) => Math.round(Number.parseInt(hex.slice(at, at + 2), 16) * by));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
};

function reach(x: number, pastime: Pastime, off: number): readonly Spot[] {
  const shoulder: Spot = [x - 0.08 + off, COLLAR - 0.09];
  if (pastime === 'paper') return [shoulder, [x + 0.04 + off, SEAT + 0.24], [x + 0.31 + off, SEAT + 0.36 + off * 2]];
  if (pastime === 'book') return [shoulder, [x + 0.01 + off, SEAT + 0.2], [x + 0.2 + off, SEAT + 0.29]];
  if (pastime === 'sleep') return [shoulder, [x - 0.02 + off, SEAT + 0.2], [x + 0.1 + off, SEAT + 0.16]];
  return [shoulder, [x - 0.01 + off, SEAT + 0.2], [x + 0.17 + off, SEAT + (pastime === 'bag' ? 0.33 : 0.18)]];
}

function seatBack(ctx: Ctx, cloth: string, x: number, wide: number, behind: boolean) {
  const [low, tall] = [0.26, BACK_TOP - 0.26];
  round(ctx, tone(cloth, 0.38), x - wide / 2, low, wide, tall, 0.06);
  moquette(ctx, cloth, x - wide / 2 + 0.03, low + 0.05, wide - 0.06, tall - 0.09);
  if (behind) {
    round(
      ctx,
      shaded(ctx, '#5a3a24', [x, low + 0.2], [x, low], 1.2, 0.7),
      x - wide / 2 + 0.03,
      low + 0.03,
      wide - 0.06,
      0.15,
      0.02
    );
    ctx.fillStyle = '#d9b25c';
    for (const side of [-1, 1]) ctx.fillRect(x + side * (wide / 2 - 0.07) - 0.009, low + 0.096, 0.018, 0.018);
  } else {
    line(ctx, tone(cloth, 0.45), 0.012, [
      [x, low + 0.06],
      [x, BACK_TOP - 0.05],
    ]);
  }
  tube(
    ctx,
    [
      [x - wide / 2 + 0.02, BACK_TOP - 0.05],
      [x - wide / 2 + 0.05, BACK_TOP + 0.035],
      [x + wide / 2 - 0.05, BACK_TOP + 0.035],
      [x + wide / 2 - 0.02, BACK_TOP - 0.05],
    ],
    0.03
  );
  for (const side of [-1, 1])
    tube(
      ctx,
      [
        [x + side * (wide / 2 - 0.09), 0],
        [x + side * (wide / 2 - 0.09), low + 0.02],
      ],
      0.036
    );
}

export function bench(
  ctx: Ctx,
  cloth: string,
  x: number,
  wide: number,
  riders: readonly (readonly [x: number, who: number])[],
  behind: boolean
): void {
  if (!behind) {
    seatBack(ctx, cloth, x, wide, false);
    round(ctx, shaded(ctx, cloth, [x, 0.48], [x, 0.3], 1.2, 0.6), x - wide / 2, 0.3, wide, 0.17, 0.05);
  }
  for (const [at, who] of riders) {
    const look: Look = CROWD[who % CROWD.length];
    const lean = ((who * 7) % 5) * 0.008 - 0.016;
    const collar: Spot = [at + lean, COLLAR + ((who * 3) % 4) * 0.012];
    torso(ctx, collar, look, { broad: 0.185, long: 0.56, behind, turn: ((who % 3) - 1) * 0.5 });
    const head: Spot = [collar[0], collar[1] + NECK];
    if (behind) {
      nape(ctx, head, look);
      continue;
    }
    const skirt = inSkirt(look);
    const lap = skirt ? look.cloth : TROUSERS[who % TROUSERS.length];
    for (const side of [1, -1]) {
      limb(ctx, skirt ? '#6d5146' : lap, skirt ? 0.075 : 0.13, [
        [at + side * 0.075, SEAT + 0.02],
        [at + side * 0.085, 0.12],
      ]);
      oval(ctx, tone(lap, 1.12), [at + side * 0.078, SEAT + 0.04], 0.072, 0.062);
      oval(ctx, '#17120f', [at + side * 0.09, 0.045], 0.052, 0.045);
    }
    if (skirt)
      area(ctx, shaded(ctx, lap, [at - 0.15, SEAT + 0.1], [at + 0.15, 0.2], 1.12, 0.6), [
        [at - 0.13, SEAT + 0.12],
        [at + 0.13, SEAT + 0.12],
        [at + 0.175, 0.25],
        [at + 0.06, 0.225],
        [at - 0.06, 0.225],
        [at - 0.175, 0.25],
      ]);
    face(ctx, head, look, (((who * 5) % 7) - 3) * 0.16);
    if (who % 3 === 0) {
      ctx.save();
      ctx.translate(at, SEAT + 0.1);
      newsprint(ctx, 0.42, 0.4);
      ctx.restore();
      for (const side of [-1, 1]) hand(ctx, look.skin, [at + side * 0.2, SEAT + 0.27], side > 0 ? Math.PI : 0, 0.9);
    } else {
      for (const side of [-1, 1])
        arm(
          ctx,
          look,
          [
            [at + side * 0.16, COLLAR - 0.1],
            [at + side * 0.185, SEAT + 0.24],
            [at + side * 0.05, SEAT + 0.13],
          ],
          0,
          0.08
        );
    }
  }
  if (behind) seatBack(ctx, cloth, x, wide, true);
}
