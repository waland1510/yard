import type { Player, RoleType } from '@yard/shared-utils';
import { useMemo } from 'react';
import { type BlockedStops, blockedStops } from '../core/move-validator';
import type { Connection } from '../game/connections';

/** The stops in reach where a detective is standing. It stays the same object until one of them comes or goes. */
export function useBlockedStops(
  role: RoleType | null,
  players: readonly Player[],
  connections: readonly Connection[]
): BlockedStops {
  const everywhere = role ? [...blockedStops(role, players)] : [];
  const inReach = JSON.stringify(everywhere.filter(([node]) => connections.some((c) => c.targetNodeId === node)));
  return useMemo(() => new Map(JSON.parse(inReach) as [number, RoleType][]), [inReach]);
}
