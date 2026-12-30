import type { GameRules, Move, Player, RoleType } from '@yard/shared-utils';
import { lastSeen } from '../core/last-seen';

/** Markers and their cards share this projection. A live position can advance ahead of the public log. */
export function visiblePlayers(
  players: readonly Player[],
  viewerRole: RoleType | null,
  moves: readonly Move[],
  rules: GameRules,
  over = false
): readonly Player[] {
  if (over || viewerRole === 'culprit') return players;
  const sighting = lastSeen(moves, rules);
  return players.flatMap((player) => {
    if (player.role !== 'culprit') return [player];
    return sighting?.roundsAgo === 0 ? [{ ...player, position: sighting.node }] : [];
  });
}
