import { makeRng } from '../three/rng';

export function tornPaper(width: number, height: number, seed: number): string {
  const random = makeRng(seed);
  const [left, top] = [-width / 2, -height / 2];
  const across = Math.max(4, Math.round(width / 6));
  const lower = Array.from({ length: across - 1 }, (_, i) => {
    const x = -left - ((i + 1) / across) * width;
    return `L${x.toFixed(1)} ${(-top + (random() - 0.5) * 3.2).toFixed(1)}`;
  });
  return `M${left} ${(top + random()).toFixed(1)}L${(-left + random()).toFixed(1)} ${top}L${-left} ${-top}${lower.join('')}L${left} ${(-top - random()).toFixed(1)}Z`;
}
