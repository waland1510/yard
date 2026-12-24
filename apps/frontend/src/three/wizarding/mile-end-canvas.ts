import { makeRng, pickFloat } from '../rng';
import { TALL, WIDE } from '../stagecraft/mile-end-paint';

export type Ctx = CanvasRenderingContext2D;

export const INK = '#1a0a12';

export function backdrop(ctx: Ctx, stops: readonly [string, string, string]) {
  const sky = ctx.createLinearGradient(0, 0, WIDE * 0.3, TALL);
  stops.forEach((tone, i) => {
    sky.addColorStop(i / 2, tone);
  });
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDE, TALL);
}

export function brushwork(ctx: Ctx, seed: number, tones: readonly string[], count = 420) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const [x, y, long] = [rng() * WIDE, rng() * TALL, pickFloat(rng, 20, 90)];
    ctx.strokeStyle = tones[i % tones.length];
    ctx.lineWidth = pickFloat(rng, 3, 11);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + long * 0.5, y - pickFloat(rng, -14, 22), x + long, y + pickFloat(rng, -12, 12));
    ctx.stroke();
  }
}
