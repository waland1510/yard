// @vitest-environment jsdom

import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Move, Player } from '@yard/shared-utils';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Dock } from './dock';

const PLAYER = {
  role: 'detective1',
  position: 1,
  taxiTickets: 9,
  busTickets: 0,
  undergroundTickets: 4,
} as Player;

const MOVES = [
  { role: 'culprit', type: 'bus', position: null },
  { role: 'culprit', type: 'taxi', secret: true, double: true, position: null },
] as unknown as Move[];

describe('Dock', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStateStore.setState({
      status: 'active',
      players: [PLAYER],
      moves: MOVES,
      theme: 'classic',
      currentTurn: 'detective1',
    });
    useRunnerStore.setState({ myRole: 'detective1', viewingAs: null });
  });

  it('dock_ticketChips_nameTheTicketBehindEachIcon', () => {
    render(<Dock />);
    expect(screen.getAllByRole('img', { name: 'Taxi: 9' })).not.toHaveLength(0);
    expect(screen.getAllByRole('img', { name: 'Bus: 0' })).not.toHaveLength(0);
  });

  it('dock_whileTheDetectivesAnswer_agreesWithTheTopOfTheScreen', () => {
    render(<Dock />);
    expect(screen.getByText(/Round 2 of 24/)).toBeTruthy();
    expect(screen.getByText('on the next move')).toBeTruthy();
    act(() => useGameStateStore.setState({ currentTurn: 'culprit' }));
    expect(screen.getByText(/Round 3 of 24/)).toBeTruthy();
    expect(screen.getByText('this round')).toBeTruthy();
  });

  it('dock_trail_namesEachTicketAndHidesTheTransportOfASecretMove', () => {
    render(<Dock />);
    expect(screen.getByRole('img', { name: 'Round 2: Secret, Double' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Trail/ }));
    expect(screen.getByRole('img', { name: 'Bus' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Secret, Double' })).toBeTruthy();
  });
});
