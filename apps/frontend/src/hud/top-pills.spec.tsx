// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Player, RoleType } from '@yard/shared-utils';
import { useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { TopPills } from './top-pills';

function seed(currentTurn: RoleType) {
  act(() => {
    useGameStateStore.setState({ status: 'active', currentTurn, moves: [], theme: 'classic' });
    useRunnerStore.setState({ myRole: 'detective1', viewingAs: null, viewMode: 'map' });
  });
}

describe('TopPills', () => {
  it.each(['click', 'space'])('topPills_skipBy%s_onlySkipsTheCurrentRide', (method) => {
    seed('detective1');
    const ride = new AbortController();
    useJourneyStore.getState().board({ role: 'detective1', destination: 9, ride: 'taxi', secret: false }, ride);
    render(<TopPills />);
    const skip = screen.getByRole('button', { name: 'Skip ride' });
    if (method === 'click') fireEvent.click(skip);
    else fireEvent.keyDown(window, { key: ' ' });
    expect(ride.signal.aborted).toBe(true);
    act(() => useJourneyStore.getState().finish());
    expect(screen.getByRole('button', { name: 'Switch to street view' })).toBeTruthy();
    expect(useRunnerStore.getState().journeyMode).toBe('cinematic');
  });

  it('topPills_untilTheGameHasArrived_showNoRound', () => {
    seed('detective1');
    act(() => useGameStateStore.setState({ channel: 'quick-abcdef', players: [] }));
    render(<TopPills />);
    expect(screen.queryByRole('status')).toBeNull();
    act(() => useGameStateStore.setState({ players: [{ role: 'culprit', username: 'Sam' }] as Player[] }));
    expect(screen.getByRole('status').textContent).toBe('Your turn');
    act(() => useGameStateStore.setState({ channel: '', players: [] }));
  });

  it('topPills_onMyTurn_announcesYourTurn', () => {
    seed('detective1');
    render(<TopPills />);
    expect(screen.getByRole('status').textContent).toBe('Your turn');
  });

  it.each([
    ['detective2', 'Pearl’s turn'],
    ['detective3', 'Biscuit’s turn'],
    ['culprit', 'Mr. X’s turn'],
  ] as const)('topPills_onTheTurnOf %s_says %s', (role, line) => {
    seed(role);
    const players = [
      { role: 'detective3', username: 'AI_Biscuit', isAI: true },
      { role: 'culprit', username: 'Sam' },
    ] as Player[];
    act(() => useGameStateStore.setState({ players }));
    render(<TopPills />);
    expect(screen.getByRole('status').textContent).toBe(line);
    expect(screen.getByTitle(line)).toBeTruthy();
    act(() => useGameStateStore.setState({ players: [] }));
  });

  it('topPills_onSwitchActivated_togglesBetweenMapAndStreetView', () => {
    seed('detective1');
    render(<TopPills />);
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('map');

    fireEvent.click(screen.getByRole('button', { name: 'Switch to street view' }));
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('fpv');

    fireEvent.click(screen.getByRole('button', { name: 'Open the map' }));
    expect(selectActiveSurface(useRunnerStore.getState())).toBe('map');
  });

  it('topPills_beforeFirstReveal_countsDownToIt', () => {
    seed('culprit');
    render(<TopPills />);
    expect(screen.getByText('Mr. X is revealed in 2 rounds')).toBeTruthy();
  });

  it('topPills_afterMrXMoves_staysOnHisRoundUntilTheTurnComesBack', () => {
    seed('detective1');
    act(() => useGameStateStore.getState().appendMove({ role: 'culprit', type: 'taxi', position: 40 }));
    render(<TopPills />);
    expect(screen.getByTitle('Round 1 of 24')).toBeTruthy();
    act(() => useGameStateStore.getState().setCurrentTurn('culprit'));
    expect(screen.getByTitle('Round 2 of 24')).toBeTruthy();
  });

  it('topPills_inAQuickGame_countsItsRoundsAndSightings', () => {
    seed('detective1');
    const players = [{ role: 'culprit', username: 'Sam' }] as Player[];
    act(() => useGameStateStore.setState({ channel: 'quick-ab12c', players }));
    render(<TopPills />);
    expect(screen.getByTitle('Round 1 of 12').textContent).toContain('1/12');
    expect(screen.getByText('Mr. X is revealed next round')).toBeTruthy();
    act(() => {
      useGameStateStore.getState().appendMove({ role: 'culprit', type: 'taxi', position: 40 });
      useGameStateStore.getState().appendMove({ role: 'culprit', type: 'taxi', position: 39 });
    });
    expect(screen.getByText('Mr. X revealed · round 2')).toBeTruthy();
    act(() => useGameStateStore.setState({ channel: '' }));
  });

  it('topPills_onceAPhoneDropsOut_saysSoAndOffersToUnpair', () => {
    seed('detective1');
    render(<TopPills />);
    expect(screen.queryByRole('button', { name: 'Unpair' })).toBeNull();
    act(() => useRunnerStore.setState({ peerConnected: true }));
    expect(screen.getByText('Phone paired')).toBeTruthy();
    act(() => useRunnerStore.setState({ peerConnected: false }));
    expect(screen.getByText('Phone disconnected')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unpair' })).toBeTruthy();
  });
});
