import { makeRng } from './rng';
import type { Ctx } from './street-atlas';

type Vein = readonly [ink: string, width: number, count: number];

const VEINS: readonly Vein[] = [
  ['rgba(255, 255, 255, 0.28)', 5, 12],
  ['rgba(60, 50, 48, 0.16)', 7, 9],
  ['rgba(40, 30, 30, 0.34)', 1.4, 16],
  ['rgba(255, 255, 255, 0.6)', 1.2, 14],
];

export function surfaceOfStone(ctx: Ctx, w: number, h: number) {
  const rng = makeRng(1212);
  ctx.fillStyle = '#d6d2cc';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 50; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.07)' : 'rgba(50, 40, 40, 0.06)';
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, 18 + rng() * 60, 8 + rng() * 26, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [ink, width, count] of VEINS) {
    ctx.strokeStyle = ink;
    for (let i = 0; i < count; i++) {
      let [x, y] = [rng() * w * 1.3 - w * 0.3, rng() * h];
      ctx.lineWidth = width * (0.5 + rng());
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += 8 + rng() * 26;
        y += (rng() - 0.3) * 34;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
}

/** Dressed blocks of pale stone, for the tier that carves nothing. */
export function travertine(ctx: Ctx, size: number) {
  const rng = makeRng(74);
  const [rows, columns] = [6, 3];
  ctx.fillStyle = '#f3ede2';
  ctx.fillRect(0, 0, size, size);
  for (let r = 0; r < rows; r++)
    for (let c = -1; c < columns; c++) {
      const [x, y] = [((c + (r % 2) * 0.5) * size) / columns, (r * size) / rows];
      const tone = Math.round(236 + rng() * 16);
      ctx.fillStyle = `rgb(${tone}, ${tone - 4}, ${tone - 14})`;
      ctx.fillRect(x + 1, y + 1, size / columns - 2, size / rows - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(x + 1, y + 1, size / columns - 2, 2);
      ctx.fillStyle = 'rgba(80, 62, 44, 0.22)';
      ctx.fillRect(x + 1, y + size / rows - 3, size / columns - 2, 2);
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = 'rgba(120, 96, 66, 0.12)';
        ctx.fillRect(x + rng() * (size / columns) * 0.7, y + rng() * (size / rows), 10 + rng() * 40, 1.5);
      }
    }
}
