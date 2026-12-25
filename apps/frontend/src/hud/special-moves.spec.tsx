import { act, fireEvent, render, screen } from '@testing-library/react';
import { cardDemoState } from '../core/calling-card-demo';
import { THEME_NAMES } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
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
