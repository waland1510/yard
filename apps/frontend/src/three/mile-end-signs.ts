import { boardSheet, fascia, slice } from './signboards';

const half = (left: ReturnType<typeof fascia>, right: ReturnType<typeof fascia>) => ({
  tall: Math.max(left.tall, right.tall),
  paint(ctx: CanvasRenderingContext2D, w: number, h: number) {
    for (const [i, board] of [left, right].entries()) {
      ctx.save();
      ctx.translate((i * w) / 2, 0);
      ctx.beginPath();
      ctx.rect(0, 0, w / 2, h);
      ctx.clip();
      board.paint(ctx, w / 2, h);
      ctx.restore();
    }
  },
});

export function mileEndSigns() {
  const { texture, rects } = boardSheet({
    canal: fascia({ text: 'REGENT’S CANAL', ground: '#1a2a3a', ink: '#e6d7ae' }),
    left: fascia({ text: 'TANSLEY’S  WHARF', ground: '#23231f', ink: '#d9d0b6', line: '#23231f' }),
    right: fascia({ text: 'HALLAM & ROWE · TIMBER', ground: '#23231f', ink: '#d9d0b6', line: '#23231f' }),
    boats: half(
      fascia({ text: 'KITTIWAKE', ground: '#7c2a22', ink: '#ecdcae', line: '#7c2a22', tall: 128 }),
      fascia({ text: 'MARIGOLD', ground: '#1d3350', ink: '#ecdcae', line: '#1d3350', tall: 128 })
    ),
    lock: fascia({ text: 'MILE END LOCK', ground: '#141518', ink: '#ece6d4', tall: 96 }),
  });
  return { texture, boards: rects, boats: [slice(rects.boats, 0, 0.5), slice(rects.boats, 0.5, 1)] as const };
}
