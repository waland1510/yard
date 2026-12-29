import { line, oval, type Spot, shaded, tone } from './painted-people';
import type { Picture } from './print-book';
import { makeRng } from './rng';
import { write } from './stock-art';
import type { Ctx } from './street-atlas';

export const SANS = '"Gill Sans", "Gill Sans MT", "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const [INK, PAPER, RED, NAVY] = ['#23211f', '#f2ebd9', '#a3231f', '#1d2f52'];

interface Lettering {
  face: string;
  weight: number;
  wide: number;
}

export const letter = (
  ctx: Ctx,
  text: string,
  at: Spot,
  size: number,
  ink: string,
  { face, weight, wide }: Lettering
) => write(ctx, text, at, size, ink, wide, `${weight} 40px ${face}`);

export const pane = (wide: number, tall: number, scale: number, draw: Picture['draw']): Picture => ({
  wide,
  tall,
  scale,
  draw,
});

export function speckle(ctx: Ctx, seed: number, wide: number, tall: number, count: number, inks: readonly string[]) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = inks[i % inks.length];
    const size = 0.0012 + rng() ** 2 * 0.0035;
    ctx.fillRect((rng() - 0.5) * wide, rng() * tall, size * (1 + rng() * 2), size);
  }
}

export function screws(ctx: Ctx, wide: number, tall: number, inset = 0.014, metal = '#b9a468') {
  for (const x of [-1, 1])
    for (const y of [inset, tall - inset]) {
      const at: Spot = [x * (wide / 2 - inset), y];
      oval(ctx, tone(metal, 0.5), [at[0] + 0.0012, at[1] - 0.0014], 0.0055, 0.0055);
      oval(ctx, tone(metal, 1.1), at, 0.005, 0.005);
      line(ctx, tone(metal, 0.35), 0.0014, [
        [at[0] - 0.003, at[1] - 0.002],
        [at[0] + 0.003, at[1] + 0.002],
      ]);
    }
}

export function enamel(ctx: Ctx, wide: number, tall: number, ground: string, edge: string) {
  ctx.fillStyle = edge;
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.08, 0.86);
  ctx.fillRect(-wide / 2 + 0.006, 0.006, wide - 0.012, tall - 0.012);
}

export function paragraph(
  ctx: Ctx,
  lines: readonly string[],
  top: number,
  size: number,
  gap: number,
  wide: number,
  ink = INK
) {
  for (const [i, words] of lines.entries())
    letter(ctx, words, [0, top - i * gap], size, ink, { face: SANS, weight: 500, wide });
}

export const strip = (words: string, wide: number, tall: number, ground: string, ink: string) => (ctx: Ctx) => {
  enamel(ctx, wide, tall, ground, tone(ink, 0.9));
  letter(ctx, words, [0, tall / 2], tall * 0.52, ink, { face: SANS, weight: 700, wide: wide * 0.86 });
  screws(ctx, wide, tall, Math.min(0.014, tall * 0.22));
};

export function grain(
  ctx: Ctx,
  seed: number,
  [x, y, w, h]: readonly [number, number, number, number],
  wood: string,
  upright = true
) {
  const rng = makeRng(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = shaded(ctx, wood, [x, y + h], [x + w, y], 1.14, 0.78);
  ctx.fillRect(x, y, w, h);
  const [along, across] = upright ? [h, w] : [w, h];
  for (let i = 0; i < across * 150; i++) {
    const off = rng() * across;
    const from = rng() * along * 0.6;
    const points = [0, 1, 2, 3].map((k): Spot => {
      const [run, sway] = [from + (k / 3) * along * 0.5, off + Math.sin(k * 1.7 + i) * 0.003];
      return upright ? [x + sway, y + run] : [x + run, y + sway];
    });
    line(ctx, i % 3 ? tone(wood, 0.5, 0.36) : tone(wood, 1.5, 0.3), 0.0018, points);
  }
  ctx.restore();
}
