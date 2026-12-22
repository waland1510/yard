import type { Move } from '@yard/shared-utils';
import { isRevealRound } from './map-data';

export interface CaseSighting {
  node: number;
  round: number;
}

/** Every stop Mr. X has surfaced at so far, oldest first. Hidden rounds never leave the log. */
export function sightings(moves: readonly Move[], movesMade: number): CaseSighting[] {
  return moves
    .filter(({ role }) => role === 'culprit')
    .slice(0, movesMade)
    .flatMap(({ position }, i) => (isRevealRound(i + 1) ? [{ node: position, round: i + 1 }] : []));
}
