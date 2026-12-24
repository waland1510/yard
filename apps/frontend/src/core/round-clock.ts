import type { GameRules, RoleType } from '@yard/shared-utils';
import type { Wait } from '../i18n/en/table';
import { isRevealRound, movesUntilReveal } from './map-data';

export interface RoundClock {
  round: number;
  /** When Mr. X is next seen, or null when no sighting is left. */
  nextSighting: Wait | null;
  /** His very next move will be seen. */
  soon: boolean;
  /** Everybody has just seen him, and the detectives are answering. */
  seenNow: boolean;
}

/** Mr. X opens every round, so a round lasts from his move until the turn comes back to him. */
export function roundClock(
  { culpritMoves, currentTurn, finished }: { culpritMoves: number; currentTurn: RoleType; finished: boolean },
  rules: GameRules
): RoundClock {
  const hisTurn = currentTurn === 'culprit' && !finished;
  const round = Math.min(rules.rounds, Math.max(1, culpritMoves + (hisTurn ? 1 : 0)));
  const moves = movesUntilReveal(culpritMoves, rules);
  const soon = moves === 1;
  return {
    round,
    nextSighting: moves === null ? null : { rounds: culpritMoves + moves - round, nextMove: soon },
    soon,
    seenNow: !hisTurn && isRevealRound(culpritMoves, rules),
  };
}
