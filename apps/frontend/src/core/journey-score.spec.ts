import { FakeAudio, installFakeAudio } from '../test/fake-audio';
import { createJourneyScore, type JourneySound } from './journey-score';
import { journeyMs } from './journey-timing';
import type { TransportKind } from './map-data';
import { THEME_NAMES } from './theme-registry';

const RIDES: readonly TransportKind[] = ['taxi', 'bus', 'underground', 'river'];
const everySound: JourneySound[] = THEME_NAMES.flatMap((theme) =>
  RIDES.flatMap((ride) => [false, true].map((hushed) => ({ theme, ride, hushed })))
);
const times = (audio: FakeAudio, end: 'start' | 'stop') =>
  audio.sources.flatMap((source) => source[end].mock.calls.map(([at]) => at ?? 0));

describe('journey score', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installFakeAudio();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(everySound)('journeyScore_$theme $ride hushed=$hushed_endsWithTheRide', (sound) => {
    const score = createJourneyScore(sound);
    const audio = FakeAudio.last;
    audio.currentTime = journeyMs(sound.ride) / 1000 - 2.2;
    score?.arrive();
    expect(times(audio, 'start').every((at) => Number.isFinite(at) && at >= 0)).toBe(true);
    expect(Math.max(...times(audio, 'stop'))).toBeLessThan(journeyMs(sound.ride) / 1000 + 1.2);
    score?.stop();
    vi.advanceTimersByTime(1000);
    expect(audio.close).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('journeyScore_arrivingTwice_brakesOnce', () => {
    const score = createJourneyScore({ ride: 'bus', theme: 'classic', hushed: false });
    score?.arrive();
    const { length } = FakeAudio.last.sources;
    score?.arrive();
    expect(FakeAudio.last.sources).toHaveLength(length);
  });

  it.each([
    ['classic', 'bus', 2090],
    ['toronto', 'bus', 742],
    ['toronto', 'taxi', 2350],
  ] as const)('journeyScore_hiddenTicketOn %s %s_ringsNoBell', (theme, ride, bell) => {
    const pitches = (hushed: boolean) => {
      createJourneyScore({ ride, theme, hushed })?.arrive();
      return FakeAudio.last.sources.flatMap((s) => s.frequency.setValueAtTime.mock.calls.map(([pitch]) => pitch));
    };
    expect(pitches(false)).toContain(bell);
    expect(pitches(true)).not.toContain(bell);
  });

  it('journeyScore_withoutAudio_isNull', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(createJourneyScore({ ride: 'taxi', theme: 'classic', hushed: false })).toBeNull();
  });
});
