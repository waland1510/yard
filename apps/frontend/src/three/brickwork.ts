import { makeRng } from './rng';
import { type WallPainter, wallOf } from './wall-relief';

export function brickwork(seed: number, mortar: string, soot = 0): WallPainter {
  return wallOf({ kind: 'brick', seed, mortar }, (ctx, size) => {
    const rng = makeRng(seed);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);
    const rows = 40;
    const h = size / rows;
    const pair = size / 10;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * pair * 0.5;
      for (let c = -1; c <= 10; c++) {
        for (const [from, wide] of [
          [0, 0.66],
          [0.66, 0.34],
        ]) {
          const tone = 196 + Math.floor(rng() * 56);
          ctx.fillStyle = `rgb(${tone}, ${tone - 6 - Math.floor(rng() * 16)}, ${tone - 14 - Math.floor(rng() * 16)})`;
          ctx.fillRect(c * pair + shift + from * pair + 1, r * h + 1, wide * pair - 2, h - 2.2);
        }
      }
    }
    for (let i = 0; i < soot; i++) {
      ctx.fillStyle = 'rgba(40, 30, 34, 0.05)';
      ctx.beginPath();
      ctx.ellipse(rng() * size, rng() * size, 30 + rng() * 70, 16 + rng() * 40, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
