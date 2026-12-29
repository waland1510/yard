import { area, line, oval, type Spot, shaded } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, letter, pane, screws } from '../print-kit';

const DECO = '"Gill Sans", "Gill Sans MT", Futura, "Helvetica Neue", sans-serif';
const heavy = { face: DECO, weight: 800 } as const;
const plain = { face: DECO, weight: 600 } as const;
const [GILT, IVORY, INK, TEAL] = ['#e7c15a', '#fff3d6', '#33281c', '#0f5f5a'];

const APPLAUSE = [
  ['POLITE', '#7fb0ad'],
  ['WARM', '#e9b843'],
  ['WILD', '#e07a35'],
  ['LEGAL', '#b3273a'],
] as const;

const pictures = {
  meter: pane(0.2, 0.2, 900, (ctx) => {
    oval(ctx, IVORY, [0, 0.1], 0.1, 0.1);
    const middle: Spot = [0, 0.075];
    const at = (turn: number, reach: number): Spot => [
      middle[0] + Math.cos(turn) * reach,
      middle[1] + Math.sin(turn) * reach,
    ];
    const wide = (Math.PI * 1.1) / APPLAUSE.length;
    for (const [i, [word, colour]] of APPLAUSE.entries()) {
      const from = Math.PI * 1.05 - i * wide;
      const rim = Array.from({ length: 9 }, (_, k) => at(from - (wide * k) / 8, 0.088));
      const inner = Array.from({ length: 9 }, (_, k) => at(from - wide + (wide * k) / 8, 0.048));
      area(ctx, colour, [...rim, ...inner]);
      const facing = from - wide / 2;
      ctx.save();
      ctx.translate(...at(facing, 0.068));
      ctx.rotate(facing - Math.PI / 2);
      letter(ctx, word, [0, 0], 0.017, i < 2 ? INK : IVORY, { ...heavy, wide: 0.055 });
      ctx.restore();
    }
    line(ctx, INK, 0.005, [middle, at(Math.PI * 0.12, 0.08)]);
    oval(ctx, INK, middle, 0.011, 0.011);
    letter(ctx, 'APPLAUSE', [0, 0.036], 0.022, INK, { ...heavy, wide: 0.13 });
  }),
  smile: pane(0.44, 0.13, 700, (ctx) => {
    enamel(ctx, 0.44, 0.13, TEAL, GILT);
    letter(ctx, 'SMILE. WAVE. HOLD ON.', [0, 0.081], 0.036, IVORY, { ...heavy, wide: 0.39 });
    letter(ctx, 'In that order', [0, 0.036], 0.026, GILT, { ...plain, wide: 0.3 });
    screws(ctx, 0.44, 0.13, 0.009);
  }),
  cape: pane(0.56, 0.12, 620, (ctx) => {
    enamel(ctx, 0.56, 0.12, '#7a1f2c', GILT);
    letter(ctx, 'MIND YOUR CAPE', [0, 0.078], 0.044, IVORY, { ...heavy, wide: 0.48 });
    letter(ctx, 'The wheels do not', [0, 0.031], 0.026, IVORY, { ...plain, wide: 0.42 });
    screws(ctx, 0.56, 0.12, 0.009);
  }),
  petals: pane(0.17, 0.08, 900, (ctx) => {
    ctx.fillStyle = shaded(ctx, '#efe0bd', [-0.08, 0.08], [0.08, 0], 1.08, 0.9);
    ctx.fillRect(-0.085, 0, 0.17, 0.08);
    letter(ctx, 'THROW ME', [0, 0.05], 0.027, '#b3273a', { ...heavy, wide: 0.14 });
    letter(ctx, 'gently', [0, 0.022], 0.018, INK, { ...plain, wide: 0.12 });
  }),
  bottle: pane(0.17, 0.08, 900, (ctx) => {
    ctx.fillStyle = shaded(ctx, '#efe0bd', [-0.08, 0.08], [0.08, 0], 1.08, 0.9);
    ctx.fillRect(-0.085, 0, 0.17, 0.08);
    letter(ctx, 'NOT ME', [0, 0.05], 0.027, '#0f5f5a', { ...heavy, wide: 0.14 });
    letter(ctx, 'please', [0, 0.022], 0.018, INK, { ...plain, wide: 0.12 });
  }),
} satisfies Record<string, Picture>;

export const paradePrints = printBook('panem-chariot', pictures);
