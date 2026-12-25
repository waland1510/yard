import { FakeAudio, installFakeAudio } from '../test/fake-audio';
import { CAPITOL_SOUNDS } from './ambience/capitol';
import { DREAM_SOUNDS } from './ambience/dream';
import { barsIn, LONGEST_VOICE, type SoundScenes, type Tune, type Voice } from './ambience/sound-scene';
import { TORONTO_SOUNDS } from './ambience/toronto';
import { WIZARDING_SOUNDS } from './ambience/wizarding';
import { silenceLocationAudio } from './audio-bus';
import { MUSICAL_LANDMARKS } from './chase-music-composer';
import { seededRandom } from './street-ambience';
import { cornerOf } from './street-corner';
import { createSynth } from './synth';
import { hasSounds, hasTune, loadSounds, startWorldAmbience } from './world-ambience';

const WORLDS: readonly (readonly [string, SoundScenes])[] = [
  ['harry-potter', WIZARDING_SOUNDS],
  ['barbie', DREAM_SOUNDS],
  ['hunger-games', CAPITOL_SOUNDS],
  ['toronto', TORONTO_SOUNDS],
];
const landmarks = Object.keys(WIZARDING_SOUNDS) as (keyof SoundScenes)[];

beforeEach(() => {
  vi.useFakeTimers();
  installFakeAudio();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function hear(voice: Voice, seed: number) {
  const synth = createSynth(1);
  if (!synth) throw new Error('no audio');
  const audio = FakeAudio.last;
  const before = audio.sources.length;
  voice(cornerOf(synth, seededRandom(seed)), 10, 1);
  const sources = audio.sources.slice(before);
  synth.close(0);
  return {
    count: sources.length,
    from: Math.min(...sources.map(({ start }) => start.mock.calls[0][0] ?? 0)),
    until: Math.max(...sources.map(({ stop }) => stop.mock.calls[0][0] ?? 0)),
  };
}

describe.each(WORLDS)('world ambience: %s', (theme, scenes) => {
  it('soundScenes_everyVoice_isOverBeforeTheNextOneAndNeverTooDense', () => {
    for (const voice of new Set(landmarks.flatMap((landmark) => scenes[landmark].voices))) {
      const { count, from, until } = hear(voice, 1);
      expect(count, voice.name).toBeGreaterThan(1);
      expect(count, voice.name).toBeLessThan(80);
      expect(from, voice.name).toBeGreaterThanOrEqual(10);
      expect(until, voice.name).toBeLessThan(10 + LONGEST_VOICE + 0.3);
    }
  });

  it('soundScenes_acrossTheWorld_soundDifferentAtEveryLandmark', () => {
    const mixes = landmarks.map((landmark) => {
      const { voices, tune } = scenes[landmark];
      return JSON.stringify([voices.map((voice) => voice.toString()).sort(), tune]);
    });
    expect(new Set(mixes).size).toBe(landmarks.length);
  });

  it('tunes_everyPart_fitsTheLoopAndStaysInHearing', () => {
    const tunes = landmarks.flatMap((landmark) => scenes[landmark].tune ?? []);
    expect(tunes.length).toBeGreaterThan(5);
    expect(new Set(tunes).size).toBe(tunes.length);
    for (const tune of tunes)
      for (const { bars } of tune.parts) {
        expect(barsIn(tune) % bars.length).toBe(0);
        const keys = bars.flat(2).filter((key) => key !== null && key !== 1);
        for (const key of keys) expect(key).toSatisfy((k: number) => k >= 28 && k <= 108);
      }
  });

  it('worldAmbience_stoppedOrOverheard_fallsSilentAndLetsGo', async () => {
    await loadSounds(theme);
    for (const landmark of landmarks) {
      const stop = startWorldAmbience(landmark, theme, 7);
      const audio = FakeAudio.last;
      vi.advanceTimersByTime(4000);
      audio.currentTime += 4;
      stop?.();
      stop?.();
      const { length } = audio.sources;
      vi.advanceTimersByTime(30_000);
      expect(audio.sources, landmark).toHaveLength(length);
      expect(audio.close).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
    }
  });

  it('worldAmbience_whileACallProtectsMrX_isCutFromTheSpeakers', async () => {
    await loadSounds(theme);
    const stop = startWorldAmbience('bank', theme);
    silenceLocationAudio();
    expect(FakeAudio.last.limiter.disconnect).toHaveBeenCalledOnce();
    stop?.();
  });
});

function firstNotes(elapsed: number, tune: Tune) {
  const landmark = landmarks.find((name) => WIZARDING_SOUNDS[name].tune === tune) ?? 'bank';
  const stop = startWorldAmbience(landmark, 'harry-potter', elapsed);
  const [first] = FakeAudio.last.sources
    .flatMap(({ start }) => start.mock.calls.map(([at]) => at ?? 0))
    .filter((at) => at > 0.05);
  stop?.();
  return first;
}

it('worldAmbience_unmutedMidVisit_joinsTheTuneOnTheNextBar', async () => {
  await loadSounds('harry-potter');
  const { tune } = WIZARDING_SOUNDS['bond-street'];
  if (!tune) throw new Error('no tune');
  expect(firstNotes(0, tune)).toBeCloseTo(0.1);
  expect(firstNotes(tune.bar * 3.75, tune)).toBeCloseTo(0.1 + tune.bar * 0.25);
});

it('hasTune_inEachWorld_isAboutThatWorldsOwnSounds', async () => {
  await loadSounds('barbie');
  expect(hasTune('bank', 'barbie')).toBe(false);
  expect(hasTune('camden-market', 'barbie')).toBe(true);
  expect(hasTune('oxford-circus', 'barbie')).toBe(true);
  for (const landmark of landmarks) expect(hasTune(landmark, 'classic')).toBe(MUSICAL_LANDMARKS.has(landmark));
  expect(hasSounds('classic')).toBe(true);
});
