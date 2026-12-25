import { act, renderHook } from '@testing-library/react';
import { aiUsername, type Player, type RoleType } from '@yard/shared-utils';
import { useGameStateStore } from '../stores/game-state-store';
import { useTypedNames } from './use-typed-names';

const seat = (role: RoleType, username: string): Player => ({
  id: 1,
  role,
  username,
  position: 1,
  taxiTickets: 1,
  busTickets: 1,
  undergroundTickets: 1,
});

it('useTypedNames_whilePlayersOnlyMove_staysTheSameUntilSomebodyIsRenamed', () => {
  useGameStateStore.setState({ players: [seat('detective1', 'Ada'), seat('detective2', aiUsername('detective2'))] });
  const { result } = renderHook(useTypedNames);
  const before = result.current;
  expect(before).toEqual({ detective1: 'Ada', detective2: '' });

  act(() => useGameStateStore.getState().setPosition('detective1', 77));
  expect(result.current).toBe(before);

  act(() => useGameStateStore.getState().patchPlayer('detective2', { username: 'AI_Biscuit' }));
  expect(result.current).toEqual({ detective1: 'Ada', detective2: 'Biscuit' });
});
