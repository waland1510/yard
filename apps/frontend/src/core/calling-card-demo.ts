import type { FoundCard, GameState, Move, RoleType } from '@yard/shared-utils';
import { getConnections } from '../game/connections';
import { stopsByRoad } from './manhunt';
import { manhuntDemoState } from './manhunt-demo';
import { HOLBORN } from './map-data';

export const CARD_DEMO_CHANNEL = 'mock-calling-cards';

const TRAIL_LENGTH = 6;

/** Mr. X six moves in. As a detective, every stop you can reach next has a card waiting. */
export function cardDemoState(viewer: RoleType): GameState {
  const trail = [HOLBORN];
  while (trail.length < TRAIL_LENGTH) {
    const next = getConnections(trail[0]).find((c) => c.kind === 'taxi' && !trail.includes(c.targetNodeId));
    if (!next) break;
    trail.unshift(next.targetNodeId);
  }
  const state = { ...manhuntDemoState(), channel: CARD_DEMO_CHANNEL };
  const moves: Move[] = trail.map((position) => ({ role: 'culprit', type: 'taxi', position }));
  if (viewer === 'culprit') return { ...state, moves, currentTurn: 'culprit' };
  // Far from Mr. X, so nobody trips over him before finding a card.
  const taken = new Set(state.players.map((p) => p.position));
  const away = [...stopsByRoad(HOLBORN)].filter(([node, stops]) => stops >= 5 && !taken.has(node));
  const players = state.players.map((p) => (p.role === viewer ? { ...p, position: away[0]?.[0] ?? p.position } : p));
  return { ...state, players, moves, currentTurn: viewer };
}

export function demoCard(text: string, node: number, finder: RoleType, moves: readonly Move[]): FoundCard {
  const rounds = moves.filter((move) => move.role === 'culprit').length;
  return { text, node, finder, round: Math.max(1, rounds - 2) };
}
