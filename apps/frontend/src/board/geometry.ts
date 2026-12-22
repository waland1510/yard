import { GAME_GRAPH } from '@yard/shared-utils';
import { getNode } from '../core/map-data';
import type { MapView } from './use-map-view';

const MARGIN = 130;

export const at = (node: number) => getNode(node) ?? { x: 0, y: 0 };
export const has = (node: number, kind: 'bus' | 'underground' | 'river') =>
  (GAME_GRAPH.get(node)?.[kind]?.length ?? 0) > 0;

/** A smooth line through points: Catmull-Rom, written as the cubic curves SVG understands. */
export function smooth(points: readonly (readonly [number, number])[]): string {
  const p = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  return points.slice(1).reduce((path, end, i) => {
    const [before, from, after] = [p(i - 1), p(i), p(i + 2)];
    const c1 = [from[0] + (end[0] - before[0]) / 6, from[1] + (end[1] - before[1]) / 6];
    const c2 = [end[0] - (after[0] - from[0]) / 6, end[1] - (after[1] - from[1]) / 6];
    return `${path} C ${c1} ${c2} ${end}`;
  }, `M ${points[0]}`);
}

/** A view holding every one of these stops, never closer than `closest` board units across. */
export function frameOf(nodes: Iterable<number>, closest: number): MapView {
  const points = [...nodes].map(at);
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    width: Math.max(closest, right - left + MARGIN),
    height: Math.max(closest, bottom - top + MARGIN),
  };
}
