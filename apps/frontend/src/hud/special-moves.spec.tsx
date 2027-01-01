import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Move } from '@yard/shared-utils';
import { cardDemoState } from '../core/calling-card-demo';
import { THEME_NAMES } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useJourneyStore } from '../stores/journey-store';
import { useRunnerStore } from '../stores/runner-store';
import { SpecialMoves } from './special-moves';

const { gifts } = wording().table.specials;
const game = () => useGameStateStore.getState();
const hidden = () => screen.getByRole('button', { name: /×5$/ });

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  game().reset();
  game().applyServerState(cardDemoState('culprit'));
  useRunnerStore.setState({ myRole: 'culprit', revealing: false, pendingSecret: false, pendingDouble: false });
});

describe('SpecialMoves keys', () => {
  const armed = () => {
    const { pendingSecret, pendingDouble } = useRunnerStore.getState();
    return { pendingSecret, pendingDouble };
  };
  const mouse = (held: boolean) =>
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, value: held ? document.body : null });
  afterEach(() => mouse(false));

  it('specialMoves_keysWhileTheStreetHasTheMouse_takeOutATicketAndPutItBack', () => {
    mouse(true);
    render(<SpecialMoves />);
    fireEvent.keyDown(window, { code: 'Digit1' });
    fireEvent.keyDown(window, { code: 'Digit2' });
    expect(armed()).toEqual({ pendingSecret: true, pendingDouble: true });
    fireEvent.keyDown(window, { code: 'Digit1', repeat: true });
    fireEvent.keyDown(window, { code: 'Digit2' });
    expect(armed()).toEqual({ pendingSecret: true, pendingDouble: false });
  });

  it('specialMoves_onHisLastMove_offersNoDoubleTicket', () => {
    mouse(true);
    const { rounds } = selectRules(game());
    const his: Move = { role: 'culprit', type: 'taxi', position: 13 };
    const isShutAfter = (count: number) => {
      act(() => useGameStateStore.setState({ moves: Array.from({ length: count }, () => his) }));
      return screen.getByRole<HTMLButtonElement>('button', { name: /×2$/ }).disabled;
    };
    render(<SpecialMoves />);
    expect([isShutAfter(rounds - 2), isShutAfter(rounds - 1)]).toEqual([false, true]);
    fireEvent.keyDown(window, { code: 'Digit2' });
    expect(armed().pendingDouble).toBe(false);
  });

  it('specialMoves_keysWithTheMouseFree_doNothingAndAreNotAnnounced', () => {
    mouse(false);
    render(<SpecialMoves />);
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(armed()).toEqual({ pendingSecret: false, pendingDouble: false });
    expect(hidden().hasAttribute('aria-keyshortcuts')).toBe(false);
  });

  it('specialMoves_keysBehindTheFilm_doNothing', () => {
    mouse(true);
    useRunnerStore.setState({ revealing: true });
    render(<SpecialMoves />);
    fireEvent.keyDown(window, { code: 'Digit1' });
    expect(armed()).toEqual({ pendingSecret: false, pendingDouble: false });
    expect(hidden().getAttribute('aria-keyshortcuts')).toBe('1');
  });

  it('specialMoves_keysOutOfTurnOrOnARide_doNothing', () => {
    mouse(true);
    render(<SpecialMoves />);
    act(() => useGameStateStore.setState({ currentTurn: 'detective1' }));
    fireEvent.keyDown(window, { code: 'Digit1' });
    act(() => useGameStateStore.setState({ currentTurn: 'culprit' }));
    act(() => useJourneyStore.getState().board({ ride: 'taxi', role: 'culprit', destination: 13, secret: false }));
    fireEvent.keyDown(window, { code: 'Digit2' });
    expect(armed()).toEqual({ pendingSecret: false, pendingDouble: false });
    act(() => useJourneyStore.getState().finish());
  });
});

describe('SpecialMoves gift', () => {
  it.each(THEME_NAMES)('specialMoves_takingOutAHiddenTicketIn %s_bringsThatWorldsGift', (theme) => {
    act(() => game().setTheme(theme));
    render(<SpecialMoves />);
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(hidden());
    const { note, from } = gifts[theme][0];
    expect(screen.getByRole('status').textContent).toBe(`${note} ${from}`);
  });

  it('specialMoves_puttingTheTicketBack_takesTheGiftAway', () => {
    render(<SpecialMoves />);
    fireEvent.click(hidden());
    fireEvent.click(hidden());
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('specialMoves_onceTheRideStarts_theGiftIsGone', () => {
    render(<SpecialMoves />);
    fireEvent.click(hidden());
    act(() => useJourneyStore.getState().board({ ride: 'taxi', role: 'culprit', destination: 13, secret: true }));
    expect(screen.queryByRole('status')).toBeNull();
    act(() => useJourneyStore.getState().finish());
  });

  it('specialMoves_forADetective_showsNoGift', () => {
    useRunnerStore.setState({ myRole: 'detective1', pendingSecret: true });
    render(<SpecialMoves />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
