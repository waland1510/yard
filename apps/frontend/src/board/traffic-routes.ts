import { ALL_EDGES, ALL_NODE_IDS, type GraphEdge } from '../game/london-coords';
import { at } from './geometry';
import type { MapView } from './use-map-view';

export type RideKind = GraphEdge['kind'];
export interface Trip {
  from: number;
  to: number;
}

const LINES: Record<RideKind, Map<number, number[]>> = {
  taxi: new Map(),
  bus: new Map(),
  underground: new Map(),
  river: new Map(),
};
for (const { a, b, kind } of ALL_EDGES) {
  LINES[kind].set(a, [...(LINES[kind].get(a) ?? []), b]);
  LINES[kind].set(b, [...(LINES[kind].get(b) ?? []), a]);
}

/** Board units a second: a stroll, so that nothing on the board looks like somebody's move. */
const PACE: Record<RideKind, number> = { taxi: 19, bus: 14, underground: 30, river: 10 };
const DWELL_S = 1.6;

const inView = (node: number, view: MapView) =>
  Math.abs(at(node).x - view.x) <= view.width / 2 && Math.abs(at(node).y - view.y) <= view.height / 2;
const pick = <T>(from: readonly T[], random: () => number): T | undefined => from[Math.floor(random() * from.length)];

export function setOff(kind: RideKind, view: MapView, random: () => number): Trip | null {
  const trips = ALL_NODE_IDS.filter((node) => inView(node, view)).flatMap((from) =>
    (LINES[kind].get(from) ?? []).filter((to) => inView(to, view)).map((to) => ({ from, to }))
  );
  return pick(trips, random) ?? null;
}

/** On from where the last ride ended: not straight back unless the line ends there. */
export function carryOn(kind: RideKind, { from, to }: Trip, view: MapView, random: () => number): Trip | null {
  if (!inView(to, view)) return setOff(kind, view, random);
  const ways = (LINES[kind].get(to) ?? []).filter((next) => inView(next, view));
  const onward = pick(
    ways.filter((next) => next !== from),
    random
  );
  if (onward !== undefined) return { from: to, to: onward };
  return ways.length > 0 ? { from: to, to: from } : setOff(kind, view, random);
}

export function secondsFor(kind: RideKind, { from, to }: Trip): number {
  return Math.hypot(at(to).x - at(from).x, at(to).y - at(from).y) / PACE[kind] + DWELL_S;
}
