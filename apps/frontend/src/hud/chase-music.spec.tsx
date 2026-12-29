// @vitest-environment jsdom

import { act, fireEvent, render } from '@testing-library/react';
import { FULL_GAME } from '@yard/shared-utils';
import { StrictMode } from 'react';
import { type ChaseMusic as Band, createChaseMusic } from '../core/chase-music';
import { manhuntDemoState } from '../core/manhunt-demo';
import { useGameStateStore } from '../stores/game-state-store';
import { selectEffectsLevel, useRunnerStore } from '../stores/runner-store';
import { useSetListStore } from '../stores/set-list-store';
import { ChaseMusic } from './chase-music';

vi.mock('../core/chase-music', () => ({ createChaseMusic: vi.fn() }));

const bands: Band[] = [];
const lastBand = () => bands[bands.length - 1];
const lastCall = (fn: unknown) => vi.mocked(fn as (value: unknown) => void).mock.lastCall?.[0];

function hideTab(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  fireEvent(document, new Event('visibilitychange'));
}

describe('ChaseMusic', () => {
  beforeEach(() => {
    bands.length = 0;
    vi.mocked(createChaseMusic).mockImplementation(() => {
      const band = { setCue: vi.fn(), setPlaying: vi.fn(), wake: vi.fn(), yourTurn: vi.fn(), stop: vi.fn() };
      bands.push(band);
      return band;
    });
    useRunnerStore.getState().setIdentity('detective2', 'Me');
    useGameStateStore.getState().applyServerState(manhuntDemoState());
  });
  afterEach(() => {
    act(() => {
      useRunnerStore.getState().reset();
      useRunnerStore.setState({ muted: false, revealing: false });
      useGameStateStore.getState().reset();
    });
    hideTab(false);
  });

  it('chaseMusic_inStrictMode_leavesOneBandPlaying', () => {
    const { unmount } = render(<ChaseMusic />, { wrapper: StrictMode });
    expect(bands.filter((band) => vi.mocked(band.stop).mock.calls.length === 0)).toHaveLength(1);
    unmount();
    expect(bands.every((band) => vi.mocked(band.stop).mock.calls.length === 1)).toBe(true);
  });

  it('chaseMusic_mutedSightingOrHiddenTab_fallsSilent', () => {
    render(<ChaseMusic />);
    const playing = () => lastCall(lastBand().setPlaying);
    expect(playing()).toBe(true);
    act(() => useRunnerStore.setState({ muted: true }));
    expect(playing()).toBe(false);
    act(() => useRunnerStore.setState({ muted: false, revealing: true }));
    expect(playing()).toBe(false);
    act(() => useRunnerStore.setState({ revealing: false }));
    expect(playing()).toBe(true);
    act(() => hideTab(true));
    expect(playing()).toBe(false);
    expect(bands).toHaveLength(1);
  });

  it('chaseMusic_withOnlyTheMusicOff_fallsSilentWhileEffectsPlay', () => {
    render(<ChaseMusic />);
    act(() => useRunnerStore.getState().setChannel('music', { on: false }));
    expect(lastCall(lastBand().setPlaying)).toBe(false);
    expect(selectEffectsLevel(useRunnerStore.getState())).toBe(1);
    act(() => useRunnerStore.getState().setChannel('music', { on: true }));
    expect(lastCall(lastBand().setPlaying)).toBe(true);
  });

  it('chaseMusic_whereTheStreetHasATune_givesWay', () => {
    const { rerender } = render(<ChaseMusic givingWay />);
    expect(createChaseMusic).not.toHaveBeenCalled();
    rerender(<ChaseMusic />);
    expect(lastCall(lastBand().setPlaying)).toBe(true);
    rerender(<ChaseMusic givingWay />);
    expect(lastCall(lastBand().setPlaying)).toBe(false);
  });

  it.each(['classic', 'toronto'] as const)('chaseMusic_inTheWorldOf_%s_callsUpItsOwnBand', (theme) => {
    useGameStateStore.setState({ theme });
    render(<ChaseMusic />);
    const { seed, next } = useSetListStore.getState();
    expect(vi.mocked(createChaseMusic).mock.lastCall?.[1]).toEqual({ theme, seed, next });
  });

  it('chaseMusic_mutedFromTheStart_opensNoAudio', () => {
    useRunnerStore.setState({ muted: true });
    render(<ChaseMusic />);
    expect(createChaseMusic).not.toHaveBeenCalled();
  });

  it('chaseMusic_gameOver_stops', () => {
    render(<ChaseMusic />);
    act(() => useGameStateStore.getState().setFinished('culprit'));
    expect(lastBand().stop).toHaveBeenCalledTimes(1);
  });

  it('chaseMusic_pairedPhone_leavesTheMusicToTheDesktop', () => {
    useRunnerStore.getState().setPairingRole('controller');
    render(<ChaseMusic />);
    expect(createChaseMusic).not.toHaveBeenCalled();
  });

  it('chaseMusic_mrXMoves_cueCarriesTheRoundAndNothingElse', () => {
    render(<ChaseMusic />);
    act(() => {
      useGameStateStore.getState().appendMove({ role: 'culprit', type: 'taxi', position: 42, secret: true });
      useGameStateStore.getState().appendMove({ role: 'culprit', type: 'taxi', position: 43 });
    });
    expect(lastCall(lastBand().setCue)).toEqual({ round: 2, holding: true, rules: FULL_GAME });
    vi.mocked(lastBand().setCue).mockClear();
    act(() => useGameStateStore.getState().setPosition('culprit', 99));
    expect(lastBand().setCue).not.toHaveBeenCalled();
  });

  it('chaseMusic_turnComesRound_answersOnlyForThisSeat', () => {
    render(<ChaseMusic />);
    act(() => useGameStateStore.getState().setCurrentTurn('detective3'));
    act(() => useRunnerStore.getState().setViewingAs('detective3'));
    expect(lastBand().yourTurn).not.toHaveBeenCalled();
    act(() => useRunnerStore.getState().setViewingAs('detective2'));
    act(() => useGameStateStore.getState().setCurrentTurn('detective2'));
    expect(lastBand().yourTurn).toHaveBeenCalledTimes(1);
  });

  it('chaseMusic_firstClick_wakesTheBand', () => {
    render(<ChaseMusic />);
    fireEvent.click(document.body);
    expect(lastBand().wake).toHaveBeenCalledTimes(1);
  });
});
