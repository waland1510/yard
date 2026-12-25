import type * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import type { Rect } from './vehicle-atlas';
import { cachedTexture } from './vehicle-kit';

export const PRINT_SHEET = [1024, 512] as const;
export const PRINTS = {
  name: [0, 0, 768, 112],
  engine: [768, 0, 256, 80],
  late: [0, 128, 256, 384],
  hats: [256, 128, 256, 384],
  board: [512, 128, 512, 256],
} as const satisfies Record<string, Rect>;

const DECO = '"Gill Sans", "Gill Sans MT", "Futura", "Helvetica Neue", Arial, sans-serif';

function comet(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, ink: string) {
  ctx.fillStyle = ink;
  for (const [lean, long] of [
    [-0.24, 0.8],
    [0, 1],
    [0.24, 0.8],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI * 0.8 + lean);
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.13);
    ctx.quadraticCurveTo(size * long * 0.6, -size * 0.12, size * long * 1.5, 0);
    ctx.quadraticCurveTo(size * long * 0.6, size * 0.06, 0, size * 0.13);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function poster(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect, title: readonly string[], line: string) {
  ctx.fillStyle = '#12423a';
  ctx.fillRect(x, y, w, h);
  const sky = ctx.createLinearGradient(0, y + 20, 0, y + h * 0.66);
  sky.addColorStop(0, '#1d7a70');
  sky.addColorStop(1, '#f3b45a');
  ctx.fillStyle = sky;
  ctx.fillRect(x + 16, y + 16, w - 32, h * 0.6);
  comet(ctx, x + w * 0.68, y + h * 0.2, 78, '#fff3d2');
  ctx.fillStyle = '#0c2b27';
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h * 0.64);
  ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.46, x + w * 0.62, y + h * 0.56);
  ctx.quadraticCurveTo(x + w * 0.8, y + h * 0.6, x + w - 16, y + h * 0.5);
  ctx.lineTo(x + w - 16, y + h * 0.64);
  ctx.fill();
  ctx.fillStyle = '#f6dfae';
  ctx.font = `700 40px ${DECO}`;
  title.forEach((words, i) => {
    ctx.fillText(words, x + w / 2, y + h * 0.72 + i * 42, w - 36);
  });
  ctx.font = `500 20px ${DECO}`;
  ctx.fillText(line, x + w / 2, y + h - 26, w - 36);
}

export function stationPrints(): THREE.Texture {
  return cachedTexture('comet-line-prints', () =>
    paintTexture(...PRINT_SHEET, (ctx) => {
      ctx.fillStyle = '#0f3a33';
      ctx.fillRect(0, 0, ...PRINT_SHEET);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#e6b45c';
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, 752, 96);
      ctx.fillStyle = '#ffe3a6';
      ctx.font = `600 72px ${DECO}`;
      ctx.fillText('T R I B U T E   T R A I N', 384, 60, 700);

      const [ex, ey, ew, eh] = PRINTS.engine;
      ctx.fillStyle = '#7a2f1c';
      ctx.fillRect(ex, ey, ew, eh);
      ctx.fillStyle = '#ffe3a6';
      ctx.font = `700 46px ${DECO}`;
      ctx.fillText('EARLY BIRD', ex + ew / 2, ey + eh / 2 + 3, ew - 24);

      poster(ctx, PRINTS.late, ['ALWAYS ON', 'SHOW TIME'], 'Never on time');
      poster(ctx, PRINTS.hats, ['TALL HATS', 'TRAVEL FREE'], 'Their owners pay double');

      const [bx, by, bw, bh] = PRINTS.board;
      ctx.fillStyle = '#0c0f10';
      ctx.fillRect(bx, by, bw, bh);
      ctx.font = '700 34px ui-monospace, Menlo, monospace';
      for (const [i, [to, when]] of [
        ['MATINEE', 'NOW'],
        ['ENCORE', 'SOON'],
        ['AFTERPARTY', 'LATE'],
        ['HOME', 'ASK MUM'],
      ].entries()) {
        const row = by + 42 + i * 57;
        ctx.fillStyle = '#ffc45e';
        ctx.textAlign = 'left';
        ctx.fillText(to, bx + 28, row, 270);
        ctx.textAlign = 'right';
        ctx.fillStyle = i === 3 ? '#ff8a5c' : '#8fe0c4';
        ctx.fillText(when, bx + bw - 28, row, 170);
      }
      ctx.textAlign = 'center';
    })
  );
}
