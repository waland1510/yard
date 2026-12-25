import type { Ctx, Painter } from '../street-atlas';

type Rider = 'toque' | 'raccoon' | 'asleep' | 'tall' | 'beard' | 'hockey';

const INK = '#3a2a24';

function blob(ctx: Ctx, colour: string, x: number, y: number, rx: number, ry: number, lean = 0) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, lean, 0, Math.PI * 2);
  ctx.fill();
}

const DRAWN: Record<Rider, (ctx: Ctx, x: number, floor: number, s: number) => void> = {
  toque: (ctx, x, floor, s) => {
    blob(ctx, '#46566b', x, floor, s * 0.34, s * 0.42);
    blob(ctx, INK, x, floor - s * 0.5, s * 0.17, s * 0.2);
    blob(ctx, '#b3262a', x, floor - s * 0.62, s * 0.19, s * 0.13);
    blob(ctx, '#f2e6c8', x, floor - s * 0.77, s * 0.06, s * 0.06);
  },
  raccoon: (ctx, x, floor, s) => {
    blob(ctx, '#b08a58', x, floor, s * 0.3, s * 0.3);
    for (const side of [-1, 1]) blob(ctx, '#2a2527', x + side * s * 0.14, floor - s * 0.52, s * 0.07, s * 0.09);
    blob(ctx, '#77726f', x, floor - s * 0.36, s * 0.22, s * 0.18);
    blob(ctx, '#1d1b1d', x, floor - s * 0.37, s * 0.19, s * 0.07);
    for (const side of [-1, 1]) blob(ctx, '#fff6da', x + side * s * 0.08, floor - s * 0.375, s * 0.028, s * 0.028);
  },
  asleep: (ctx, x, floor, s) => {
    blob(ctx, '#6b4a5e', x, floor, s * 0.36, s * 0.4);
    blob(ctx, INK, x + s * 0.16, floor - s * 0.38, s * 0.18, s * 0.17, 0.6);
    ctx.fillStyle = '#7a4a2a';
    ctx.font = `700 ${s * 0.24}px "Gill Sans", "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('z Z', x + s * 0.3, floor - s * 0.72);
  },
  tall: (ctx, x, floor, s) => {
    blob(ctx, '#3f5a4c', x, floor, s * 0.3, s * 0.62);
    blob(ctx, INK, x, floor - s * 0.76, s * 0.15, s * 0.18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.24, floor - s * 0.3);
    ctx.lineTo(x + s * 0.32, floor - s * 1.1);
    ctx.stroke();
  },
  beard: (ctx, x, floor, s) => {
    blob(ctx, '#5b6b3f', x, floor, s * 0.36, s * 0.42);
    blob(ctx, '#efe9dc', x, floor - s * 0.28, s * 0.18, s * 0.34);
    blob(ctx, INK, x, floor - s * 0.56, s * 0.16, s * 0.17);
  },
  hockey: (ctx, x, floor, s) => {
    blob(ctx, '#2f6f8f', x, floor, s * 0.4, s * 0.46);
    blob(ctx, INK, x, floor - s * 0.54, s * 0.17, s * 0.2);
    ctx.strokeStyle = '#c98a3a';
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.38, floor - s * 0.1);
    ctx.lineTo(x - s * 0.24, floor - s * 0.92);
    ctx.lineTo(x - s * 0.02, floor - s * 0.98);
    ctx.stroke();
  },
};

function lamplight(ctx: Ctx, w: number, h: number) {
  const inside = ctx.createLinearGradient(0, 0, 0, h);
  inside.addColorStop(0, '#ffe9bd');
  inside.addColorStop(0.55, '#f7c987');
  inside.addColorStop(1, '#b77a45');
  ctx.fillStyle = inside;
  ctx.fillRect(0, 0, w, h);
}

export const riders =
  (who: readonly [Rider, Rider]): Painter =>
  (ctx, _, w, h) => {
    lamplight(ctx, w, h);
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(0, h * 0.13, w, h * 0.035);
    who.forEach((rider, i) => {
      DRAWN[rider](ctx, w * (0.28 + i * 0.44), h * 1.02, h * 0.68);
    });
  };

const PARTY: readonly Rider[] = ['toque', 'tall', 'raccoon', 'hockey', 'asleep', 'beard', 'raccoon', 'toque'];
const PANES = 6;

export const saloon: Painter = (ctx, _, w, h) => {
  lamplight(ctx, w, h);
  PARTY.forEach((rider, i) => {
    DRAWN[rider](ctx, ((i + 0.5) / PARTY.length) * w, h * 1.04, h * 0.66);
  });
  ctx.fillStyle = '#f6f3ea';
  for (let i = 0; i <= PANES; i++) ctx.fillRect((i / PANES) * w - 5, 0, 10, h);
};
