import type { UvRect } from '../mesh-batch';
import type { Outlook } from '../room-glass';
import type { Ctx, Painter } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';

function waiting(ctx: Ctx, x: number, floor: number, tall: number, coat: string) {
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(x, floor - tall * 0.52, tall * 0.13, tall * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - tall * 0.08, floor - tall * 0.4, tall * 0.16, tall * 0.4);
  ctx.fillStyle = '#3a2a24';
  ctx.beginPath();
  ctx.arc(x, floor - tall * 0.9, tall * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

export const lobby: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    const wall = layer.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#ffe3b0');
    wall.addColorStop(1, layer === ctx ? '#a8743f' : '#6f4a26');
    layer.fillStyle = wall;
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = layer === ctx ? '#5d4430' : '#2c1f15';
    layer.fillRect(0, h * 0.84, w, h * 0.16);
    layer.fillStyle = '#fff6df';
    for (let i = 0; i < 6; i++) layer.fillRect(w * (0.05 + i * 0.165), h * 0.05, w * 0.09, h * 0.035);
    for (let i = 0; i < 3; i++) {
      const x = w * (0.16 + i * 0.29);
      layer.fillStyle = layer === ctx ? '#6d757c' : '#33383c';
      layer.fillRect(x, h * 0.28, w * 0.11, h * 0.56);
      layer.fillStyle = '#1c2228';
      layer.fillRect(x + w * 0.053, h * 0.28, w * 0.004, h * 0.56);
      layer.fillStyle = '#c23a2a';
      layer.fillRect(x + w * 0.02, h * 0.44, w * 0.07, h * 0.12);
    }
    for (const [at, coat] of [
      [0.08, '#2f6f8f'],
      [0.34, '#8c3a2c'],
      [0.38, '#3f5a4c'],
      [0.65, '#5a4a6e'],
      [0.93, '#46566b'],
    ] as const)
      waiting(layer, w * at, h * 0.9, h * 0.48, coat);
  }
};

const LIT: Outlook = { kind: 'office', room: [6, 3.2, 7, 0.05], panes: [1, 1], light: 1, warmth: 0.85, drapes: 0 };

export const strip = ([l, b, r, t]: UvRect, from: number, to: number): UvRect => [
  l + (r - l) * from,
  b,
  l + (r - l) * to,
  t,
];

export function behindGlass(
  kit: StreetKit,
  picture: UvRect,
  at: Point,
  size: readonly [width: number, height: number],
  outlook: Partial<Outlook> = {}
) {
  if (kit.fine) kit.room({ ...LIT, ...outlook }, at, size);
  else kit.pane(picture, ...at, ...size);
}
