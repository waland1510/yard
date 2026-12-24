import { makeRng } from '../rng';
import type { Piece } from './piccadilly-circus-living';

export type Ctx = CanvasRenderingContext2D;
export type Spot = readonly [x: number, y: number];

export function blob(c: Ctx, fill: string | CanvasGradient, points: readonly Spot[]) {
  const middle = ([ax, ay]: Spot, [bx, by]: Spot): Spot => [(ax + bx) / 2, (ay + by) / 2];
  c.beginPath();
  c.moveTo(...middle(points[points.length - 1], points[0]));
  points.forEach((point, i) => {
    c.quadraticCurveTo(...point, ...middle(point, points[(i + 1) % points.length]));
  });
  c.fillStyle = fill;
  c.fill();
}

export function shaded(c: Ctx, [x0, y0, x1, y1]: readonly number[], ...stops: string[]) {
  const wash = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((colour, i) => {
    wash.addColorStop(i / (stops.length - 1), colour);
  });
  return wash;
}

export function oval(c: Ctx, fill: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, turn = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

export function line(c: Ctx, colour: string, width: number, points: readonly Spot[]) {
  c.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

export const placed = (c: Ctx, x: number, y: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  draw();
  c.restore();
};

/** A piece that is painted on a head and turns with it about the neck. All in pixels of the head's own cell. */
export const onHead = (cell: Piece['cell'], at: Spot, [neckX, neckY]: Spot, [x, y]: Spot, pixels: number): Piece => ({
  cell,
  at,
  size: [cell[2] / pixels, cell[3] / pixels],
  pivot: [(neckX - x) / cell[2] + 0.5, (y - neckY) / cell[3] + 0.5],
});

/** Streaks of a dry brush over whatever is painted already, and nowhere else. */
export function brushwork(c: Ctx, [width, height]: readonly [number, number], seed: number, strength = 1) {
  const rng = makeRng(seed);
  c.save();
  c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 5200; i++) {
    const [x, y, long, turn] = [rng() * width, rng() * height, 14 + rng() * 46, rng() * 0.9 - 0.2];
    c.globalAlpha = (0.03 + rng() * 0.055) * strength;
    line(c, i % 2 ? '#fff1d6' : '#1a0c12', 2 + rng() * 5, [
      [x, y],
      [x + Math.cos(turn) * long, y + Math.sin(turn) * long],
    ]);
  }
  c.restore();
}

export function ruff(c: Ctx, x: number, y: number, r: number, squash: number, tone: string) {
  for (const [scale, colour] of [
    [1, '#a99a84'],
    [0.94, tone],
  ] as const)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      oval(c, colour, x + Math.cos(a) * r * scale, y + Math.sin(a) * r * squash * scale, r * 0.2, r * 0.17, a);
    }
  oval(c, tone, x, y, r * 0.94, r * squash * 0.94);
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * Math.PI * 2;
    line(c, 'rgba(126, 108, 92, 0.6)', 2.5, [
      [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * squash * 0.5],
      [x + Math.cos(a) * r, y + Math.sin(a) * r * squash],
    ]);
  }
}

/** Paints one cell of a sheet, from its own corner, without touching its neighbours. */
export const stamped = (c: Ctx, [x, y, w, h]: Piece['cell'], draw: () => void) =>
  placed(c, x, y, () => {
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw();
  });
