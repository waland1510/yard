import type { GameRules, RoleType } from '@yard/shared-utils';
import { isRevealRound, movesUntilReveal } from './map-data';

export interface RoundClock {
  round: number;
  /** When Mr. X is next seen, such as "in 2 rounds", or null when no sighting is left. */
  nextSighting: string | null;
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
    nextSighting: moves === null ? null : describeWait(culpritMoves + moves - round, soon),
    soon,
    seenNow: !hisTurn && isRevealRound(culpritMoves, rules),
  };
}

function describeWait(rounds: number, soon: boolean): string {
  if (rounds === 0) return 'this round';
  if (soon) return 'on his next move';
  return rounds === 1 ? 'next round' : `in ${rounds} rounds`;
}
