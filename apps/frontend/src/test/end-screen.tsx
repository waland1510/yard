import { fireEvent, render, screen } from '@testing-library/react';
import type { GameState } from '@yard/shared-utils';
import { act } from 'react';
import { vi } from 'vitest';
import { finishedState, type RecordedGame } from '../core/case-review-demo';
import { VictoryOverlay } from '../hud/victory-overlay';

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** Both start on the card that says how the game ended. */
export const openFrontPage = () => press('Skip to the front page');
export const openFilm = () => press('Watch the getaway');

/** After a game that ended before our eyes, on the map: its last move is played out first. */
export function beforeTheLastMove(game: RecordedGame, channel: string): GameState {
  const log = game.log.slice(0, game.log.lastIndexOf(' '));
  return { ...finishedState({ ...game, log }, channel), status: 'active' };
}

export async function seeTheLastMove() {
  await act(() => vi.advanceTimersByTimeAsync(2400));
}

export function renderFrontPage() {
  const view = render(<VictoryOverlay />);
  openFrontPage();
  return view;
}
