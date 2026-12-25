// @vitest-environment jsdom

import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Player } from '@yard/shared-utils';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { ImpersonationBanner } from './impersonation-banner';

const LONG_NAME = 'Bartholomew-Featherstonehaugh-Jr';

describe('ImpersonationBanner', () => {
  afterEach(() =>
    act(() => {
      useGameStateStore.getState().reset();
      useRunnerStore.setState({ myRole: null, viewingAs: null });
    })
  );

  it('impersonationBanner_playingAsANicknamedDetective_givesTheWholeNameAndTheWayBack', () => {
    const players = [{ role: 'detective2', username: `AI_${LONG_NAME}`, isAI: true }] as Player[];
    useGameStateStore.setState({ theme: 'classic', players });
    useRunnerStore.setState({ myRole: 'detective1', viewingAs: 'detective2' });
    render(<ImpersonationBanner />);
    expect(screen.getByTitle(LONG_NAME).textContent).toBe(LONG_NAME);
    expect(screen.getByText('· Pearl')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Return to your seat' }));
    expect(useRunnerStore.getState().viewingAs).toBe('detective1');
    expect(screen.queryByTitle(LONG_NAME)).toBeNull();
  });

  it('impersonationBanner_playingAsADetectiveWithNoOtherName_saysItOnce', () => {
    const players = [{ role: 'detective2', username: 'AI_detective2', isAI: true }] as Player[];
    useGameStateStore.setState({ theme: 'classic', players });
    useRunnerStore.setState({ myRole: 'detective1', viewingAs: 'detective2' });
    render(<ImpersonationBanner />);
    expect(screen.getAllByText(/Pearl/)).toHaveLength(1);
  });
});
