import { act, fireEvent, render, screen } from '@testing-library/react';
import type { FoundCard } from '@yard/shared-utils';
import { cardDemoState } from '../core/calling-card-demo';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { CallingCard } from './calling-card';
import { SpecialMoves } from './special-moves';

const CARD: FoundCard = { text: 'Too slow', node: 67, round: 4, finder: 'detective2' };
const cards = () => useCallingCardStore.getState();

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  cards().enter('elsewhere');
  cards().enter('game');
  useGameStateStore.getState().applyServerState(cardDemoState('culprit'));
  useRunnerStore.setState({ myRole: 'culprit', revealing: false });
});

describe('SpecialMoves card button', () => {
  it('cardPicker_beforeTheServerDeals_isHidden', () => {
    render(<SpecialMoves />);
    expect(screen.queryByRole('button', { name: /card/i })).toBeNull();
  });

  it('cardPicker_choosingALine_armsItAndASecondClickTakesItBack', () => {
    cards().deal(3);
    render(<SpecialMoves />);
    fireEvent.click(screen.getByRole('button', { name: /card ?×3/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Do try the scones.' }));
    expect(cards().armed).toBe('Do try the scones.');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /card ready/i }));
    expect(cards().armed).toBeNull();
  });

  it('cardPicker_writingYourOwn_tidiesItAndKeepsKeysFromTheGame', () => {
    const gameKeys = vi.fn();
    window.addEventListener('keydown', gameKeys);
    cards().deal(1);
    render(<SpecialMoves />);
    fireEvent.click(screen.getByRole('button', { name: /card ?×1/i }));
    const input = screen.getByRole('textbox');
    fireEvent.keyDown(input, { key: 'm' });
    fireEvent.change(input, { target: { value: '  Mind   the gap ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use' }));
    window.removeEventListener('keydown', gameKeys);
    expect(cards().armed).toBe('Mind the gap');
    expect(gameKeys).not.toHaveBeenCalled();
  });

  it('cardPicker_withNoneLeftOrOutOfTurn_isDisabled', () => {
    cards().deal(0);
    const { unmount } = render(<SpecialMoves />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /card/i }).disabled).toBe(true);
    unmount();
    cards().deal(3);
    useGameStateStore.getState().setCurrentTurn('detective1');
    render(<SpecialMoves />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /card/i }).disabled).toBe(true);
  });
});

describe('CallingCard', () => {
  it('callingCard_whenFound_showsTheTauntUntilPutAway', () => {
    render(<CallingCard />);
    act(() => cards().discover(CARD));
    expect(screen.getByRole('status').textContent).toContain('Too slow');
    fireEvent.click(screen.getByRole('button'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('callingCard_duringASighting_waitsItsTurn', () => {
    useRunnerStore.setState({ revealing: true });
    render(<CallingCard />);
    act(() => cards().discover(CARD));
    expect(screen.queryByRole('status')).toBeNull();
    act(() => useRunnerStore.setState({ revealing: false }));
    expect(screen.queryByRole('status')).not.toBeNull();
  });
});
