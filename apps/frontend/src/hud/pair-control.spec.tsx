import { act, fireEvent, render, screen } from '@testing-library/react';
import { CompanionSession, setCompanionSession } from '../net/companion-session';
import { useGameStateStore } from '../stores/game-state-store';
import { PairPhone } from './pair-control';

const send = vi.fn();
let session: CompanionSession;

beforeEach(() => {
  vi.useFakeTimers();
  send.mockClear();
  session = new CompanionSession({ transport: { send }, deviceType: 'desktop', clientId: 'host' });
  setCompanionSession(session);
});

afterEach(() => {
  useGameStateStore.getState().reset();
  setCompanionSession(null);
  vi.useRealTimers();
});

it('pairPhone_withoutAnAnswer_asksAgainUntilItHasACode', async () => {
  render(<PairPhone onPaired={vi.fn()} />);
  expect(send).toHaveBeenCalledTimes(1);
  await act(() => vi.advanceTimersByTimeAsync(11_000));
  expect(send).toHaveBeenCalledTimes(3);
  await act(async () => session.handleMessage('pairCode', { code: 'ABC234' }));
  expect(screen.getByText('ABC234')).toBeTruthy();
  await act(() => vi.advanceTimersByTimeAsync(20_000));
  expect(send).toHaveBeenCalledTimes(3);
});

it('pairPhone_onceClosed_stopsAsking', async () => {
  const { unmount } = render(<PairPhone onPaired={vi.fn()} />);
  unmount();
  await vi.advanceTimersByTimeAsync(20_000);
  expect(send).toHaveBeenCalledTimes(1);
});

it('pairPhone_closedWhileThePhoneIsQuiet_keepsItPaired', async () => {
  session.handleMessage('paired', { peerClientId: 'phone', peerSurface: 'fpv-companion' });
  const { unmount } = render(<PairPhone onPaired={vi.fn()} />);
  unmount();
  expect(session.isPaired()).toBe(true);
});

const issues = (code: string) => act(async () => session.handleMessage('pairCode', { code }));
const passes = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

it('pairPhone_codeAboutToRunOut_showsAFreshOneInTime', async () => {
  const { unmount } = render(<PairPhone onPaired={vi.fn()} />);
  await issues('ABC234');
  await passes(4 * 60_000);
  expect(send).toHaveBeenCalledTimes(2);
  expect(screen.getByText('ABC234')).toBeTruthy();
  await passes(5000);
  expect(send).toHaveBeenCalledTimes(3);
  await issues('XYZ789');
  expect(screen.queryByText('ABC234')).toBeNull();
  expect(screen.getByText('XYZ789')).toBeTruthy();
  await passes(3 * 60_000);
  expect(send).toHaveBeenCalledTimes(3);
  unmount();
  await vi.advanceTimersByTimeAsync(10 * 60_000);
  expect(send).toHaveBeenCalledTimes(3);
});

it('pairPhone_computerWasAsleep_asksForAFreshCodeWithinSeconds', async () => {
  render(<PairPhone onPaired={vi.fn()} />);
  await issues('ABC234');
  vi.setSystemTime(Date.now() + 10 * 60_000);
  await passes(5000);
  expect(send).toHaveBeenCalledTimes(2);
});

it('pairPhone_codeHasRunOutAndNobodyAnswers_takesItAway', async () => {
  render(<PairPhone onPaired={vi.fn()} />);
  await issues('ABC234');
  await passes(4 * 60_000 + 50_000);
  expect(screen.getByText('ABC234')).toBeTruthy();
  await passes(15_000);
  expect(screen.queryByText('ABC234')).toBeNull();
});

const connection = (status: 'connected' | 'disconnected') =>
  act(async () => useGameStateStore.getState().setConnection(status));

it.each(['button', 'textbox'] as const)('pairPhone_connectionLost_leavesTheFocusOnThe%s', async (role) => {
  render(<PairPhone onPaired={vi.fn()} />);
  await issues('ABC234');
  const chosen = screen.getByRole(role);
  act(() => chosen.focus());
  const copy = screen.getByRole('button');
  await connection('disconnected');
  expect(copy.getAttribute('aria-disabled')).toBe('true');
  await connection('connected');
  await issues('XYZ789');
  expect(copy.getAttribute('aria-disabled')).toBe('false');
  expect(document.activeElement).toBe(chosen);
});

it('pairPhone_connectionLost_givesTheCodeUpAndAsksForAnotherOnceItIsBack', async () => {
  render(<PairPhone onPaired={vi.fn()} />);
  await issues('ABC234');
  await connection('disconnected');
  expect(screen.queryByText('ABC234')).toBeNull();
  expect(screen.getByRole('status').textContent).toBe('Asking for a code…');
  await passes(20_000);
  expect(send).toHaveBeenCalledTimes(1);
  await connection('connected');
  expect(send).toHaveBeenCalledTimes(2);
  expect(screen.queryByText('ABC234')).toBeNull();
  await issues('XYZ789');
  expect(screen.getByText('XYZ789')).toBeTruthy();
});

it('pairPhone_copyingLinkTwiceQuickly_keepsCopiedStateAndClearsTimerOnUnmount', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...window.navigator, clipboard: { writeText } });
  const clearTimeout = vi.spyOn(window, 'clearTimeout');
  try {
    const { unmount } = render(<PairPhone onPaired={vi.fn()} />);
    await issues('ABC234');
    const copy = screen.getByRole('button', { name: 'Copy' });

    await act(async () => {
      fireEvent.click(copy);
      await Promise.resolve();
    });
    expect(copy.textContent).toBe('Copied');

    await passes(1000);
    await act(async () => {
      fireEvent.click(copy);
      await Promise.resolve();
    });
    await passes(800);
    expect(copy.textContent).toBe('Copied');

    const callsBefore = clearTimeout.mock.calls.length;
    unmount();
    expect(clearTimeout.mock.calls.length).toBeGreaterThan(callsBefore);
  } finally {
    clearTimeout.mockRestore();
    vi.unstubAllGlobals();
  }
});
