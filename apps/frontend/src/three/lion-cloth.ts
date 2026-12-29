import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';
import { cachedTexture } from './vehicle-kit';

export const CLOTH = { long: 2.56, side: 0.88, fringe: 0.18 } as const;

const MASK = { round: 2.5, tall: 0.62 } as const;
const [MASK_WIDTH, MASK_HEIGHT, MARGIN] = [1024, 256, 8];
const PER_METRE = MASK_WIDTH / MASK.round;
export const PAINTED = MASK_HEIGHT / (MASK_HEIGHT + MARGIN);

const [SCARLET, FLAME, GOLD, JADE, INK] = ['#a5121d', '#cf3a1b', '#dfa63c', '#12705f', '#3a0610'];
const WOOL = ['#e9e2cd', '#d8cfb4', '#f3eedf', '#c9bd9c'];
const FURS = [0.6, 1.12, 1.62];

type Ink = CanvasRenderingContext2D;

function oval(ctx: Ink, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function scales(ctx: Ink) {
  const [step, wide] = [0.084, 0.098];
  for (let row = Math.ceil(CLOTH.long / step); row >= 0; row--) {
    for (let column = 0; column <= CLOTH.side / wide + 1; column++) {
      const [x, y] = [row * step, (column + (row % 2) / 2) * wide];
      oval(ctx, x + 0.012, y, 0.079, 0.058, 'rgba(38, 0, 8, 0.45)');
      oval(ctx, x, y, 0.076, 0.054, GOLD);
      oval(ctx, x - 0.004, y, 0.066, 0.046, FLAME);
      oval(ctx, x - 0.01, y, 0.058, 0.04, SCARLET);
      oval(ctx, x + 0.026, y, 0.013, 0.01, GOLD);
      oval(ctx, x + 0.026, y, 0.0075, 0.006, JADE);
    }
  }
}

function flame(ctx: Ink, long: number, wide: number, fill: string) {
  ctx.beginPath();
  ctx.moveTo(0, -wide);
  ctx.bezierCurveTo(long * 0.45, -wide * 1.5, long * 0.6, wide * 0.4, long, wide * 0.5);
  ctx.bezierCurveTo(long * 0.6, wide * 1.3, long * 0.3, wide * 1.5, 0, wide);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function flames(ctx: Ink, count: number, from: number, long: number, wide: number, fills: readonly string[]) {
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate((i / count) * Math.PI * 2 + 0.2);
    ctx.translate(from, 0);
    flame(ctx, long * (i % 2 ? 0.8 : 1), wide, fills[i % fills.length]);
    ctx.restore();
  }
}

export const lionFace = () =>
  cachedTexture('lion-face', () =>
    paintTexture(MASK_WIDTH, MASK_HEIGHT + MARGIN, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, MASK_WIDTH, MARGIN);
      ctx.setTransform(PER_METRE, 0, 0, -PER_METRE, MASK_WIDTH / 2, MASK_HEIGHT + MARGIN);
      ctx.beginPath();
      ctx.rect(-MASK.round / 2, 0, MASK.round, MASK.tall);
      ctx.clip();
      ctx.fillStyle = SCARLET;
      ctx.fillRect(-MASK.round / 2, 0, MASK.round, MASK.tall);
      [ctx.strokeStyle, ctx.lineWidth] = [INK, 0.006];
      for (const side of [-1, 1]) {
        for (const [x, y, size] of [
          [1.1, 0.42, 1],
          [0.92, 0.14, 1.1],
          [0.66, 0.44, 0.8],
          [0.6, 0.08, 0.7],
        ]) {
          ctx.save();
          ctx.translate(side * x, y);
          ctx.scale(side * size, size);
          flames(ctx, 7, 0.05, 0.13, 0.026, [GOLD, FLAME]);
          oval(ctx, 0, 0, 0.056, 0.056, GOLD);
          oval(ctx, 0, 0, 0.04, 0.04, JADE);
          oval(ctx, 0, 0, 0.02, 0.02, GOLD);
          ctx.restore();
        }
        ctx.save();
        ctx.translate(side * 0.207, 0.3);
        ctx.scale(side, 1);
        flames(ctx, 13, 0.1, 0.15, 0.024, [GOLD, JADE, '#e9e2cd']);
        oval(ctx, 0, 0, 0.135, 0.135, INK);
        oval(ctx, 0, 0, 0.13, 0.13, GOLD);
        ctx.restore();
      }
      for (let i = 0; i < 6; i++) {
        const y = 0.34 + i * 0.05;
        for (const [grow, fill] of [
          [0.006, INK],
          [0, i % 2 ? JADE : GOLD],
        ] as const) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(-0.075 - grow, y - 0.004 - grow);
          ctx.lineTo(0, y + 0.024 - grow);
          ctx.lineTo(0.075 + grow, y - 0.004 - grow);
          ctx.lineTo(0.075 + grow, y + 0.02 + grow);
          ctx.lineTo(0, y + 0.05 + grow);
          ctx.lineTo(-0.075 - grow, y + 0.02 + grow);
          ctx.fill();
        }
      }
      oval(ctx, 0, 0.03, 0.27, 0.078, INK);
      oval(ctx, 0, 0.028, 0.26, 0.07, GOLD);
      oval(ctx, 0, 0.022, 0.245, 0.06, '#e9e2cd');
      for (let i = 0; i < 12; i++) {
        const x = (0.1 + (i % 6) * 0.022) * (i < 6 ? 1 : -1);
        oval(ctx, x, 0.024 + 0.014 * (i % 3), 0.0045, 0.0045, INK);
      }
    })
  );

function strand(
  ctx: Ink,
  from: readonly [number, number],
  to: readonly [number, number],
  colour: string,
  wide: number
) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
}

function wool(ctx: Ink, random: () => number, along: boolean, at: number, reach: number, until: number) {
  for (let s = 0; s < until; s += 0.0055) {
    const colour = WOOL[Math.floor(random() * WOOL.length)];
    const out = at + reach * (0.62 + 0.38 * random());
    const off = s + (random() - 0.5) * 0.014;
    if (along) strand(ctx, [s, at], [off, out], colour, 0.008);
    else strand(ctx, [at, s], [out, off], colour, 0.008);
  }
}

function braid(ctx: Ink, along: boolean, at: number, wide: number, until: number) {
  const box = (from: number, size: number, fill: string) => {
    ctx.fillStyle = fill;
    if (along) ctx.fillRect(0, from, until, size);
    else ctx.fillRect(from, 0, size, until);
  };
  box(at, wide, INK);
  box(at + wide * 0.08, wide * 0.84, GOLD);
  box(at + wide * 0.26, wide * 0.48, SCARLET);
  for (let s = 0.03; s < until; s += 0.066) {
    const [x, y] = along ? [s, at + wide / 2] : [at + wide / 2, s];
    oval(ctx, x, y, along ? 0.02 : wide * 0.17, along ? wide * 0.17 : 0.02, GOLD);
  }
}

export const lionCloth = () =>
  cachedTexture('lion-cloth', () => {
    const { long, side, fringe } = CLOTH;
    return paintTexture(1024, 512, (ctx) => {
      const random = makeRng(88);
      ctx.setTransform(1024 / long, 0, 0, -512 / (side + fringe), 0, 512);
      ctx.fillStyle = SCARLET;
      ctx.fillRect(0, 0, long, side);
      scales(ctx);
      for (const at of FURS) {
        braid(ctx, false, at - 0.045, 0.045, side);
        ctx.fillStyle = 'rgba(38, 0, 8, 0.4)';
        ctx.fillRect(at, 0, 0.1, side);
        wool(ctx, random, false, at, 0.09, side);
      }
      braid(ctx, true, -0.045, 0.09, long);
      const [hem, end] = [side - 0.075, long - fringe];
      braid(ctx, true, hem, 0.075, long);
      braid(ctx, false, end - 0.075, 0.075, side);
      ctx.clearRect(0, side, long, fringe);
      ctx.clearRect(end, 0, fringe, side + fringe);
      // Clear pixels need the colour of the wool, or every strand gets a dark edge.
      ctx.fillStyle = 'rgba(224, 215, 190, 0.05)';
      ctx.fillRect(0, side, long, fringe);
      ctx.fillRect(end, 0, fringe, side + fringe);
      wool(ctx, random, true, side - 0.006, fringe, end + fringe * 0.7);
      wool(ctx, random, false, end - 0.006, fringe, side + fringe * 0.7);
    });
  });
