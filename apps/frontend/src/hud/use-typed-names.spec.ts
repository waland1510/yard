import { act, renderHook } from '@testing-library/react';
import { aiUsername, type Player, type RoleType } from '@yard/shared-utils';
import { characterPerson } from '../core/cast';
import type { BlockedStops } from '../core/move-validator';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { useGuardNames, useTypedNames } from './use-typed-names';

const seat = (role: RoleType, username: string): Player => ({
  id: 1,
  role,
  username,
  position: 1,
  taxiTickets: 1,
  busTickets: 1,
  undergroundTickets: 1,
});

const rename = (role: RoleType, username: string) =>
  act(() => useGameStateStore.getState().patchPlayer(role, { username }));

it('useGuardNames_whenSomebodyIsRenamed_changesOnlyForADetectiveInTheWay', () => {
  const inTheWay: BlockedStops = new Map([[46, 'detective2']]);
  useGameStateStore.setState({
    theme: 'classic',
    players: [seat('detective1', 'Ada'), seat('detective2', 'Bram'), seat('detective3', aiUsername('detective3'))],
  });
  const { result } = renderHook(() => useGuardNames(inTheWay));
  const before = result.current;
  expect(before).toEqual({ detective2: 'Bram' });

  rename('detective1', 'Ace');
  rename('detective3', 'AI_Biscuit');
  expect(result.current).toBe(before);

  rename('detective2', 'Nell');
  expect(result.current).toEqual({ detective2: 'Nell' });

  rename('detective1', 'Nell');
  expect(result.current).toEqual({ detective2: characterPerson(getTheme('classic'), 'detective2').name });
});

it('useTypedNames_whilePlayersOnlyMove_staysTheSameUntilSomebodyIsRenamed', () => {
  useGameStateStore.setState({ players: [seat('detective1', 'Ada'), seat('detective2', aiUsername('detective2'))] });
  const { result } = renderHook(useTypedNames);
  const before = result.current;
  expect(before).toEqual({ detective1: 'Ada', detective2: '' });

  act(() => useGameStateStore.getState().setPosition('detective1', 77));
  expect(result.current).toBe(before);

  rename('detective2', 'AI_Biscuit');
  expect(result.current).toEqual({ detective1: 'Ada', detective2: 'Biscuit' });
});
