// The one place every other module imports static map facts from.
// Pure: no React, no Three.js, no I/O.

import { type GameRules, mapData, type Node } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import {
  BAKER_STREET,
  BANK,
  BATTERSEA,
  BOND_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  HOLBORN,
  HYDE_PARK,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  NATURAL_HISTORY_MUSEUM,
  NOTTING_HILL,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
  SOMERSET_HOUSE,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
  WATERLOO,
  WESTMINSTER,
} from './landmark-nodes';
import { streetName } from './street-names';
import type { ThemeName } from './theme-registry';

export type { Node };
export { mapData };

export type Direction = 'north' | 'south' | 'east' | 'west';

export const DIRECTION_ORDER: readonly Direction[] = ['north', 'east', 'south', 'west'];

export type TransportKind = 'taxi' | 'bus' | 'underground' | 'river';

export function isRevealRound(culpritMoveNumber: number, { reveals }: GameRules): boolean {
  return reveals.includes(culpritMoveNumber);
}

export function movesUntilReveal(culpritMoveCount: number, { reveals }: GameRules): number | null {
  const next = reveals.find((move) => move > culpritMoveCount);
  return next == null ? null : next - culpritMoveCount;
}

const NODE_BY_ID = new Map<number, Node>(mapData.nodes.filter((n) => n.id > 0).map((n) => [n.id, n]));

export function getNode(nodeId: number): Node | undefined {
  return NODE_BY_ID.get(nodeId);
}

export function isValidNode(nodeId: number): boolean {
  return NODE_BY_ID.has(nodeId);
}

export function allNodes(): Node[] {
  return Array.from(NODE_BY_ID.values());
}

export function neighborsOf(nodeId: number, kind: TransportKind): number[] {
  const node = NODE_BY_ID.get(nodeId);
  if (!node) return [];
  return (node[kind] ?? []).slice();
}

export function allNeighbors(nodeId: number): Record<TransportKind, number[]> {
  const node = NODE_BY_ID.get(nodeId);
  return {
    taxi: node?.taxi?.slice() ?? [],
    bus: node?.bus?.slice() ?? [],
    underground: node?.underground?.slice() ?? [],
    river: node?.river?.slice() ?? [],
  };
}

// Direction inference from a (current → target) delta. SVG-style Y axis (positive = south).
export function compassFromDelta(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx >= 0 ? 'east' : 'west';
  }
  return dy >= 0 ? 'south' : 'north';
}

export * from './landmark-nodes';

export type LandmarkScene =
  | 'somerset-house'
  | 'battersea'
  | 'notting-hill'
  | 'natural-history-museum'
  | 'chinatown'
  | 'hyde-park'
  | 'buckingham-palace'
  | 'trafalgar-square'
  | 'covent-garden'
  | 'camden-market'
  | 'westminster'
  | 'mile-end'
  | 'marylebone'
  | 'holborn'
  | 'bond-street'
  | 'waterloo'
  | 'liverpool-street'
  | 'bank'
  | 'st-pauls'
  | 'tower-bridge'
  | 'tower-hill'
  | 'leicester-square'
  | 'piccadilly-circus'
  | 'oxford-circus'
  | 'baker-street'
  | 'regents-park'
  | 'kings-cross';

export function landmarkScene(nodeId: number | null): LandmarkScene | null {
  if (nodeId === SOMERSET_HOUSE) return 'somerset-house';
  if (nodeId === BATTERSEA) return 'battersea';
  if (nodeId === NOTTING_HILL) return 'notting-hill';
  if (nodeId === NATURAL_HISTORY_MUSEUM) return 'natural-history-museum';
  if (nodeId === CHINATOWN) return 'chinatown';
  if (nodeId === HYDE_PARK) return 'hyde-park';
  if (nodeId === BUCKINGHAM_PALACE) return 'buckingham-palace';
  if (nodeId === TRAFALGAR_SQUARE) return 'trafalgar-square';
  if (nodeId === COVENT_GARDEN) return 'covent-garden';
  if (nodeId === CAMDEN_MARKET) return 'camden-market';
  if (nodeId === WESTMINSTER) return 'westminster';
  if (nodeId === MILE_END) return 'mile-end';
  if (nodeId === MARYLEBONE) return 'marylebone';
  if (nodeId === HOLBORN) return 'holborn';
  if (nodeId === BOND_STREET) return 'bond-street';
  if (nodeId === WATERLOO) return 'waterloo';
  if (nodeId === LIVERPOOL_STREET) return 'liverpool-street';
  if (nodeId === BANK) return 'bank';
  if (nodeId === ST_PAULS) return 'st-pauls';
  if (nodeId === TOWER_BRIDGE) return 'tower-bridge';
  if (nodeId === TOWER_HILL) return 'tower-hill';
  if (nodeId === LEICESTER_SQUARE) return 'leicester-square';
  if (nodeId === PICCADILLY_CIRCUS) return 'piccadilly-circus';
  if (nodeId === OXFORD_CIRCUS) return 'oxford-circus';
  if (nodeId === BAKER_STREET) return 'baker-street';
  if (nodeId === REGENTS_PARK) return 'regents-park';
  if (nodeId === KINGS_CROSS) return 'kings-cross';
  return null;
}

/** London's. The same stops are famous in every world, but a world in another city has names of its own for them. */
export const LANDMARK_NAMES: Record<number, string> = wording().places.landmarks;

export const landmarkNames = (theme: ThemeName): Readonly<Record<number, string>> =>
  wording().places.landmarksIn(theme);

export function nodeDisplayName(nodeId: number, theme: ThemeName): string {
  return landmarkNames(theme)[nodeId] ?? streetName(nodeId, theme);
}

/** Pick a starting node that has all three transport types available — for the prototype + tests. */
export function pickDemoStartingNode(): number {
  for (const n of NODE_BY_ID.values()) {
    if ((n.taxi?.length ?? 0) > 0 && (n.bus?.length ?? 0) > 0 && (n.underground?.length ?? 0) > 0) {
      return n.id;
    }
  }
  return 1;
}
