import { act, render, screen } from '@testing-library/react';
import type { GameState, RoleType } from '@yard/shared-utils';
import {
  CASE_REVIEW_DEMO,
  CASE_REVIEW_DEMO_CHANNEL,
  caseReviewDemoState,
  finishedState,
} from '../core/case-review-demo';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { beforeTheLastMove, openFilm, seeTheLastMove } from '../test/end-screen';
import { installMatchMedia } from '../test/match-media';
import { QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import { VictoryOverlay } from './victory-overlay';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('./front-page', () => ({ paintFrontPage: vi.fn() }));
vi.mock('../core/chase-score', () => ({
  createChaseScore: () => ({ stop: vi.fn(), setMood: vi.fn(), slam: vi.fn() }),
}));
vi.mock('../three/getaway-film', () => ({
  createGetawayFilm: vi.fn(() => ({ still: () => null, dispose: vi.fn() })),
}));

const ARREST = finishedState(QUICK_ARREST, 'quick-arrest');
const ESCAPE = finishedState(QUICK_ESCAPE, 'quick-escape');
const CORNERED = finishedState(QUICK_CORNERED, 'quick-cornered');

function seat(game: GameState, role: RoleType | null) {
  act(() => {
    useGameStateStore.getState().reset();
    useGameStateStore.getState().applyServerState(game);
    useRunnerStore.setState({ myRole: role, myName: 'Val' });
  });
}
const heading = () => screen.queryByRole('heading')?.textContent;
const film = () => screen.queryByRole('region', { name: 'The getaway film' });
const watchButton = () => screen.queryByRole('button', { name: 'Watch the getaway' });

describe('EndingCard', () => {
  beforeEach(() => {
    installMatchMedia(false);
    window.localStorage.clear();
    useRunnerStore.setState({ viewMode: 'map' });
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    ['anArrest', ARREST, 'detective1', 'You win', 'Caught!', /^Round 9\. Cleo arrives by Bus and catches Mr\. X at /],
    ['anArrest', ARREST, 'culprit', 'You lose', 'Caught!', /^Round 9\. Cleo arrives by Bus and catches Mr\. X at /],
    ['anEscape', ESCAPE, 'culprit', 'You win', 'Got away!', /^Mr\. X was still free after 12 rounds\. Last stop: /],
    ['anEscape', ESCAPE, 'detective2', 'You lose', 'Got away!', /^Mr\. X was still free after 12 rounds\./],
    ['aCorner', CORNERED, 'detective4', 'You win', 'Cornered!', /^Round \d+\. Mr\. X is stuck .+ every way out\.$/],
  ] as const)('endingCard_after %s_tellsTheSide %s (%s)', (_, game, role, result, title, story) => {
    seat(game, role);
    render(<VictoryOverlay />);
    expect(screen.getByText(result)).toBeTruthy();
    expect(heading()).toBe(title);
    expect(screen.getByText(story)).toBeTruthy();
  });

  it('endingCard_forSomebodyWithoutASeat_takesNoSide', () => {
    seat(ARREST, null);
    render(<VictoryOverlay />);
    expect(heading()).toBe('Caught!');
    expect(screen.queryByText(/^You (win|lose)$/)).toBeNull();
  });

  it('endingCard_theFilm_startsOnlyWhenAskedFor', () => {
    seat(ARREST, 'detective1');
    render(<VictoryOverlay />);
    expect(film()).toBeNull();
    expect(document.activeElement).toBe(watchButton());
    expect(watchButton()?.getAttribute('aria-describedby')).toBeTruthy();
    openFilm();
    expect(film()).toBeTruthy();
  });

  it('endingCard_afterAChaseTooShortToFilm_leadsStraightToTheFrontPage', () => {
    const starts = [26, 29, 50, 53, 91, 94];
    seat(finishedState({ length: 'full', starts, log: '0t15 1b15' }, 'real1'), 'detective1');
    render(<VictoryOverlay />);
    expect(watchButton()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Skip to the front page' }));
  });

  describe('when the game ends before our eyes', () => {
    const over = caseReviewDemoState();
    const onTheLastMove = () => {
      vi.useFakeTimers();
      seat(beforeTheLastMove(CASE_REVIEW_DEMO, over.channel), 'detective2');
      render(<VictoryOverlay />);
      expect(over.channel).toBe(CASE_REVIEW_DEMO_CHANNEL);
      act(() => useGameStateStore.getState().applyServerState(over));
    };

    it('endingCard_onTheMap_waitsForTheLastPieceToArrive', async () => {
      onTheLastMove();
      expect(screen.queryByRole('dialog')).toBeNull();
      await seeTheLastMove();
      expect(heading()).toBe('Got away!');
    });

    it('endingCard_inTheStreet_hasNothingToWaitFor', () => {
      useRunnerStore.setState({ viewMode: 'fpv' });
      onTheLastMove();
      expect(heading()).toBe('Got away!');
    });
  });
});
