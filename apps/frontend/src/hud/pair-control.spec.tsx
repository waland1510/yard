import { act, render, screen } from '@testing-library/react';
import { CompanionSession, setCompanionSession } from '../net/companion-session';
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
