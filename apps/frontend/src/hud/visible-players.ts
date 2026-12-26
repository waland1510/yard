import type { GameRules, Player, RoleType } from '@yard/shared-utils';
import { isRevealRound } from '../core/map-data';

/** Who may be drawn on the map: Mr. X only for himself, or for everyone on a round he surfaces and once it is over. */
export function visiblePlayers(
  players: readonly Player[],
  viewerRole: RoleType | null,
  culpritMoveCount: number,
  rules: GameRules,
  over = false
): Player[] {
  return players.filter(
    ({ role }) => over || role !== 'culprit' || viewerRole === 'culprit' || isRevealRound(culpritMoveCount, rules)
  );
}
