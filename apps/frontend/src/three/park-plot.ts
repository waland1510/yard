const PLOT = { side: 1, from: 7.75, to: 14.65, back: 12.9 } as const;

export const onPlot = (side: number, out: number, wide = 0) =>
  side === PLOT.side && out > PLOT.from - wide && out < PLOT.to + wide;

export const behindPlot = (side: number, out: number, depth: number, wide: number) =>
  onPlot(side, out, wide) ? Math.max(depth, PLOT.back + wide) : depth;

export function railedOff(side: number, from: number, to: number): (readonly [near: number, far: number])[] {
  if (side !== PLOT.side) return [[from, to]];
  return [
    [from, PLOT.from],
    [PLOT.to, to],
  ];
}
