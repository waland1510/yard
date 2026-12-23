import { expand, GAME_GRAPH, type GameRules, type Move, type Player } from '@yard/shared-utils';
import { isRevealRound } from './map-data';
import { whereabouts } from './whereabouts';

export interface Sighting {
  node: number;
  roundsAgo: number;
}

export interface Leg {
  from: number;
  to: number;
}

/** Where Mr. X last surfaced. Reads his position on reveal rounds only: the log carries the hidden ones too. */
export function lastSeen(moves: readonly Move[], rules: GameRules): Sighting | null {
  let round = 0;
  let surfaced: { node: number; round: number } | null = null;
  for (const move of moves) {
    if (move.role !== 'culprit') continue;
    round++;
    if (isRevealRound(round, rules)) surfaced = { node: move.position, round };
  }
  return surfaced && { node: surfaced.node, roundsAgo: round - surfaced.round };
}

export function lastSeenLine({ roundsAgo }: Sighting): string {
  if (roundsAgo === 0) return 'Seen here just now';
  return `Seen here, ${roundsAgo} ${roundsAgo === 1 ? 'round' : 'rounds'} ago`;
}

/**
 * Every road Mr. X could have taken since he last surfaced, one list per move. Only roads
 * that still lead to a possible stop, so dead ends drop out as the detectives rule them out.
 */
export function escapeRoutes(moves: readonly Move[], players: readonly Player[], rules: GameRules): Leg[][] {
  const sighting = lastSeen(moves, rules);
  if (!sighting?.roundsAgo) return [];
  const moved = new Set(moves.map(({ role }) => role));
  const yetToMove = players.filter(({ role }) => !moved.has(role));
  const since = moves.flatMap(({ role }, i) => (role === 'culprit' ? [i] : [])).slice(-sighting.roundsAgo);

  let reached = whereabouts(moves, yetToMove, rules);
  const routes: Leg[][] = [];
  for (const i of since.reverse()) {
    const { secret, type } = moves[i];
    const legs = [...whereabouts(moves.slice(0, i), yetToMove, rules)].flatMap((from) =>
      [...expand(new Set([from]), secret ? 'secret' : type, GAME_GRAPH)]
        .filter((to) => reached.has(to))
        .map((to) => ({ from, to }))
    );
    reached = new Set(legs.map(({ from }) => from));
    routes.push(legs);
  }
  return routes.reverse();
}
