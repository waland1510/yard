import { render, screen } from '@testing-library/react';
import { cardDemoState } from '../core/calling-card-demo';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { HudShell } from './hud-shell';

const specialMoves = () => screen.queryAllByRole('button', { name: /×\d/ });

vi.mock('./manhunt', () => ({ Manhunt: () => null }));

beforeEach(() => {
  installMatchMedia();
  useGameStateStore.getState().applyServerState(cardDemoState('culprit'));
  useRunnerStore.setState({ myRole: 'culprit', revealing: false });
});

describe('HudShell', () => {
  it('specialMoves_whileTheStreetIntroIsOpen_waitUntilItCloses', () => {
    const { rerender } = render(<HudShell introOpen />);
    expect(specialMoves()).toHaveLength(0);
    rerender(<HudShell />);
    expect(specialMoves()).toHaveLength(2);
  });
});
