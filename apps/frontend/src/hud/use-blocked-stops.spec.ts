// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import { getConnections } from '../game/connections';
import { useBlockedStops } from './use-blocked-stops';

const HERE = 13;
const [NEXT_DOOR] = getConnections(HERE).map((c) => c.targetNodeId);
const squad = (first: number, second: number) =>
  [
    { role: 'culprit', position: HERE },
    { role: 'detective1', position: first },
    { role: 'detective2', position: second },
  ] as Player[];

describe('useBlockedStops', () => {
  it('useBlockedStops_detectiveMovingFarAway_keepsTheSameAnswer', () => {
    const connections = getConnections(HERE);
    const { result, rerender } = renderHook(
      ({ players }) => useBlockedStops('culprit' as RoleType, players, connections),
      {
        initialProps: { players: squad(NEXT_DOOR, 190) },
      }
    );
    const first = result.current;
    expect([...first]).toEqual([[NEXT_DOOR, 'detective1']]);
    rerender({ players: squad(NEXT_DOOR, 191) });
    expect(result.current).toBe(first);
    rerender({ players: squad(192, 191) });
    expect(result.current.size).toBe(0);
  });
});
