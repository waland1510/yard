import { boardSheet, fascia, slice } from './signboards';

type Ctx = CanvasRenderingContext2D;

function openBook(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#1b2c3d';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c8a45c';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? '#eadfc4' : '#f6eed8';
    ctx.beginPath();
    ctx.moveTo(w / 2, h * 0.4);
    ctx.quadraticCurveTo(w / 2 + side * w * 0.2, h * 0.3, w / 2 + side * w * 0.36, h * 0.38);
    ctx.lineTo(w / 2 + side * w * 0.36, h * 0.66);
    ctx.quadraticCurveTo(w / 2 + side * w * 0.2, h * 0.58, w / 2, h * 0.68);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 45, 30, 0.5)';
    ctx.lineWidth = 3;
    for (let line = 0; line < 4; line++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + side * w * 0.05, h * (0.45 + line * 0.055));
      ctx.lineTo(w / 2 + side * w * 0.31, h * (0.42 + line * 0.055));
      ctx.stroke();
    }
  }
}

export function maryleboneSigns() {
  const { texture, rects } = boardSheet({
    cafe: fascia({ text: 'C A F É   L A R K', ground: '#10352f', ink: '#ecd295' }),
    bakery: fascia({ text: 'R O S E   &   R Y E', ground: '#561c2a', ink: '#f0d29a' }),
    books: fascia({ text: 'FOLIO & WREN · BOOKSELLERS', ground: '#1b2c3d', ink: '#e2c27a' }),
    hanging: {
      tall: 256,
      paint: (ctx, _, h) => {
        ctx.beginPath();
        ctx.rect(0, 0, 224, h);
        ctx.clip();
        openBook(ctx, 224, h);
      },
    },
  });
  return { texture, boards: rects, book: slice(rects.hanging, 0, 224 / 1024) };
}
