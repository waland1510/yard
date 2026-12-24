import { makeRng } from './rng';
import { boardSheet, fascia, slice } from './signboards';

type Ctx = CanvasRenderingContext2D;

const BITS = { dial: [0, 192], hills: [196, 476], jug: [480, 636], harbour: [640, 916] } as const;

function dial(ctx: Ctx, size: number) {
  const middle = size / 2;
  ctx.fillStyle = '#efe6cf';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(middle, middle);
  ctx.strokeStyle = '#2a2320';
  for (let hour = 0; hour < 12; hour++) {
    ctx.rotate(Math.PI / 6);
    ctx.lineWidth = hour % 3 === 2 ? 9 : 5;
    ctx.beginPath();
    ctx.moveTo(0, -middle * 0.86);
    ctx.lineTo(0, -middle * 0.62);
    ctx.stroke();
  }
  for (const [angle, reach, wide] of [
    [-1, 0.44, 9],
    [0.9, 0.7, 6],
  ]) {
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(angle) * middle * reach, -Math.cos(angle) * middle * reach);
    ctx.stroke();
  }
}

function landscape(ctx: Ctx, w: number, h: number, seed: number, land: readonly string[]) {
  const rng = makeRng(seed);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#8ea6b4');
  sky.addColorStop(0.55, '#d9c9a4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  land.forEach((colour, layer) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 8; i++) ctx.lineTo((i / 8) * w, h * (0.46 + layer * 0.15 + (rng() - 0.5) * 0.14));
    ctx.lineTo(w, h);
    ctx.fill();
  });
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255, 240, 200, 0.1)' : 'rgba(40, 25, 15, 0.12)';
    ctx.fillRect(rng() * w, rng() * h, 6 + rng() * 18, 2 + rng() * 3);
  }
}

function stillLife(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#3a2c24';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(0, h * 0.68, w, h * 0.32);
  for (const [colour, x, y, rx, ry] of [
    ['#d8cdb4', 0.42, 0.55, 0.16, 0.19],
    ['#b9502f', 0.68, 0.72, 0.09, 0.07],
    ['#c9973c', 0.8, 0.74, 0.08, 0.065],
    ['#c06a78', 0.36, 0.27, 0.13, 0.1],
    ['#e3c9b8', 0.52, 0.22, 0.12, 0.1],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x * w, y * h, rx * w, ry * h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function portobelloSigns() {
  const { texture, rects } = boardSheet({
    books: fascia({ text: 'PORTOBELLO BOOKS', ground: '#143f38', ink: '#dcb866' }),
    records: fascia({ text: 'W11 RECORDS', ground: '#1d2c44', ink: '#e4d4a4' }),
    bakery: fascia({ text: 'THE BAKERY', ground: '#6b2438', ink: '#f0cf8d' }),
    street: {
      tall: 256,
      paint: (ctx, w, h) => {
        ctx.fillStyle = '#f4f1e8';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#20222a';
        ctx.lineWidth = 7;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#20222a';
        ctx.font = 'bold 98px Arial, sans-serif';
        ctx.fillText('PORTOBELLO ROAD', 44, 104, 720);
        ctx.fillStyle = '#b3202c';
        ctx.fillText('W11', 804, 104, 180);
        ctx.fillStyle = '#20222a';
        ctx.font = 'bold 42px Arial, sans-serif';
        ctx.fillText('ROYAL BOROUGH OF KENSINGTON AND CHELSEA', 44, 200, 930);
      },
    },
    bits: {
      tall: 192,
      paint: (ctx, _, h) => {
        const cell = ([from, to]: readonly [number, number], draw: (width: number) => void) => {
          ctx.save();
          ctx.translate(from, 0);
          ctx.beginPath();
          ctx.rect(0, 0, to - from, h);
          ctx.clip();
          draw(to - from);
          ctx.restore();
        };
        cell(BITS.dial, () => dial(ctx, h));
        cell(BITS.hills, (width) => landscape(ctx, width, h, 11, ['#7c8a6a', '#5d6b45', '#46502f']));
        cell(BITS.jug, (width) => stillLife(ctx, width, h));
        cell(BITS.harbour, (width) => landscape(ctx, width, h, 29, ['#6d8894', '#4d6b78', '#39525e']));
      },
    },
  });
  const bit = ([from, to]: readonly [number, number]) => slice(rects.bits, from / 1024, to / 1024);
  return {
    texture,
    boards: rects,
    street: rects.street,
    bits: { dial: bit(BITS.dial), views: [bit(BITS.hills), bit(BITS.jug), bit(BITS.harbour)] },
  };
}
