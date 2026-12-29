// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { TurnBanner } from './turn-banner';

const isUp = () => screen.getByText('Your turn').parentElement?.parentElement?.getAttribute('aria-hidden') === 'false';

beforeEach(() => {
  installMatchMedia(false);
  useRunnerStore.setState({ myRole: 'detective1', viewingAs: null });
  useGameStateStore.setState({ status: 'active', currentTurn: 'culprit', theme: 'classic' });
});
afterEach(() => useGameStateStore.getState().reset());

it('turnBanner_whenItIsYourTurn_comesDown', () => {
  render(<TurnBanner />);
  expect(isUp()).toBe(false);
  act(() => useGameStateStore.setState({ currentTurn: 'detective1' }));
  expect(isUp()).toBe(true);
});

it('turnBanner_gameEndsMeanwhile_isGoneAtOnce', () => {
  render(<TurnBanner />);
  act(() => useGameStateStore.setState({ currentTurn: 'detective1' }));
  act(() => useGameStateStore.setState({ status: 'finished' }));
  expect(isUp()).toBe(false);
});
