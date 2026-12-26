import {
  expand,
  GAME_GRAPH,
  type GameRules,
  type Move,
  type Player,
  prune,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';
import { isRevealRound } from './map-data';
import { type MoveTicketKind, moveTicketKind } from './move-validator';

/**
 * Every stop Mr. X could be at, from what the detectives know: his tickets, the rounds he
 * surfaced, and the stops they have stood on. Never reads his position in between, even
 * though the move log carries it.
 */
export function whereabouts(moves: readonly Move[], players: readonly Player[], rules: GameRules): Set<number> {
  const moved = new Set(moves.map(({ role }) => role));
  // The log holds only destinations, so where a detective set out from is unknown once they have moved.
  const detectives = new Map(
    players.filter(({ role }) => role !== 'culprit' && !moved.has(role)).map(({ role, position }) => [role, position])
  );
  let possible = prune(new Set(VALID_STARTING_NODES), new Set(detectives.values()));
  let round = 0;
  for (const { role, type, secret, position } of moves) {
    if (role === 'culprit') {
      round++;
      possible = isRevealRound(round, rules)
        ? new Set([position])
        : prune(expand(possible, moveTicketKind(type, secret), GAME_GRAPH), new Set(detectives.values()));
    } else if (role) {
      detectives.set(role, position);
      possible = prune(possible, new Set([position]));
    }
  }
  return possible;
}

/** How many stops would be left to search if Mr. X now paid with `ticket` and stayed out of sight. */
export function searchAfter(possible: ReadonlySet<number>, ticket: MoveTicketKind, players: readonly Player[]): number {
  const standing = players.filter(({ role }) => role !== 'culprit').map(({ position }) => position);
  return prune(expand(new Set(possible), ticket, GAME_GRAPH), new Set(standing)).size;
}
