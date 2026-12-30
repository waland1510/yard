import { FULL_GAME, QUICK_GAME } from '@yard/shared-utils';
import type { Note, Voice } from './chase-band';
import { BEATS_PER_BAR, beatSeconds, chapterAt, composeBar, cueAfter, type MusicCue } from './chase-music-composer';
import { barsIn, PHRASE_BARS, type Tune, tuneFor } from './chase-tunes';
import { THEME_NAMES } from './theme-registry';

const GAMES = [FULL_GAME, QUICK_GAME];
const rules = FULL_GAME;
const ROUNDS = Array.from({ length: rules.rounds }, (_, round) => round);

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const tunesAt = (round: number) =>
  THEME_NAMES.flatMap((theme) =>
    Array.from({ length: 12 }, (_, turn) => tuneFor(chapterAt({ round, rules }), turn, theme, 'seed'))
  );
const playBars = (cue: MusicCue, tune: Tune, bars = tune.form.length * PHRASE_BARS) => {
  const random = seeded(7);
  return Array.from({ length: bars }, (_, bar) => composeBar(cue, bar, random, tune));
};
const play = (cue: MusicCue) => tunesAt(cue.round).flatMap((tune) => playBars(cue, tune).flat());
const notesPerBar = (cue: MusicCue) => {
  const bars = tunesAt(cue.round).flatMap((tune) => playBars(cue, tune));
  return bars.flat().length / bars.length;
};
const voices = (round: number) => new Set(play({ round, holding: false, rules }).map((note) => note.voice));

function playable({ voice, beat, beats, key, level }: Note): boolean {
  return (
    Number.isFinite(beat) &&
    beat >= 0 &&
    beat < BEATS_PER_BAR &&
    Number.isFinite(beats) &&
    beats > 0 &&
    Number.isFinite(level) &&
    level > 0 &&
    level <= 1.5 &&
    (voice !== 'bass' || (Number.isFinite(key) && key >= 31 && key <= 52))
  );
}

describe('chase music composer', () => {
  it.each(GAMES)('cueAfter_everyRoundOfA $length Game_holdsItsBreathOnlyBeforeASighting', (rules) => {
    const held = ROUNDS.filter((round) => round < rules.rounds && cueAfter(round, rules).holding);
    expect(held).toEqual(rules.reveals.map((round) => round - 1));
  });

  it('composeBar_everyRound_keepsEveryNotePlayable', () => {
    for (const round of ROUNDS) {
      for (const holding of [false, true]) {
        const invalid = play({ round, holding, rules }).find((note) => !playable(note));
        expect(invalid, `round ${round}, holding=${holding}`).toBeUndefined();
      }
    }
  });

  it('composeBar_asTheHuntGoesOn_getsBusierAndFaster', () => {
    const chapters = [1, 5, 10, 15, 22];
    expect(new Set(chapters.map((round) => chapterAt({ round, rules }))).size).toBe(5);
    const notes = chapters.map(
      (round) => notesPerBar({ round, holding: false, rules }) / beatSeconds({ round, rules })
    );
    expect(notes).toEqual([...notes].sort((a, b) => a - b));
    const tempos = ROUNDS.map((round) => beatSeconds({ round, rules }));
    expect(tempos).toEqual([...tempos].sort((a, b) => b - a));
  });

  it.each([
    [FULL_GAME, [0, 3, 8, 13, 20]],
    [QUICK_GAME, [0, 2, 4, 7, 10]],
  ])('chapterAt_inEitherLength_tellsTheWholeStory', (rules, opens) => {
    const chapters = Array.from({ length: rules.rounds }, (_, round) => chapterAt({ round, rules }));
    const turns = chapters.flatMap((chapter, round) => (chapter === chapters[round - 1] ? [] : [round]));
    expect(turns).toEqual(opens);
  });

  it('composeBar_firstAndLastRounds_goFromJazzToElectronics', () => {
    const electronic: Voice[] = ['pulse', 'kick', 'strings'];
    expect(electronic.some((voice) => voices(1).has(voice))).toBe(false);
    expect(electronic.every((voice) => voices(22).has(voice))).toBe(true);
    expect([...voices(1)]).toEqual(expect.arrayContaining(['vibes', 'horn', 'bass', 'tap']));
  });

  it('composeBar_holdingItsBreath_thinsOutAndInhalesOnce', () => {
    for (const round of [2, 7, 12, 17, 23]) {
      expect(notesPerBar({ round, holding: true, rules })).toBeLessThan(
        notesPerBar({ round, holding: false, rules }) / 2
      );
      for (const tune of tunesAt(round)) {
        const held = playBars({ round, holding: true, rules }, tune, 40);
        expect(held.flat().filter((note) => note.voice === 'inhale')).toHaveLength(1);
        expect(held.flat().some((note) => note.voice === tune.lead)).toBe(false);
        expect(held.slice(8).filter((bar) => bar.length === 0)).toHaveLength(16);
      }
    }
  });

  it('composeBar_tuneIsOver_leavesTheStreetToItselfUntilTheNext', () => {
    for (const round of [1, 5, 10, 15]) {
      const cue = { round, holding: false, rules };
      for (const tune of tunesAt(round)) {
        const bars = playBars(cue, tune, barsIn(tune));
        expect(bars.slice(0, -tune.rest).every((bar) => bar.length > 0)).toBe(true);
        expect(bars.slice(-tune.rest).flat()).toEqual([]);
      }
    }
  });

  it('composeBar_leadAndSecond_shareTheTune', () => {
    const cue = { round: 5, holding: false, rules };
    for (const tune of tunesAt(5)) {
      const players = new Set(
        playBars(cue, tune)
          .flat()
          .map((note) => note.voice)
      );
      expect(players).toContain(tune.lead);
      expect(players).toContain(tune.second);
    }
  });
});
