// @vitest-environment jsdom

import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import { describeCover } from '../core/move-feed';
import { getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { SquadLobby } from './squad-lobby';

const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2'];
const seats = (ai: readonly RoleType[] = [], names: Partial<Record<RoleType, string>> = {}): Player[] =>
  ROLES.map((role, id) => ({
    id,
    role,
    position: id + 10,
    isAI: ai.includes(role),
    username: names[role],
    taxiTickets: 9,
    busTickets: 9,
    undergroundTickets: 9,
  }));

function open({ players = seats(), seated = ['detective1'] as RoleType[], onStart = vi.fn(() => true) } = {}) {
  useRunnerStore.setState({ myRole: 'detective1' });
  useGameStateStore.setState({
    channel: 'abc12',
    status: 'active',
    moves: [],
    connection: 'connected',
    occupiedRoles: new Set(seated),
    players,
  });
  render(<SquadLobby onStart={onStart} />);
  return onStart;
}
const title = () => screen.queryByRole('heading', { name: 'Who’s coming?' });

describe('SquadLobby', () => {
  afterEach(() => act(() => useGameStateStore.getState().reset()));

  it('squadLobby_withEmptySeats_waitsForFriendsAndSaysWhatTheAiWillPlay', () => {
    const onStart = open({ seated: ['detective1', 'detective2'], players: seats([], { detective2: 'Ada' }) });
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getAllByText('Empty seat')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Start now.*AI plays the empty seat/ }));
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Starting/ })).toHaveProperty('disabled', true);
  });

  it('squadLobby_onceTheAiOrFriendsFillEverySeat_getsOutOfTheWay', () => {
    open();
    expect(title()).toBeTruthy();
    act(() => useGameStateStore.setState({ players: seats(['culprit', 'detective2']) }));
    expect(title()).toBeNull();
    act(() => useGameStateStore.setState({ players: seats(), occupiedRoles: new Set(ROLES) }));
    expect(title()).toBeNull();
  });

  it('squadLobby_onceTheGameIsMoving_neverComesBack', () => {
    open();
    act(() => useGameStateStore.setState({ moves: [{ role: 'culprit', type: 'taxi', position: 20 }] }));
    expect(title()).toBeNull();
  });
});

describe('describeCover', () => {
  it('describeCover_whenAPlayerLeaves_namesThemButStaysQuietAboutSeatsNobodyHad', () => {
    const before = seats([], { detective1: 'Ada' });
    const after = seats(['culprit', 'detective1'], { detective1: 'Ada' });
    const lines = describeCover(before, after, getTheme('classic')).map(({ message }) => message);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^Ada stepped out, so the AI is playing /);
    expect(describeCover(after, after, getTheme('classic'))).toEqual([]);
  });
});
