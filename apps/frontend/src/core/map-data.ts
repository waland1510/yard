// The one place every other module imports static map facts from.
// Pure: no React, no Three.js, no I/O.

import { mapData, type Node } from '@yard/shared-utils';
import { streetName } from './street-names';
import type { ThemeName } from './theme-registry';

export type { Node };
export { mapData };

export type Direction = 'north' | 'south' | 'east' | 'west';

export const DIRECTION_ORDER: readonly Direction[] = ['north', 'east', 'south', 'west'];

export type TransportKind = 'taxi' | 'bus' | 'underground' | 'river';

export const SHOW_CULPRIT_AT_MOVES = [3, 8, 13, 18, 24] as const;
const REVEAL_SET: ReadonlySet<number> = new Set(SHOW_CULPRIT_AT_MOVES);

export function isRevealRound(culpritMoveNumber: number): boolean {
  return REVEAL_SET.has(culpritMoveNumber);
}

export function movesUntilReveal(culpritMoveCount: number): number | null {
  const next = SHOW_CULPRIT_AT_MOVES.find((move) => move > culpritMoveCount);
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

export const REGENTS_PARK = 1;
export const MARYLEBONE = 3;
export const BAKER_STREET = 13;
export const CAMDEN_MARKET = 14;
export const KINGS_CROSS = 46;
export const NOTTING_HILL = 59;
export const HYDE_PARK = 62;
export const OXFORD_CIRCUS = 67;
export const CHINATOWN = 70;
export const PICCADILLY_CIRCUS = 79;
export const TRAFALGAR_SQUARE = 87;
export const COVENT_GARDEN = 88;
export const LEICESTER_SQUARE = 89;
export const NATURAL_HISTORY_MUSEUM = 93;
export const BUCKINGHAM_PALACE = 102;
export const SOMERSET_HOUSE = 104;
export const MILE_END = 111;
export const WESTMINSTER = 115;
export const TOWER_BRIDGE = 118;
export const TOWER_HILL = 128;
export const ST_PAULS = 140;
export const BANK = 153;
export const LIVERPOOL_STREET = 159;
export const WATERLOO = 165;
export const BOND_STREET = 185;
export const BATTERSEA = 192;
export const HOLBORN = 199;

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

export function landmarkScene(nodeId: number | null, theme: string): LandmarkScene | null {
  if (theme !== 'classic') return null;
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

// Named London landmarks. Everything else gets an invented street from street-names.ts.
export const LANDMARK_NAMES: Record<number, string> = {
  [REGENTS_PARK]: "Regent's Park",
  [MARYLEBONE]: 'Marylebone',
  [BAKER_STREET]: 'Baker Street',
  [CAMDEN_MARKET]: 'Camden Market',
  [KINGS_CROSS]: "King's Cross",
  [NOTTING_HILL]: 'Notting Hill',
  [HYDE_PARK]: 'Hyde Park',
  [OXFORD_CIRCUS]: 'Oxford Circus',
  [CHINATOWN]: 'Chinatown',
  [PICCADILLY_CIRCUS]: 'Piccadilly Circus',
  [TRAFALGAR_SQUARE]: 'Trafalgar Square',
  [COVENT_GARDEN]: 'Covent Garden',
  [LEICESTER_SQUARE]: 'Leicester Square',
  [NATURAL_HISTORY_MUSEUM]: 'Natural History Museum',
  [BUCKINGHAM_PALACE]: 'Buckingham Palace',
  [SOMERSET_HOUSE]: 'Somerset House',
  [MILE_END]: 'Mile End',
  [WESTMINSTER]: 'Westminster',
  [TOWER_BRIDGE]: 'Tower Bridge',
  [TOWER_HILL]: 'Tower Hill',
  [ST_PAULS]: "St. Paul's",
  [BANK]: 'Bank',
  [LIVERPOOL_STREET]: 'Liverpool Street',
  [WATERLOO]: 'Waterloo',
  [BOND_STREET]: 'Bond Street',
  [BATTERSEA]: 'Battersea',
  [HOLBORN]: 'Holborn',
};

export function nodeDisplayName(nodeId: number, theme: ThemeName): string {
  return LANDMARK_NAMES[nodeId] ?? streetName(nodeId, theme);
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
