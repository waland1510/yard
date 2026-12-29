import { area, CROWD, face, limb, line, oval, type Spot, shaded, tone, torso } from './painted-people';
import { pickFrom } from './rng';
import type { Ctx } from './street-atlas';
import type { Goods } from './street-shops';

export type Stock = Goods | 'sundries' | 'finds';
type Rng = () => number;
type Paint = (ctx: Ctx, rng: Rng) => void;

export const SHELF = { wide: 1.6, tall: 0.42, board: 0.03 };
const LEFT = -SHELF.wide / 2;

const DYES = ['#a8473d', '#2f6170', '#c79a4a', '#424d78', '#6f8052', '#7a3f58', '#d8ccb0', '#33303a', '#b8693a'];
const PAPER = '#efe7d3';
const GILT = '#c9a14c';

/** `font` must be given at 40 px, which `size` then scales. */
export function write(
  ctx: Ctx,
  text: string,
  [x, y]: Spot,
  size: number,
  ink: string,
  room = Number.POSITIVE_INFINITY,
  font = '700 40px Georgia, serif'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 40, -size / 40);
  ctx.font = font;
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (room < Number.POSITIVE_INFINITY) ctx.fillText(text, 0, 0, (room / size) * 40);
  else ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function block(ctx: Ctx, colour: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = shaded(ctx, colour, [x, y + h], [x + w, y], 1.14, 0.66);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = tone(colour, 1.35, 0.7);
  ctx.fillRect(x, y + h - Math.min(0.006, h * 0.1), w, Math.min(0.006, h * 0.1));
  ctx.fillStyle = tone(colour, 0.35, 0.6);
  ctx.fillRect(x + w - 0.003, y, 0.003, h);
}

export function vessel(ctx: Ctx, colour: string, x: number, y: number, side: readonly Spot[]): void {
  const wide = Math.max(...side.map(([w]) => w));
  const skin = ctx.createLinearGradient(x - wide, 0, x + wide, 0);
  skin.addColorStop(0, tone(colour, 0.62));
  skin.addColorStop(0.28, tone(colour, 1.32));
  skin.addColorStop(0.5, tone(colour, 1));
  skin.addColorStop(1, tone(colour, 0.45));
  area(ctx, skin, [
    ...side.map(([w, up]): Spot => [x - w, y + up]),
    ...[...side].reverse().map(([w, up]): Spot => [x + w, y + up]),
  ]);
}

function* across(rng: Rng, every: number): Generator<number> {
  const count = Math.floor(SHELF.wide / every);
  for (let i = 0; i < count; i++) yield LEFT + ((i + 0.5) / count) * SHELF.wide + (rng() - 0.5) * every * 0.12;
}

function label(ctx: Ctx, x: number, y: number, w: number, h: number, ink: string) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(x - w / 2, y, w, h);
  ctx.fillStyle = tone(ink, 0.8);
  ctx.fillRect(x - w * 0.4, y + h * 0.62, w * 0.8, h * 0.2);
  ctx.fillRect(x - w * 0.3, y + h * 0.36, w * 0.6, h * 0.08);
  ctx.fillRect(x - w * 0.34, y + h * 0.18, w * 0.68, h * 0.08);
}

function tin(ctx: Ctx, rng: Rng, x: number, y: number, w: number, h: number) {
  const colour = pickFrom(rng, DYES);
  vessel(ctx, colour, x, y, [
    [w / 2, 0],
    [w / 2, h],
  ]);
  oval(ctx, '#b9bcc0', [x, y + h], w / 2, w * 0.11);
  oval(ctx, '#8d9095', [x, y + h], w * 0.42, w * 0.08);
  label(ctx, x, y + h * 0.22, w * 0.82, h * 0.5, colour === '#d8ccb0' ? '#7a3f58' : colour);
}

function jar(ctx: Ctx, fill: string, x: number, y: number, w: number, h: number) {
  vessel(ctx, '#aebabb', x, y, [
    [w * 0.46, 0],
    [w * 0.5, h * 0.06],
    [w * 0.5, h * 0.76],
    [w * 0.36, h * 0.86],
  ]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w * 0.43, y + h * 0.04, w * 0.86, h * 0.64);
  ctx.clip();
  ctx.fillStyle = tone(fill, 0.8);
  ctx.fillRect(x - w, y, w * 2, h);
  for (let i = 0; i < 26; i++) {
    const at: Spot = [x + (((i * 0.37) % 1) - 0.5) * w * 0.86, y + h * 0.06 + ((i * 0.23) % 1) * h * 0.6];
    oval(ctx, tone(fill, 0.8 + ((i * 0.41) % 1) * 0.5), at, w * 0.09, w * 0.08);
  }
  ctx.restore();
  block(ctx, '#8f3a30', x - w * 0.38, y + h * 0.86, w * 0.76, h * 0.14);
  line(ctx, 'rgba(255, 255, 255, 0.55)', w * 0.05, [
    [x - w * 0.36, y + h * 0.12],
    [x - w * 0.36, y + h * 0.7],
  ]);
}

function bottle(ctx: Ctx, glass: string, x: number, y: number, h: number, w = 0.07) {
  vessel(ctx, glass, x, y, [
    [w * 0.5, 0],
    [w * 0.5, h * 0.58],
    [w * 0.42, h * 0.68],
    [w * 0.18, h * 0.78],
    [w * 0.16, h * 0.96],
    [w * 0.2, h],
  ]);
  block(ctx, GILT, x - w * 0.18, y + h * 0.9, w * 0.36, h * 0.1);
  label(ctx, x, y + h * 0.18, w * 0.84, h * 0.3, '#5c2a25');
}

function sideShoe(ctx: Ctx, colour: string, x: number, y: number, long: number, way = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(long * way, long);
  ctx.fillStyle = shaded(ctx, colour, [-0.2, 0.5], [0.3, 0], 1.28, 0.62);
  ctx.beginPath();
  ctx.moveTo(-0.48, 0.1);
  ctx.bezierCurveTo(-0.52, 0.26, -0.47, 0.36, -0.46, 0.44);
  ctx.quadraticCurveTo(-0.26, 0.38, -0.1, 0.43);
  ctx.bezierCurveTo(0, 0.3, 0.16, 0.24, 0.3, 0.22);
  ctx.bezierCurveTo(0.46, 0.2, 0.52, 0.14, 0.5, 0.07);
  ctx.lineTo(-0.48, 0.07);
  ctx.fill();
  area(ctx, '#15100e', [
    [-0.49, 0],
    [-0.24, 0],
    [-0.21, 0.05],
    [0.2, 0.02],
    [0.44, 0.02],
    [0.52, 0.08],
    [-0.49, 0.1],
  ]);
  for (let i = 0; i < 4; i++)
    line(ctx, tone(colour, 0.35), 0.018, [
      [-0.06 + i * 0.066, 0.4 - i * 0.05],
      [0.02 + i * 0.066, 0.44 - i * 0.05],
    ]);
  line(ctx, tone(colour, 0.5, 0.8), 0.012, [
    [0.22, 0.24],
    [0.2, 0.08],
  ]);
  line(ctx, tone(colour, 1.6, 0.6), 0.02, [
    [0.3, 0.18],
    [0.44, 0.14],
  ]);
  ctx.restore();
}

function flower(ctx: Ctx, petal: string, [x, y]: Spot, size: number) {
  for (let k = 0; k < 6; k++) {
    const turn = k * 1.047 + x * 9;
    oval(
      ctx,
      tone(petal, k % 2 ? 0.84 : 1.1),
      [x + Math.cos(turn) * size * 0.6, y + Math.sin(turn) * size * 0.6],
      size * 0.5,
      size * 0.42,
      turn
    );
  }
  oval(ctx, '#e0b24a', [x, y], size * 0.3, size * 0.3);
}

export function bouquet(ctx: Ctx, rng: Rng, [x, y]: Spot, size: number, petal: string): void {
  for (let k = 0; k < 9; k++) {
    const turn = 0.35 + k * 0.31;
    const reach = size * (0.6 + rng() * 0.45);
    const head: Spot = [x + Math.cos(turn) * reach * 0.8, y + Math.sin(turn) * reach];
    line(ctx, '#3f6238', size * 0.05, [[x, y], head]);
    oval(
      ctx,
      tone('#4d7544', 0.8 + rng() * 0.4),
      [x + (head[0] - x) * 0.6, y + (head[1] - y) * 0.6],
      size * 0.17,
      size * 0.07,
      turn
    );
  }
  for (let k = 0; k < 9; k++) {
    const turn = 0.3 + k * 0.32;
    const reach = size * (0.62 + ((k * 0.37) % 0.42));
    flower(
      ctx,
      k % 4 === 3 ? '#efe6da' : petal,
      [x + Math.cos(turn) * reach * 0.8, y + Math.sin(turn) * reach],
      size * 0.17
    );
  }
}

export function spines(ctx: Ctx, rng: Rng, from: number, to: number, y: number, tall: number): void {
  let x = from;
  while (x < to - 0.03) {
    const [w, h, colour] = [0.018 + rng() * 0.026, tall * (0.7 + rng() * 0.3), pickFrom(rng, DYES)];
    if (rng() < 0.05) {
      x += 0.05;
      continue;
    }
    const lean = rng() < 0.06 ? 0.03 : 0;
    area(ctx, shaded(ctx, colour, [x, 0], [x + w, 0], 1.2, 0.62), [
      [x, y],
      [x + w, y],
      [x + w + lean, y + h],
      [x + lean, y + h],
    ]);
    const ink = colour === '#d8ccb0' ? '#5a3a2a' : '#e6cf95';
    for (const at of [0.12, 0.84]) {
      ctx.fillStyle = ink;
      ctx.fillRect(x + 0.002 + lean * at, y + h * at, w - 0.004, 0.004);
    }
    ctx.fillStyle = tone(ink, 1, 0.75);
    ctx.fillRect(x + w * 0.35 + lean * 0.5, y + h * 0.36, w * 0.3, h * 0.36);
    x += w + 0.002 + lean;
  }
}

export function dialFace(ctx: Ctx, [x, y]: Spot, size: number, hour: number, rim = GILT): void {
  oval(ctx, tone(rim, 0.7), [x, y], size * 1.16, size * 1.16);
  oval(ctx, tone(rim, 1.2), [x - size * 0.03, y + size * 0.03], size * 1.08, size * 1.08);
  oval(ctx, '#f4ecd8', [x, y], size, size);
  for (let i = 0; i < 12; i++) {
    const turn = (i * Math.PI) / 6;
    const from: Spot = [x + Math.sin(turn) * size * 0.78, y + Math.cos(turn) * size * 0.78];
    line(ctx, '#2a2320', size * (i % 3 ? 0.05 : 0.11), [
      from,
      [x + Math.sin(turn) * size * 0.9, y + Math.cos(turn) * size * 0.9],
    ]);
  }
  for (const [turn, reach, thick] of [
    [hour * 0.5236, 0.5, 0.1],
    [hour * 6.283, 0.76, 0.065],
  ])
    line(ctx, '#17120f', size * thick, [
      [x, y],
      [x + Math.sin(turn) * size * reach, y + Math.cos(turn) * size * reach],
    ]);
}

const STOCK: Record<Stock, Paint> = {
  books: (ctx, rng) => {
    const gap = LEFT + 0.3 + rng() * 0.8;
    spines(ctx, rng, LEFT + 0.02, gap, 0, 0.33);
    const cover = pickFrom(rng, DYES);
    block(ctx, cover, gap + 0.03, 0, 0.19, 0.28);
    block(ctx, PAPER, gap + 0.055, 0.17, 0.14, 0.06);
    oval(ctx, GILT, [gap + 0.125, 0.09], 0.036, 0.036);
    spines(ctx, rng, gap + 0.25, -LEFT - 0.02, 0, 0.33);
  },
  hats: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.32)].entries()) {
      const colour = pickFrom(rng, ['#2c2529', '#5b4433', '#7a333d', '#3a4a5c', '#94897a']);
      if (i % 2) {
        for (const [y, w, h] of [
          [0, 0.27, 0.13],
          [0.15, 0.22, 0.1],
        ]) {
          const box = pickFrom(rng, ['#d8b7a4', '#b9c6c2', '#dccfa6', '#8d5a62']);
          vessel(ctx, box, x, y, [
            [w / 2, 0],
            [w / 2, h],
          ]);
          for (let k = -3; k <= 3; k++) {
            ctx.fillStyle = tone(box, 0.7, 0.6);
            ctx.fillRect(x + (k * w) / 7.4 - 0.006, y, 0.012, h);
          }
          block(ctx, box, x - w * 0.52, y + h - 0.02, w * 1.04, 0.035);
        }
        continue;
      }
      line(ctx, '#a98948', 0.012, [
        [x, 0],
        [x, 0.17],
      ]);
      oval(ctx, '#8a6d38', [x, 0.006], 0.05, 0.01);
      oval(ctx, tone(colour, 0.6), [x, 0.17], 0.14, 0.026);
      vessel(ctx, colour, x, 0.172, [
        [0.086, 0],
        [0.082, 0.07],
        [0.066, 0.108],
        [0.02, 0.1],
      ]);
      area(ctx, tone(colour, 0.35), [
        [x - 0.087, 0.176],
        [x + 0.087, 0.176],
        [x + 0.0865, 0.2],
        [x - 0.0865, 0.2],
      ]);
      oval(ctx, tone(colour, 1.14), [x, 0.178], 0.136, 0.018);
      area(ctx, tone(colour, 1), [
        [x - 0.086, 0.178],
        [x + 0.086, 0.178],
        [x + 0.086, 0.19],
        [x - 0.086, 0.19],
      ]);
    }
  },
  cakes: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.27)].entries()) {
      if (i % 3 === 0) {
        jar(ctx, pickFrom(rng, ['#c8465a', '#e0a63c', '#7fae62', '#d8c4e0']), x, 0, 0.14, 0.27);
        continue;
      }
      if (i % 3 === 1) {
        for (let k = 0; k < 3; k++) {
          const at: Spot = [x - 0.07 + k * 0.07, 0.05 + (k % 2) * 0.05];
          oval(ctx, '#6e3f1c', at, 0.075, 0.05);
          oval(ctx, '#c4853f', [at[0] - 0.006, at[1] + 0.008], 0.068, 0.041);
          for (const cut of [-0.03, 0, 0.03])
            line(ctx, '#e9c287', 0.006, [
              [at[0] + cut - 0.01, at[1] + 0.03],
              [at[0] + cut + 0.012, at[1] + 0.012],
            ]);
        }
        continue;
      }
      const icing = pickFrom(rng, ['#e9b7c1', '#f3e6c8', '#8a5236', '#cfdcae']);
      oval(ctx, '#d9d3c4', [x, 0.06], 0.13, 0.014);
      line(ctx, '#d9d3c4', 0.02, [
        [x, 0],
        [x, 0.06],
      ]);
      block(ctx, '#b77b45', x - 0.1, 0.065, 0.2, 0.05);
      block(ctx, icing, x - 0.102, 0.11, 0.204, 0.05);
      for (let k = 0; k < 6; k++) oval(ctx, tone(icing, 0.92), [x - 0.085 + k * 0.034, 0.108], 0.014, 0.018);
      for (let k = 0; k < 4; k++) oval(ctx, '#b3222e', [x - 0.06 + k * 0.04, 0.17], 0.014, 0.014);
    }
  },
  shoes: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.36)].entries()) {
      const colour = pickFrom(rng, ['#2a2223', '#6d3c24', '#7d2830', '#344660', '#97643c']);
      if (i % 2) {
        for (let k = 0; k < 3; k++) {
          const box = pickFrom(rng, ['#b9a27c', '#8d9a8c', '#c7bca4', '#7f4a3c', '#59677a']);
          const at = x - 0.15 + rng() * 0.02;
          block(ctx, box, at, k * 0.118, 0.3, 0.114);
          ctx.fillStyle = tone(box, 0.55, 0.7);
          ctx.fillRect(at, k * 0.118 + 0.078, 0.3, 0.004);
          label(ctx, at + 0.09, k * 0.118 + 0.016, 0.1, 0.055, colour);
        }
      } else {
        block(ctx, '#d6cbb4', x - 0.13, 0, 0.26, 0.05);
        sideShoe(ctx, colour, x + 0.03, 0.055, 0.23, rng() < 0.5 ? 1 : -1);
      }
    }
  },
  tea: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.17)].entries()) {
      if (i % 5 === 3) {
        const pot = pickFrom(rng, ['#3b5d6b', '#d8cdb6', '#7d2f34', '#4c6b4a']);
        line(ctx, tone(pot, 0.7), 0.014, [
          [x - 0.06, 0.12],
          [x - 0.095, 0.1],
          [x - 0.085, 0.05],
          [x - 0.055, 0.045],
        ]);
        area(ctx, tone(pot, 0.85), [
          [x + 0.05, 0.05],
          [x + 0.105, 0.125],
          [x + 0.085, 0.13],
          [x + 0.045, 0.09],
        ]);
        vessel(ctx, pot, x, 0, [
          [0.045, 0],
          [0.072, 0.05],
          [0.066, 0.1],
          [0.035, 0.13],
        ]);
        oval(ctx, tone(pot, 1.2), [x, 0.143], 0.014, 0.014);
        continue;
      }
      const colour = pickFrom(rng, DYES);
      const tall = 0.2 + ((i * 0.37) % 1) * 0.1;
      block(ctx, colour, x - 0.066, 0, 0.132, tall);
      block(ctx, GILT, x - 0.052, tall, 0.104, 0.026);
      label(ctx, x, tall * 0.24, 0.098, tall * 0.46, colour);
      for (const y of [0.012, tall - 0.02]) {
        ctx.fillStyle = tone(GILT, 1, 0.8);
        ctx.fillRect(x - 0.066, y, 0.132, 0.006);
      }
    }
  },
  flowers: (ctx, rng) => {
    for (const x of across(rng, 0.27)) {
      const pot = pickFrom(rng, ['#8d9294', '#b56a44', '#4e6a72', '#d9d2c0']);
      bouquet(
        ctx,
        rng,
        [x, 0.12],
        0.2,
        pickFrom(rng, ['#d0556f', '#e0b04a', '#8f68b4', '#d9743f', '#e6dfee', '#b23a4c'])
      );
      vessel(ctx, pot, x, 0, [
        [0.045, 0],
        [0.064, 0.13],
        [0.069, 0.14],
      ]);
    }
  },
  records: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.31)].entries()) {
      const [back, ink] = [pickFrom(rng, DYES), pickFrom(rng, [PAPER, '#d9b45c', '#b84a3c', '#5c93a0', '#1f1d24'])];
      if (i % 3 === 1) {
        for (let k = 0; k < 22; k++) block(ctx, pickFrom(rng, DYES), x - 0.14 + k * 0.0128, 0, 0.0115, 0.3);
        continue;
      }
      oval(ctx, '#141216', [x + 0.06, 0.16], 0.14, 0.14);
      oval(ctx, ink, [x + 0.06, 0.16], 0.045, 0.045);
      block(ctx, back, x - 0.15, 0, 0.29, 0.3);
      if (i % 3) {
        oval(ctx, ink, [x - 0.005, 0.17], 0.085, 0.085);
        oval(ctx, tone(back, 0.7), [x + 0.02, 0.18], 0.045, 0.045);
      } else
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = tone(ink, 1 - k * 0.15);
          ctx.fillRect(x - 0.12, 0.05 + k * 0.045, 0.23 - k * 0.04, 0.028);
        }
      ctx.fillStyle = PAPER;
      ctx.fillRect(x - 0.13, 0.262, 0.16, 0.018);
    }
  },
  clocks: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.29)].entries()) {
      const wood = pickFrom(rng, ['#5a3520', '#7c4d2a', '#3a2c26']);
      if (i % 3 === 2) {
        dialFace(ctx, [x, 0.2], 0.11, 1 + rng() * 10, '#8c8f94');
        continue;
      }
      if (i % 3) {
        oval(ctx, tone('#9a3b30', 0.8), [x, 0.1], 0.082, 0.082);
        for (const side of [-1, 1]) {
          oval(ctx, GILT, [x + side * 0.05, 0.19], 0.036, 0.03, side * -0.5);
          line(ctx, '#5a4a30', 0.012, [
            [x + side * 0.05, 0.03],
            [x + side * 0.07, 0],
          ]);
        }
        dialFace(ctx, [x, 0.1], 0.066, 2 + rng() * 9);
        continue;
      }
      block(ctx, wood, x - 0.12, 0, 0.24, 0.05);
      ctx.fillStyle = shaded(ctx, wood, [x - 0.1, 0.3], [x + 0.1, 0.04], 1.3, 0.62);
      ctx.beginPath();
      ctx.moveTo(x - 0.1, 0.05);
      ctx.lineTo(x - 0.1, 0.17);
      ctx.quadraticCurveTo(x, 0.38, x + 0.1, 0.17);
      ctx.lineTo(x + 0.1, 0.05);
      ctx.fill();
      dialFace(ctx, [x, 0.165], 0.062, 3 + rng() * 8);
    }
  },
  spectacles: (ctx, rng) => {
    for (const x of across(rng, 0.23)) {
      const rim = pickFrom(rng, ['#20242f', '#8c4a2f', '#c09a44', '#35506a', '#7a2f3a']);
      for (const y of [0.02, 0.2]) {
        block(ctx, '#cfd3d2', x - 0.085, y, 0.17, 0.022);
        line(ctx, '#9a9fa2', 0.008, [
          [x, y + 0.02],
          [x, y + 0.06],
        ]);
        ctx.strokeStyle = rim;
        ctx.lineWidth = 0.008;
        for (const side of [-1, 1]) {
          ctx.fillStyle = 'rgba(210, 226, 236, 0.3)';
          ctx.beginPath();
          ctx.ellipse(x + side * 0.036, y + 0.082, 0.029, 0.025, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          line(ctx, rim, 0.006, [
            [x + side * 0.064, y + 0.09],
            [x + side * 0.08, y + 0.096],
          ]);
        }
        line(ctx, rim, 0.007, [
          [x - 0.008, y + 0.088],
          [x + 0.008, y + 0.088],
        ]);
      }
    }
  },
  pub: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.1)].entries()) {
      if (i % 6 === 5) {
        for (const y of [0, 0.1])
          vessel(ctx, '#b9c4c6', x, y, [
            [0.026, 0],
            [0.036, 0.095],
          ]);
        continue;
      }
      bottle(
        ctx,
        pickFrom(rng, ['#2f4a30', '#6e3c18', '#9a7024', '#3f5560', '#6e2428', '#c9b98a']),
        x,
        0,
        0.27 + rng() * 0.07,
        0.078
      );
    }
  },
  cafe: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.24)].entries()) {
      if (i % 3 === 0) jar(ctx, '#4a2c1a', x, 0, 0.15, 0.28);
      else if (i % 3 === 1)
        for (let k = 0; k < 4; k++) {
          const y = k * 0.062;
          vessel(ctx, '#ece5d6', x, y, [
            [0.036, 0],
            [0.058, 0.066],
          ]);
          line(ctx, '#c9c0ae', 0.01, [
            [x + 0.052, y + 0.05],
            [x + 0.082, y + 0.044],
            [x + 0.05, y + 0.02],
          ]);
        }
      else {
        const colour = pickFrom(rng, DYES);
        block(ctx, colour, x - 0.07, 0, 0.14, 0.24);
        label(ctx, x, 0.06, 0.11, 0.1, colour);
        block(ctx, '#d8d2c4', x - 0.07, 0.24, 0.14, 0.02);
      }
    }
  },
  washing: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.26)].entries()) {
      if (i % 3 === 1) {
        block(ctx, '#b99762', x - 0.12, 0, 0.24, 0.13);
        for (let k = 0; k < 7; k++)
          line(ctx, 'rgba(70, 46, 20, 0.45)', 0.004, [
            [x - 0.12 + k * 0.04, 0],
            [x - 0.12 + k * 0.04, 0.13],
          ]);
        for (let k = 0; k < 3; k++) oval(ctx, pickFrom(rng, DYES), [x - 0.07 + k * 0.07, 0.14], 0.05, 0.035);
        continue;
      }
      if (i % 3 === 2) {
        for (let k = 0; k < 5; k++)
          block(ctx, pickFrom(rng, ['#e9e4d8', '#a9bcc6', '#d9b9a6', '#c6cfae']), x - 0.1, k * 0.045, 0.2, 0.042);
        continue;
      }
      const box = pickFrom(rng, ['#d9562f', '#2f6fa3', '#e0b032', '#3f8a63']);
      block(ctx, box, x - 0.085, 0, 0.17, 0.27);
      oval(ctx, '#f6f0e0', [x, 0.16], 0.062, 0.05);
      oval(ctx, box, [x, 0.16], 0.04, 0.03);
      ctx.fillStyle = '#f6f0e0';
      ctx.fillRect(x - 0.06, 0.04, 0.12, 0.022);
    }
  },
  cheese: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.25)].entries()) {
      const rind = pickFrom(rng, ['#cf9a3a', '#dcc88e', '#a8602e', '#e8dfc2', '#8a2f28']);
      if (i % 4 === 3) {
        jar(ctx, pickFrom(rng, ['#8a9a3a', '#b8762c', '#7a2b38']), x, 0, 0.12, 0.23);
        continue;
      }
      for (let k = 0; k < (i % 2 ? 2 : 3); k++) {
        const wide = 0.115 - k * 0.014;
        vessel(ctx, rind, x, k * 0.09, [
          [wide, 0.006],
          [wide * 1.04, 0.045],
          [wide, 0.084],
        ]);
        oval(ctx, tone(rind, 1.24), [x, k * 0.09 + 0.084], wide, 0.016);
      }
      label(ctx, x, 0.02, 0.07, 0.045, '#5c2a25');
    }
  },
  sundries: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.145)].entries()) {
      const kind = (i * 3 + Math.floor(rng() * 3)) % 5;
      if (kind < 2) for (const y of [0, 0.125]) tin(ctx, rng, x, y, 0.1, 0.12);
      else if (kind === 2) jar(ctx, pickFrom(rng, ['#c8465a', '#e0a63c', '#7a4a26', '#8a9a3a']), x, 0, 0.12, 0.24);
      else if (kind === 3) bottle(ctx, pickFrom(rng, ['#2f4a30', '#6e3c18', '#c9b98a', '#3f5560']), x, 0, 0.3);
      else {
        const colour = pickFrom(rng, DYES);
        block(ctx, colour, x - 0.06, 0, 0.12, 0.2 + rng() * 0.08);
        label(ctx, x, 0.07, 0.09, 0.08, colour);
      }
    }
  },
  finds: (ctx, rng) => {
    for (const [i, x] of [...across(rng, 0.32)].entries()) {
      block(ctx, '#cfc6b2', x - 0.09, 0, 0.18, 0.05);
      const clay = pickFrom(rng, ['#b5673c', '#8c8f7a', '#c9b48a', '#4e6a72']);
      if (i % 3 === 0) {
        vessel(ctx, clay, x, 0.05, [
          [0.036, 0],
          [0.09, 0.1],
          [0.074, 0.17],
          [0.03, 0.2],
          [0.046, 0.25],
        ]);
        for (const y of [0.13, 0.17])
          line(ctx, tone(clay, 0.4), 0.01, [
            [x - 0.082, y],
            [x + 0.082, y],
          ]);
        for (let k = -3; k < 4; k++)
          line(ctx, tone(clay, 0.4), 0.006, [
            [x + k * 0.024 - 0.01, 0.135],
            [x + k * 0.024, 0.162],
            [x + k * 0.024 + 0.01, 0.135],
          ]);
      } else if (i % 3 === 1) {
        const marble = '#d8d2c6';
        torso(
          ctx,
          [x, 0.15],
          { ...CROWD[7], skin: marble, cloth: marble, under: marble, accent: marble, garment: 'blouse' },
          { broad: 0.09, long: 0.1 }
        );
        ctx.save();
        ctx.translate(x, 0.24);
        ctx.scale(0.72, 0.72);
        face(
          ctx,
          [0, 0],
          { ...CROWD[6], skin: marble, hair: '#c4bdb0', garment: 'blouse', cloth: marble, under: marble },
          0.4
        );
        ctx.restore();
      } else {
        oval(ctx, '#c79c3e', [x, 0.19], 0.085, 0.115);
        oval(ctx, '#e2bf66', [x - 0.008, 0.2], 0.066, 0.094);
        for (const side of [-1, 1]) oval(ctx, '#3a2612', [x + side * 0.03, 0.21], 0.016, 0.01);
        line(ctx, '#6b4a1a', 0.008, [
          [x - 0.022, 0.14],
          [x + 0.022, 0.14],
        ]);
        line(ctx, '#8a6424', 0.008, [
          [x, 0.21],
          [x - 0.004, 0.17],
        ]);
      }
    }
  },
};

export const STOCKS = Object.keys(STOCK) as Stock[];

export function stockShelf(ctx: Ctx, rng: Rng, stock: Stock): void {
  const back = ctx.createLinearGradient(0, 0, 0, SHELF.tall);
  back.addColorStop(0, '#4b3524');
  back.addColorStop(0.75, '#35251a');
  back.addColorStop(1, '#140d09');
  ctx.fillStyle = back;
  ctx.fillRect(LEFT, 0, SHELF.wide, SHELF.tall);
  ctx.save();
  ctx.translate(0, SHELF.board);
  STOCK[stock](ctx, rng);
  ctx.restore();
  block(ctx, '#7d5a3a', LEFT, 0, SHELF.wide, SHELF.board);
  for (let i = 0; i < 4; i++) {
    const x = LEFT + 0.2 + i * 0.4;
    ctx.fillStyle = '#f4eedd';
    ctx.fillRect(x - 0.032, 0.002, 0.064, 0.026);
    ctx.fillStyle = '#7c1f1c';
    ctx.fillRect(x - 0.022, 0.011, 0.044, 0.009);
  }
  for (const side of [-1, 1])
    limb(ctx, '#5c412a', 0.018, [
      [side * (SHELF.wide / 2 - 0.004), 0],
      [side * (SHELF.wide / 2 - 0.004), SHELF.tall],
    ]);
}
