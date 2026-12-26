import { FakeAudio, installFakeAudio } from '../test/fake-audio';
import { SIGNALS } from './chase-pressure';
import { playSignal } from './chase-signal';
import { createManhuntScore } from './manhunt-score';
import type { ThemeName } from './theme-registry';

beforeEach(() => {
  vi.useFakeTimers();
  installFakeAudio();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each(Object.keys(SIGNALS) as ThemeName[])('manhuntScore_%s_playsAFiniteWarningOnThePrivateBus', (theme) => {
  const score = createManhuntScore();
  score?.siren(theme);
  const audio = FakeAudio.last;
  expect(audio.sources.length).toBeGreaterThan(0);
  for (const source of audio.sources) {
    expect(source.start).toHaveBeenCalledOnce();
    expect(source.stop).toHaveBeenCalledOnce();
  }
  score?.stop();
  vi.advanceTimersByTime(500);
  expect(audio.close).toHaveBeenCalledOnce();
});

it('playSignal_publicRadioAndDeadline_shareTheEffectsBus', () => {
  for (const cue of ['watch', 'final', 'closing', 'near', 'lock'] as const) {
    const stop = playSignal('toronto', cue);
    expect(stop).toBeTypeOf('function');
    stop?.();
  }
  expect(FakeAudio.all).toHaveLength(1);
  expect(FakeAudio.last.sources.every((source) => source.start.mock.calls.length === 1)).toBe(true);
});
