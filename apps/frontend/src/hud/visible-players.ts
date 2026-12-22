import type { Player, RoleType } from '@yard/shared-utils';
import { isRevealRound } from '../core/map-data';

/** Who may be drawn on the map: Mr. X only for himself, or for everyone on a round he surfaces. */
export function visiblePlayers(
  players: readonly Player[],
  viewerRole: RoleType | null,
  culpritMoveCount: number
): Player[] {
  return players.filter(
    ({ role }) => role !== 'culprit' || viewerRole === 'culprit' || isRevealRound(culpritMoveCount)
  );
}
