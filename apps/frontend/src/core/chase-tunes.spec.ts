import { barsIn, type Chapter, chord, PHRASE_BARS, tuneFor } from './chase-tunes';
import { THEME_NAMES } from './theme-registry';

const CHAPTERS: readonly Chapter[] = ['night', 'footsteps', 'shadows', 'closing', 'last-rounds'];
const TURNS = Array.from({ length: 30 }, (_, turn) => turn);
const everyTune = THEME_NAMES.flatMap((theme) =>
  CHAPTERS.flatMap((chapter) => TURNS.map((turn) => ({ chapter, theme, tune: tuneFor(chapter, turn, theme, 'seed') })))
);

describe('chord', () => {
  it('chord_byName_isSpelledOutForTheBand', () => {
    expect(chord('Dm9')).toEqual({ root: 38, keys: [53, 57, 60, 64] });
    expect(chord('A7b9')).toEqual({ root: 33, keys: [55, 58, 61, 64] });
    expect(chord('Bbmaj7')).toEqual({ root: 34, keys: [53, 57, 58, 62] });
    expect(chord('Dm9', 2)).toEqual({ root: 40, keys: [55, 59, 62, 66] });
  });
});

describe('tuneFor', () => {
  it('tuneFor_everyWorldAndChapter_isWrittenOutInFull', () => {
    for (const { tune } of everyTune) {
      for (const half of [tune.verse, tune.bridge]) {
        expect(half).toHaveLength(PHRASE_BARS);
        for (const { root, keys } of half) {
          expect(new Set(keys).size).toBe(4);
          expect([root, ...keys].every(Number.isInteger)).toBe(true);
        }
      }
      expect(tune.second).not.toBe(tune.lead);
      expect(tune.melody).toHaveLength(PHRASE_BARS);
    }
  });

  it('tuneFor_everyMelody_staysInReachAndRestsOnItsChords', () => {
    for (const { tune } of everyTune) {
      const sung = tune.melody.flat();
      expect(sung.length).toBeGreaterThanOrEqual(4);
      for (const [bar, notes] of tune.melody.entries()) {
        const { root, keys } = tune.verse[bar];
        const pitches = new Set([root, ...keys].map((key) => key % 12));
        for (const [beat, key, beats] of notes) {
          expect(key).toBeGreaterThanOrEqual(62);
          expect(key).toBeLessThanOrEqual(78);
          expect(beat).toBeLessThan(4);
          if (beats > 0.7) expect(pitches).toContain(key % 12);
        }
      }
      const leaps = sung.slice(1).map(([, key], i) => Math.abs(key - sung[i][1]));
      expect(Math.max(...leaps)).toBeLessThanOrEqual(12);
    }
  });

  it.each(THEME_NAMES)('tuneFor_gameAfterGameIn_%s_neverPlaysTheSameTuneTwiceRunning', (theme) => {
    for (const chapter of CHAPTERS) {
      const tunes = TURNS.map((turn) => JSON.stringify(tuneFor(chapter, turn, theme, 'seed')));
      expect(new Set(tunes).size).toBe(TURNS.length);
      const openings = TURNS.map((turn) => JSON.stringify(tuneFor(chapter, turn, theme, 'seed').verse));
      expect(openings.some((verse, i) => verse === openings[i - 1])).toBe(false);
    }
  });

  it('tuneFor_twoWorlds_haveBandsOfTheirOwn', () => {
    const bands = THEME_NAMES.map((theme) =>
      [...new Set(everyTune.filter((entry) => entry.theme === theme).map(({ tune }) => tune.lead))].sort().join()
    );
    expect(new Set(bands).size).toBe(THEME_NAMES.length);
  });

  it('tuneFor_untilTheLastRounds_leavesTheStreetAlone', () => {
    for (const { chapter, tune } of everyTune) {
      if (chapter === 'last-rounds') expect(tune.rest).toBe(0);
      else expect(tune.rest / barsIn(tune)).toBeGreaterThan(0.15);
      if (chapter === 'night') expect(tune.rest / barsIn(tune)).toBeGreaterThan(0.33);
    }
  });
});
