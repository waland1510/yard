// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { silenceLocationAudio, startLandmarkAmbience } from '../core/audio-bus';
import type { LandmarkScene } from '../core/map-data';
import { hasSounds, loadSounds, startWorldAmbience } from '../core/world-ambience';
import { useCallStore } from '../stores/call-store';
import { useRunnerStore } from '../stores/runner-store';
import { installFakeAudio } from '../test/fake-audio';
import { useLandmarkAudio } from './use-landmark-audio';

vi.mock('../core/audio-bus', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../core/audio-bus')>()),
  startLandmarkAmbience: vi.fn(),
  silenceLocationAudio: vi.fn(),
}));
vi.mock('../core/world-ambience', async (importOriginal) => {
  const own = await importOriginal<typeof import('../core/world-ambience')>();
  return { ...own, startWorldAmbience: vi.fn(own.startWorldAmbience) };
});

function visit(initialProps: LandmarkScene, theme = 'classic') {
  const start = { current: null };
  return renderHook((landmark: LandmarkScene) => useLandmarkAudio(landmark, theme, start), { initialProps });
}

beforeEach(() => {
  vi.clearAllMocks();
  useRunnerStore.setState({ myRole: 'culprit', viewingAs: null, pairingRole: null, muted: false });
  useCallStore.setState({ joining: false, joined: false, othersInCall: 0 });
});

afterEach(() => vi.useRealTimers());

it('landmarkAudio_joiningMidVisit_cutsTheTuneAndResumesOnTheOriginalClock', () => {
  vi.useFakeTimers();
  const stop = vi.fn();
  vi.mocked(startLandmarkAmbience).mockReturnValueOnce(stop);
  const { result } = visit('somerset-house');
  expect(result.current).toBe(true);
  act(() => useCallStore.setState({ joining: true }));
  expect(silenceLocationAudio).toHaveBeenCalledOnce();
  expect(stop).toHaveBeenCalledOnce();
  expect(result.current).toBe(false);
  act(() => useCallStore.setState({ joining: false, joined: true, mic: false }));
  expect(startLandmarkAmbience).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(8000);
  act(() => useCallStore.setState({ joined: false }));
  expect(startLandmarkAmbience).toHaveBeenLastCalledWith('somerset-house', 8);
  expect(result.current).toBe(true);
});

it.each(['viewer', 'controller'] as const)('landmarkAudio_paired%s_keepsNewLocationsOutOfTheCall', (pairingRole) => {
  useRunnerStore.setState({ pairingRole });
  useCallStore.setState({ othersInCall: 1 });
  const { rerender, result } = visit('westminster');
  rerender('camden-market');
  expect(startLandmarkAmbience).not.toHaveBeenCalled();
  expect(result.current).toBe(false);
  act(() => useCallStore.setState({ othersInCall: 0 }));
  expect(startLandmarkAmbience).toHaveBeenCalledWith('camden-market', expect.any(Number));
});

it('landmarkAudio_detectiveOnCall_onlyProtectsTheCulpritView', () => {
  useRunnerStore.setState({ myRole: 'detective1' });
  useCallStore.setState({ joined: true });
  const { result } = visit('camden-market');
  expect(result.current).toBe(true);
  act(() => useRunnerStore.setState({ viewingAs: 'culprit' }));
  expect(result.current).toBe(false);
  expect(silenceLocationAudio).toHaveBeenCalledOnce();
});

it('landmarkAudio_inAThemedWorld_waitsForItsSoundsAndNeverPlaysLondons', async () => {
  installFakeAudio();
  expect(hasSounds('barbie')).toBe(false);
  const { result, unmount } = visit('bank', 'barbie');
  expect(startWorldAmbience).not.toHaveBeenCalled();
  await act(() => loadSounds('barbie'));
  expect(startWorldAmbience).toHaveBeenCalledExactlyOnceWith('bank', 'barbie', expect.any(Number));
  expect(startLandmarkAmbience).not.toHaveBeenCalled();
  expect(result.current).toBe(false);
  unmount();
  vi.unstubAllGlobals();
});
