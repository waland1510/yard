import { area, CROWD, face, line, NECK, oval, type Spot, shaded, tone, torso } from './painted-people';
import type { Picture } from './print-book';
import { INK, letter, pane, SANS, SERIF } from './print-kit';
import { makeRng } from './rng';
import { bouquet, vessel } from './stock-art';
import type { Ctx } from './street-atlas';

const SHARP = 440;

function sky(ctx: Ctx, [w, h]: Spot, stops: readonly string[]) {
  const air = ctx.createLinearGradient(0, h, 0, 0);
  for (const [i, stop] of stops.entries()) air.addColorStop(i / (stops.length - 1), stop);
  ctx.fillStyle = air;
  ctx.fillRect(-w / 2, 0, w, h);
}

function brushed(ctx: Ctx, [w, h]: Spot, seed: number, inks: readonly string[], count = 260) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const at: Spot = [(rng() - 0.5) * w, rng() * h];
    const long = 0.012 + rng() * 0.03;
    const lean = (rng() - 0.5) * 0.4;
    line(ctx, inks[i % inks.length], 0.002 + rng() * 0.003, [at, [at[0] + long, at[1] + long * lean]]);
  }
}

const VARNISH = ['rgba(255, 240, 200, 0.1)', 'rgba(30, 20, 10, 0.12)', 'rgba(255, 255, 255, 0.06)'] as const;

function thames(ctx: Ctx, [w, h]: Spot) {
  sky(ctx, [w, h], ['#5d6f8c', '#b98f86', '#eec07a', '#d99a5a', '#5f6470', '#3b4656']);
  oval(ctx, '#fff0c4', [w * 0.2, h * 0.52], h * 0.055, h * 0.055);
  const far = '#4d4a5c';
  const at = (x: number, y: number): Spot => [x * w, y * h];
  area(ctx, far, [
    at(-0.5, 0.4),
    at(-0.5, 0.5),
    at(-0.36, 0.5),
    at(-0.36, 0.56),
    at(-0.3, 0.56),
    at(-0.3, 0.5),
    at(-0.18, 0.5),
    at(-0.18, 0.78),
    at(-0.155, 0.88),
    at(-0.13, 0.78),
    at(-0.13, 0.5),
    at(0.1, 0.5),
    at(0.1, 0.62),
    at(0.14, 0.62),
    at(0.14, 0.46),
    at(0.5, 0.45),
    at(0.5, 0.4),
  ]);
  oval(ctx, '#ffe9b0', at(-0.155, 0.72), w * 0.018, w * 0.018);
  for (let i = 0; i < 5; i++)
    area(ctx, far, [at(0.1 + i * 0.09, 0.4), at(0.15 + i * 0.09, 0.44), at(0.18 + i * 0.09, 0.4)]);
  for (let i = 0; i < 15; i++) {
    const y = 0.38 - i * 0.026;
    line(ctx, i % 3 ? 'rgba(240, 190, 120, 0.55)' : 'rgba(40, 48, 66, 0.5)', h * 0.012, [
      at(0.2 - 0.03 * i * 0.4, y),
      at(0.24 + 0.02 * i * 0.5, y),
    ]);
  }
  area(ctx, '#2b2a33', [at(-0.34, 0.2), at(-0.08, 0.2), at(-0.12, 0.13), at(-0.3, 0.13)]);
  line(ctx, '#2b2a33', w * 0.008, [at(-0.2, 0.2), at(-0.2, 0.42)]);
  area(ctx, '#a24a34', [at(-0.195, 0.4), at(-0.195, 0.22), at(-0.09, 0.22)]);
}

function hills(ctx: Ctx, [w, h]: Spot) {
  sky(ctx, [w, h], ['#7fa3bd', '#c3d3d2', '#f1e3bd', '#e8d9a8']);
  const rng = makeRng(77);
  for (let i = 0; i < 5; i++)
    oval(ctx, 'rgba(255, 252, 240, 0.55)', [(rng() - 0.5) * w, h * (0.72 + rng() * 0.2)], w * 0.12, h * 0.035);
  for (const [i, green] of ['#8fa58c', '#6f8f62', '#56783f', '#40602f'].entries()) {
    const level = 0.56 - i * 0.12;
    area(ctx, green, [
      [-w / 2, 0],
      ...Array.from(
        { length: 13 },
        (_, k): Spot => [w * (k / 12 - 0.5), h * (level + Math.sin(k * (0.5 + i * 0.13) + i * 2.1) * 0.06)]
      ),
      [w / 2, 0],
    ]);
  }
  area(ctx, '#d8c08a', [
    [-w * 0.06, 0],
    [w * 0.12, 0],
    [w * 0.05, h * 0.18],
    [w * 0.13, h * 0.32],
    [w * 0.11, h * 0.32],
    [w * 0.0, h * 0.18],
  ]);
  for (const [x, y, size] of [
    [-0.36, 0.2, 1],
    [-0.26, 0.24, 0.8],
    [0.34, 0.22, 0.9],
  ]) {
    line(ctx, '#4a3323', w * 0.016 * size, [
      [w * x, h * y],
      [w * x, h * (y + 0.16 * size)],
    ]);
    for (let k = 0; k < 9; k++)
      oval(
        ctx,
        tone(k % 2 ? '#4f7238' : '#365528', 0.85 + (k % 3) * 0.16),
        [w * (x + Math.sin(k * 2.4) * 0.05 * size), h * (y + (0.24 + Math.cos(k * 1.7) * 0.07) * size)],
        w * 0.04 * size,
        h * 0.055 * size
      );
  }
  for (const [x, y] of [
    [0.24, 0.13],
    [0.29, 0.16],
    [-0.14, 0.12],
  ]) {
    oval(ctx, '#f4efe2', [w * x, h * y], w * 0.022, h * 0.021);
    oval(ctx, '#2c2622', [w * (x + 0.02), h * (y + 0.012)], w * 0.007, h * 0.01);
  }
}

function ship(ctx: Ctx, [w, h]: Spot) {
  sky(ctx, [w, h], ['#3f4c5c', '#7a8790', '#c7bfa4', '#8d9a94', '#38525a', '#1f353d']);
  const at = (x: number, y: number): Spot => [x * w, y * h];
  area(ctx, '#33231a', [at(-0.24, 0.32), at(0.26, 0.36), at(0.2, 0.22), at(-0.17, 0.2)]);
  line(ctx, '#d8b468', h * 0.012, [at(-0.22, 0.3), at(0.24, 0.335)]);
  for (const [x, tall] of [
    [-0.12, 0.82],
    [0.03, 0.92],
    [0.16, 0.76],
  ]) {
    line(ctx, '#2b1d15', w * 0.009, [at(x, 0.3), at(x, tall)]);
    for (const [low, high] of [
      [0.38, 0.55],
      [0.57, 0.71],
    ])
      if (high < tall)
        area(ctx, shaded(ctx, '#efe4c9', at(x - 0.07, high), at(x + 0.07, low), 1.06, 0.72), [
          at(x - 0.05, high),
          at(x + 0.055, high),
          at(x + 0.085, low + 0.02),
          at(x + 0.02, low - 0.012),
          at(x - 0.06, low + 0.01),
        ]);
  }
  for (let i = 0; i < 4; i++)
    area(ctx, ['#2f525b', '#274750', '#1f3b44', '#183039'][i], [
      at(-0.5, 0),
      ...Array.from(
        { length: 21 },
        (_, k): Spot => at(k / 20 - 0.5, 0.26 - i * 0.065 + Math.sin(k * 0.9 + i * 1.7) * 0.022)
      ),
      at(0.5, 0),
    ]);
  for (let i = 0; i < 16; i++)
    line(ctx, 'rgba(232, 238, 230, 0.6)', h * 0.008, [
      at(((i * 0.37) % 1) - 0.5, 0.06 + ((i * 0.61) % 1) * 0.18),
      at(((i * 0.37) % 1) - 0.46, 0.065 + ((i * 0.61) % 1) * 0.18),
    ]);
}

function fruit(ctx: Ctx, [w, h]: Spot) {
  sky(ctx, [w, h], ['#3b2c22', '#54402f', '#33241b']);
  ctx.fillStyle = shaded(ctx, '#7a4a2c', [0, h * 0.34], [0, 0], 1.12, 0.6);
  ctx.fillRect(-w / 2, 0, w, h * 0.32);
  vessel(ctx, '#c8d0cc', w * 0.27, h * 0.24, [
    [w * 0.05, 0],
    [w * 0.075, h * 0.1],
    [w * 0.03, h * 0.36],
    [w * 0.045, h * 0.42],
  ]);
  bouquet(ctx, makeRng(12), [w * 0.27, h * 0.7], w * 0.2, '#e7dccb');
  vessel(ctx, '#4f7a8c', -w * 0.12, h * 0.2, [
    [w * 0.1, 0],
    [w * 0.22, h * 0.2],
  ]);
  for (const [x, y, size, colour] of [
    [-0.24, 0.46, 1, '#c9432f'],
    [-0.13, 0.5, 1.1, '#d98a2c'],
    [-0.01, 0.46, 1, '#a9b04a'],
    [-0.18, 0.6, 0.9, '#d8632f'],
    [-0.06, 0.6, 0.9, '#b8322c'],
    [0.09, 0.27, 0.9, '#d9a23a'],
  ] as const) {
    const at: Spot = [w * x, h * y];
    const size_ = w * 0.075 * size;
    oval(ctx, tone(colour, 0.62), at, size_, size_);
    oval(ctx, tone(colour, 1.02), [at[0] - size_ * 0.12, at[1] + size_ * 0.12], size_ * 0.82, size_ * 0.82);
    oval(ctx, 'rgba(255, 246, 222, 0.6)', [at[0] - size_ * 0.36, at[1] + size_ * 0.4], size_ * 0.2, size_ * 0.13);
  }
}

const sitter = (who: number, ground: readonly [string, string], turn: number) =>
  function portrait(ctx: Ctx, [w, h]: Spot) {
    const glow = ctx.createRadialGradient(0, h * 0.62, w * 0.05, 0, h * 0.5, h * 0.7);
    glow.addColorStop(0, ground[0]);
    glow.addColorStop(1, ground[1]);
    ctx.fillStyle = glow;
    ctx.fillRect(-w / 2, 0, w, h);
    ctx.save();
    ctx.translate(0, h * 0.44);
    ctx.scale(w * 1.85, w * 1.85);
    torso(ctx, [0, 0], CROWD[who]);
    face(ctx, [0, NECK], CROWD[who], turn);
    ctx.restore();
  };

function hound(ctx: Ctx, [w, h]: Spot) {
  const glow = ctx.createRadialGradient(0, h * 0.6, w * 0.05, 0, h * 0.5, h * 0.7);
  glow.addColorStop(0, '#7f6a48');
  glow.addColorStop(1, '#2d241a');
  ctx.fillStyle = glow;
  ctx.fillRect(-w / 2, 0, w, h);
  const s = (x: number, y: number): Spot => [x * w, y * w + h * 0.12];
  area(ctx, shaded(ctx, '#e8dcc6', s(-0.2, 0.4), s(0.3, 0), 1.04, 0.62), [
    s(-0.34, -0.2),
    s(-0.2, 0.42),
    s(0.2, 0.42),
    s(0.34, -0.2),
  ]);
  area(ctx, '#a8372f', [s(-0.19, 0.42), s(0.19, 0.42), s(0.21, 0.34), s(-0.21, 0.34)]);
  oval(ctx, '#e0b850', s(0, 0.33), w * 0.035, w * 0.035);
  oval(ctx, shaded(ctx, '#b9743c', s(-0.15, 0.85), s(0.2, 0.5), 1.16, 0.66), s(0, 0.64), w * 0.19, w * 0.21);
  oval(ctx, '#efe5d2', s(0, 0.55), w * 0.095, w * 0.12);
  oval(ctx, '#f4ecdc', s(0, 0.72), w * 0.03, w * 0.1);
  for (const side of [-1, 1]) {
    oval(
      ctx,
      shaded(ctx, '#7a4722', s(side * 0.2, 0.8), s(side * 0.26, 0.4), 1.12, 0.6),
      s(side * 0.2, 0.58),
      w * 0.065,
      w * 0.17,
      side * 0.16
    );
    oval(ctx, '#21160f', s(side * 0.075, 0.67), w * 0.022, w * 0.026);
    oval(ctx, '#ffffff', s(side * 0.075 - 0.007, 0.68), w * 0.006, w * 0.006);
  }
  oval(ctx, '#1a1310', s(0, 0.575), w * 0.036, w * 0.025);
  line(ctx, '#4a3424', w * 0.007, [s(0, 0.55), s(0, 0.5), s(0.05, 0.48)]);
  line(ctx, '#3a2114', w * 0.02, [s(0.05, 0.48), s(0.17, 0.43)]);
  oval(ctx, '#3a2114', s(0.19, 0.46), w * 0.034, w * 0.045);
}

function fern(ctx: Ctx, [w, h]: Spot) {
  sky(ctx, [w, h], ['#f1ead6', '#e9dfc6']);
  const frond = (x: number, lean: number, tall: number, ink: string) => {
    for (let i = 1; i < 18; i++) {
      const t = i / 18;
      const at: Spot = [w * (x + lean * t * t), h * (0.16 + tall * t)];
      const long = w * 0.17 * Math.sin(t * Math.PI * 0.86 + 0.42);
      for (const side of [-1, 1])
        oval(
          ctx,
          tone(ink, side < 0 ? 1.12 : 0.86),
          [at[0] + side * long * 0.5, at[1] + long * 0.16],
          long * 0.5,
          h * 0.012,
          side * 0.32
        );
      line(ctx, tone(ink, 0.6), w * 0.006, [at, [w * (x + lean * (t + 0.055) ** 2), h * (0.16 + tall * (t + 0.055))]]);
    }
  };
  frond(-0.05, -0.14, 0.7, '#5f8250');
  frond(0.06, 0.2, 0.56, '#7a9a58');
  letter(ctx, 'Dryopteris filix-mas', [0, h * 0.075], h * 0.05, INK, { face: SERIF, weight: 500, wide: w * 0.8 });
}

function poster(ctx: Ctx, [w, h]: Spot) {
  sky(ctx, [w, h], ['#f0c65a', '#e9a24a', '#d8743c']);
  const at = (x: number, y: number): Spot => [x * w, y * h];
  oval(ctx, '#f7e4b0', at(0.18, 0.76), w * 0.13, w * 0.13);
  area(ctx, '#2c4a5c', [
    at(-0.5, 0.2),
    at(-0.5, 0.5),
    at(-0.3, 0.5),
    at(-0.3, 0.62),
    at(-0.2, 0.62),
    at(-0.2, 0.48),
    at(0.5, 0.4),
    at(0.5, 0.2),
  ]);
  ctx.fillStyle = '#b3261f';
  ctx.beginPath();
  ctx.roundRect(w * -0.34, h * 0.25, w * 0.68, h * 0.34, w * 0.05);
  ctx.fill();
  for (const y of [0.31, 0.46])
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#f6e6b4';
      ctx.fillRect(w * (-0.29 + i * 0.12), h * y, w * 0.095, h * 0.075);
    }
  for (const x of [-0.2, 0.2]) {
    oval(ctx, '#17181c', at(x, 0.25), w * 0.07, w * 0.07);
    oval(ctx, '#c9c2b2', at(x, 0.25), w * 0.03, w * 0.03);
  }
  ctx.fillStyle = '#24313b';
  ctx.fillRect(-w / 2, 0, w, h * 0.2);
  letter(ctx, 'SEE IT ALL', [0, h * 0.13], h * 0.075, '#f4e2b0', { face: SANS, weight: 800, wide: w * 0.86 });
  letter(ctx, 'from the top deck', [0, h * 0.055], h * 0.05, '#f4e2b0', { face: SANS, weight: 500, wide: w * 0.8 });
}

const painting = (wide: number, tall: number, draw: (ctx: Ctx, size: Spot) => void, seed: number): Picture =>
  pane(wide, tall, SHARP, (ctx) => {
    draw(ctx, [wide, tall]);
    brushed(ctx, [wide, tall], seed, VARNISH);
  });

export const PAINTINGS = {
  thames: painting(0.72, 0.5, thames, 1),
  hills: painting(0.6, 0.42, hills, 2),
  ship: painting(0.62, 0.46, ship, 3),
  fruit: painting(0.46, 0.38, fruit, 4),
  lady: painting(0.34, 0.44, sitter(6, ['#8a7a5a', '#2f281e'], 0.35), 5),
  officer: painting(0.42, 0.56, sitter(5, ['#7f7458', '#2b2620'], -0.3), 6),
  judge: painting(0.42, 0.56, sitter(8, ['#6d5b48', '#241d17'], 0.4), 7),
  inspector: painting(0.42, 0.56, sitter(7, ['#75705f', '#262521'], -0.45), 8),
  hound: painting(0.36, 0.44, hound, 9),
  fern: painting(0.32, 0.46, fern, 10),
  poster: painting(0.42, 0.62, poster, 11),
} as const satisfies Record<string, Picture>;
