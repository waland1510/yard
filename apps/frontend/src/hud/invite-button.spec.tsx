import { act, fireEvent, render, screen } from '@testing-library/react';
import { sendInvite } from '../core/invite';
import { useGameStateStore } from '../stores/game-state-store';
import { InviteButton } from './invite-button';

vi.mock('../core/invite', () => ({ sendInvite: vi.fn() }));
vi.mock('./icons', () => ({ Icon: ({ name }: { name: string }) => <span data-icon={name} /> }));

function seedActiveGame() {
  useGameStateStore.setState({
    channel: 'shared-1',
    status: 'active',
    moves: [],
    players: [
      {
        id: 1,
        role: 'detective1',
        position: 10,
        taxiTickets: 10,
        busTickets: 8,
        undergroundTickets: 4,
      },
      {
        id: 2,
        role: 'culprit',
        position: 60,
        taxiTickets: 24,
        busTickets: 24,
        undergroundTickets: 24,
      },
    ],
    occupiedRoles: new Set(['detective1']),
  });
}

describe('InviteButton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(sendInvite).mockReset().mockResolvedValue('copied');
    seedActiveGame();
  });

  afterEach(() => {
    useGameStateStore.getState().reset();
    vi.useRealTimers();
  });

  it('inviteButton_copiedTwiceQuickly_keepsCheckmarkForFullDurationAfterSecondCopy', async () => {
    render(<InviteButton />);
    const button = screen.getByRole('button');

    await act(async () => {
      fireEvent.click(button);
      await Promise.resolve();
    });
    expect(button.querySelector('[data-icon="check"]')).toBeTruthy();

    await act(() => vi.advanceTimersByTimeAsync(1200));
    await act(async () => {
      fireEvent.click(button);
      await Promise.resolve();
    });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(button.querySelector('[data-icon="check"]')).toBeTruthy();

    await act(() => vi.advanceTimersByTimeAsync(900));
    expect(button.querySelector('[data-icon="link"]')).toBeTruthy();
  });

  it('inviteButton_unmountedAfterCopy_clearsResetTimer', async () => {
    const clearTimeout = vi.spyOn(window, 'clearTimeout');
    const { unmount } = render(<InviteButton />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
      await Promise.resolve();
    });
    const callsBefore = clearTimeout.mock.calls.length;
    unmount();
    expect(clearTimeout.mock.calls.length).toBeGreaterThan(callsBefore);
    clearTimeout.mockRestore();
  });
});
