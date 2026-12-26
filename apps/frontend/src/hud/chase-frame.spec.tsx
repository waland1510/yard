import { act, render, screen } from '@testing-library/react';
import type { Move } from '@yard/shared-utils';
import { playSignal } from '../core/chase-signal';
import { manhuntDemoState } from '../core/manhunt-demo';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { installMatchMedia } from '../test/match-media';
import { TopPills } from './top-pills';

vi.mock('../core/chase-signal', () => ({ playSignal: vi.fn() }));

const trace: Move[] = [20, 9, 1, 8].map((position) => ({ position, type: 'taxi', role: 'culprit' }));
const stage = (round: number) => act(() => useGameStateStore.setState({ moves: trace.slice(0, round) }));

beforeEach(() => {
  installMatchMedia();
  useGameStateStore.getState().reset();
  useRunnerStore.setState({
    myRole: 'detective1',
    viewingAs: null,
    radioOn: true,
    muted: false,
    pairingRole: null,
    revealing: false,
  });
  useGameStateStore.getState().applyServerState({ ...manhuntDemoState(), theme: 'toronto' });
});
afterEach(() => {
  vi.clearAllMocks();
});

it('chaseFrame_trailNarrows_announcesOnlyPublicChanges', () => {
  const { container } = render(<TopPills />);
  expect(container.querySelector('.chase-frame')).toBeNull();
  stage(2);
  expect(playSignal).toHaveBeenLastCalledWith('toronto', 'watch');
  stage(3);
  expect(container.querySelector('.chase-frame')).toBeNull();
  stage(4);
  expect(screen.getByText('Closing in. Check the lamps!')).toBeTruthy();
  act(() => useGameStateStore.getState().setPosition('culprit', 199));
  expect(playSignal).toHaveBeenCalledTimes(2);
  act(() => useGameStateStore.getState().appendMove({ role: 'detective1', type: 'taxi', position: 8 }));
  expect(playSignal).toHaveBeenLastCalledWith('toronto', 'lock');
  expect(screen.getByText('One possible stop!')).toBeTruthy();
  act(() => useGameStateStore.setState({ status: 'finished' }));
  expect(container.querySelector('.chase-frame')).toBeNull();
});

it('chaseFrame_duringCctv_stopsTheSoundAndDoesNotReplayIt', () => {
  const stop = vi.fn();
  vi.mocked(playSignal).mockReturnValueOnce(stop);
  const { container } = render(<TopPills />);
  stage(2);
  act(() => useRunnerStore.setState({ revealing: true }));
  expect(stop).toHaveBeenCalledOnce();
  expect(container.querySelector('.chase-frame')).toBeNull();
  act(() => useRunnerStore.setState({ revealing: false }));
  expect(playSignal).toHaveBeenCalledOnce();
});

it.each([
  { muted: true },
  { radioOn: false },
  { pairingRole: 'controller' as const },
  { myRole: 'culprit' as const },
  { viewingAs: 'culprit' as const },
])('chaseFrame_%j_doesNotSoundADetectiveSignal', (settings) => {
  useRunnerStore.setState(settings);
  render(<TopPills />);
  stage(4);
  expect(playSignal).not.toHaveBeenCalled();
});

it('chaseNotice_afterFourSeconds_returnsTheRowToTheCountdown', () => {
  vi.useFakeTimers();
  try {
    const { container } = render(<TopPills />);
    stage(4);
    expect(container.querySelector('.hud-reveal')).toBeNull();
    expect(container.querySelector('.chase-dispatch')).toBeTruthy();
    act(() => vi.advanceTimersByTime(4000));
    expect(container.querySelector('.chase-dispatch')).toBeNull();
    expect(container.querySelector('.hud-reveal')).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});
