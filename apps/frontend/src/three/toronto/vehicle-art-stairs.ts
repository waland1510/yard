import type * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { Ctx } from '../street-atlas';
import { cachedTexture } from '../vehicle-kit';
import { mask } from './vehicle-art';

/** Metres, as the picture hangs in the doorway. */
export const STAIRWELL = { half: 1.7, tall: 2.6 } as const;
const [WIDTH, HEIGHT] = [680, 520];
const SCALE = WIDTH / (STAIRWELL.half * 2);
const FAR_END = 0.36;
const FLIGHT = 15;

const share = (step: number) => 1 / (1 + 0.2 * step);
type Spot = readonly [x: number, y: number];

const at = (x: number, y: number, step: number): Spot => {
  const k = share(step);
  return [WIDTH / 2 + x * k * SCALE, HEIGHT - (FAR_END + (y - FAR_END) * k) * SCALE];
};

function shape(ctx: Ctx, fill: string, spots: readonly Spot[]) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const [i, [x, y]] of spots.entries()) i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  ctx.closePath();
  ctx.fill();
}

const dimmed = ([r, g, b]: readonly number[], light: number) =>
  `rgb(${[r, g, b].map((part) => Math.round(Math.min(255, part * light))).join(', ')})`;

const TILE = [238, 206, 128];
const BAND = [31, 128, 132];
const CEILING = [196, 190, 176];
const TREAD = [150, 146, 138];
const COMB = [104, 110, 116];

function flight(ctx: Ctx) {
  const { half, tall } = STAIRWELL;
  for (let i = FLIGHT - 1; i >= 0; i--) {
    const light = 0.5 + 0.5 * (i / FLIGHT) ** 1.4 + (i % 4 === 1 ? 0.14 : 0);
    const strip = (from: Spot, to: Spot, tone: readonly number[], more = 1) =>
      shape(ctx, dimmed(tone, light * more), [
        at(from[0], from[1], i),
        at(to[0], to[1], i),
        at(to[0], to[1], i + 1.02),
        at(from[0], from[1], i + 1.02),
      ]);
    strip([-half, tall], [half, tall], CEILING, 0.8);
    if (i % 4 === 1) strip([-0.7, tall], [0.7, tall], [255, 240, 205], 2);
    for (const side of [-1, 1]) {
      strip([side * half, 0], [side * half, tall], TILE, i % 2 ? 1 : 0.94);
      strip([side * half, 0.95], [side * half, 1.4], BAND);
    }
    strip([-half, 0], [-0.1, 0], COMB, i % 2 ? 1.3 : 0.6);
    strip([0.1, 0], [half, 0], TREAD, i % 2 ? 1.3 : 0.7);
    strip([-0.1, 0], [0.1, 0], [70, 72, 76]);
    ctx.strokeStyle = 'rgba(255, 204, 74, 0.9)';
    ctx.lineWidth = 5 * share(i);
    ctx.beginPath();
    for (const [from, to] of [
      [-half, -0.1],
      [0.1, half],
    ]) {
      ctx.moveTo(...at(from, 0, i));
      ctx.lineTo(...at(to, 0, i));
    }
    ctx.stroke();
  }
}

function handrails(ctx: Ctx) {
  for (const x of [-1.6, -0.1, 0.1, 1.6]) {
    ctx.strokeStyle = '#17191c';
    for (let i = 0; i < FLIGHT; i++) {
      ctx.lineWidth = 15 * share(i);
      ctx.beginPath();
      ctx.moveTo(...at(x, 0.86, i));
      ctx.lineTo(...at(x, 0.86, i + 1.1));
      ctx.stroke();
    }
  }
}

/** The way down, already fallen into perspective: the ground under a station can't be dug up. */
export function stairwellArt(): THREE.Texture {
  return cachedTexture('toronto-stairwell', () =>
    paintTexture(WIDTH, HEIGHT, (ctx) => {
      ctx.fillStyle = '#ffe9b8';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      flight(ctx);
      const [x, y] = at(0, STAIRWELL.tall * 0.24, FLIGHT);
      mask(ctx, x, y + 4, 44);
      handrails(ctx);
    })
  );
}
