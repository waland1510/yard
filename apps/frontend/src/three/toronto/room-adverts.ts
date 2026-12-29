import { area, line, oval, shaded, tone } from '../painted-people';
import type { Picture } from '../print-book';
import { INK, letter, PAPER, pane, SANS } from '../print-kit';
import type { Ctx } from '../street-atlas';

const CARD = { wide: 0.92, tall: 0.23 } as const;
const HEAVY = { face: '"Gill Sans", "Trebuchet MS", sans-serif', weight: 800 } as const;
const PLAIN = { face: SANS, weight: 600 } as const;

function card(ground: string, draw: (ctx: Ctx) => void): Picture {
  const { wide, tall } = CARD;
  return pane(wide, tall, 420, (ctx) => {
    ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.06, 0.9);
    ctx.fillRect(-wide / 2, 0, wide, tall);
    draw(ctx);
  });
}

const say = (ctx: Ctx, title: string, words: string, inks: readonly [string, string], size = 0.066) => {
  letter(ctx, title, [0.09, 0.15], size, inks[0], { ...HEAVY, wide: 0.64 });
  letter(ctx, words, [0.09, 0.066], 0.036, inks[1], { ...PLAIN, wide: 0.65 });
};

export function snout(ctx: Ctx, x: number, y: number, size: number) {
  for (const side of [-1, 1]) {
    oval(ctx, '#8f8d8a', [x + side * size * 0.36, y + size * 0.4], size * 0.17, size * 0.2);
    oval(ctx, '#1d1b1d', [x + side * size * 0.36, y + size * 0.38], size * 0.09, size * 0.12);
  }
  oval(ctx, '#8f8d8a', [x, y], size * 0.56, size * 0.46);
  for (const side of [-1, 1]) oval(ctx, '#1d1b1d', [x + side * size * 0.24, y], size * 0.24, size * 0.16);
  oval(ctx, '#f2ede4', [x, y - size * 0.22], size * 0.24, size * 0.2);
  oval(ctx, '#1d1b1d', [x, y - size * 0.12], size * 0.07, size * 0.055);
  for (const side of [-1, 1])
    oval(ctx, '#fff6da', [x + side * size * 0.22, y + size * 0.01], size * 0.065, size * 0.065);
}

export const ADVERTS = {
  school: card('#f3c53c', (ctx) => {
    area(ctx, '#7a1f2a', [
      [-0.42, 0.05],
      [-0.42, 0.18],
      [-0.27, 0.18],
      [-0.27, 0.09],
      [-0.33, 0.09],
      [-0.36, 0.045],
      [-0.37, 0.09],
      [-0.4, 0.09],
    ]);
    letter(ctx, 'sorry', [-0.345, 0.138], 0.044, PAPER, { ...PLAIN, wide: 0.13 });
    say(ctx, 'SORRY SCHOOL', 'Learn to apologise in 30 days. Sorry, 40.', ['#7a1f2a', INK]);
  }),
  tarts: card('#7a1f2a', (ctx) => {
    for (const [x, y] of [
      [-0.38, 0.07],
      [-0.28, 0.07],
      [-0.33, 0.13],
    ]) {
      area(ctx, '#d9a35a', [
        [x - 0.045, y + 0.02],
        [x - 0.03, y - 0.03],
        [x + 0.03, y - 0.03],
        [x + 0.045, y + 0.02],
      ]);
      oval(ctx, '#b06a24', [x, y + 0.02], 0.044, 0.014);
      oval(ctx, '#e8b765', [x - 0.012, y + 0.023], 0.014, 0.005);
    }
    say(ctx, 'BUTTER TARTS', 'With raisins. Without raisins. With arguments.', ['#f6d493', PAPER]);
  }),
  bins: card('#2f6f5e', (ctx) => {
    snout(ctx, -0.34, 0.12, 0.13);
    say(ctx, 'RACCOON-PROOF BINS', 'Version 9. They sit on the committee.', ['#ffe08a', PAPER], 0.056);
  }),
  rent: card('#e8e0cc', (ctx) => {
    ctx.strokeStyle = '#7a1f2a';
    ctx.lineWidth = 0.008;
    ctx.strokeRect(-0.41, 0.05, 0.15, 0.13);
    line(ctx, '#7a1f2a', 0.006, [
      [-0.37, 0.05],
      [-0.37, 0.1],
    ]);
    say(ctx, 'COSY ONE-BEDROOM', 'Choose: the one, or the bedroom', ['#7a1f2a', INK], 0.056);
  }),
  parka: card('#1f3f66', (ctx) => {
    area(ctx, '#c8632b', [
      [-0.4, 0.03],
      [-0.41, 0.13],
      [-0.36, 0.17],
      [-0.3, 0.17],
      [-0.25, 0.13],
      [-0.26, 0.03],
    ]);
    oval(ctx, '#e9dcc0', [-0.33, 0.168], 0.052, 0.04);
    oval(ctx, '#17202c', [-0.33, 0.166], 0.036, 0.028);
    line(ctx, tone('#c8632b', 0.6), 0.005, [
      [-0.33, 0.03],
      [-0.33, 0.13],
    ]);
    say(ctx, 'THE PARKA', 'From October until the day after you pack it away', ['#ffcf4a', PAPER], 0.074);
  }),
  coffee: card('#c8632b', (ctx) => {
    area(ctx, '#f4ead2', [
      [-0.385, 0.15],
      [-0.37, 0.03],
      [-0.29, 0.03],
      [-0.275, 0.15],
    ]);
    area(ctx, '#7a1f2a', [
      [-0.38, 0.115],
      [-0.375, 0.07],
      [-0.285, 0.07],
      [-0.28, 0.115],
    ]);
    line(ctx, '#3b1a10', 0.014, [
      [-0.395, 0.155],
      [-0.265, 0.155],
    ]);
    say(ctx, 'COFFEE', 'Two cream, two sugar, two more stops', ['#fff1cf', '#fff6e2'], 0.08);
  }),
  ice: card('#2c7f83', (ctx) => {
    oval(ctx, '#e6f3f2', [-0.33, 0.06], 0.105, 0.028);
    line(ctx, '#7a1f2a', 0.012, [
      [-0.41, 0.19],
      [-0.31, 0.055],
      [-0.27, 0.055],
    ]);
    oval(ctx, '#15181b', [-0.245, 0.058], 0.018, 0.009);
    say(ctx, 'WE HAVE A GAME', 'Fewer than eleven of us can skate', ['#ffe08a', PAPER], 0.062);
  }),
  tower: card('#3a2c55', (ctx) => {
    area(ctx, '#d9d3e6', [
      [-0.342, 0.03],
      [-0.333, 0.17],
      [-0.327, 0.17],
      [-0.318, 0.03],
    ]);
    oval(ctx, '#e8637c', [-0.33, 0.145], 0.026, 0.012);
    line(ctx, '#d9d3e6', 0.004, [
      [-0.33, 0.17],
      [-0.33, 0.215],
    ]);
    say(ctx, 'THE TOWER', 'Still tall. Still there. Still your photo.', ['#ffcf4a', PAPER], 0.074);
  }),
} satisfies Record<string, Picture>;

export type Advert = keyof typeof ADVERTS;
export const HUNG = Object.keys(ADVERTS) as Advert[];
