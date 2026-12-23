import { FULL_GAME, QUICK_GAME } from '@yard/shared-utils';
import {
  BEATS_PER_BAR,
  beatSeconds,
  chapterAt,
  composeBar,
  cueAfter,
  type MusicCue,
  type Voice,
} from './chase-music-composer';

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

const play = (cue: MusicCue, bars = 16) => {
  const random = seeded(7);
  return Array.from({ length: bars }, (_, bar) => composeBar(cue, bar, random)).flat();
};
const voices = (round: number) => new Set(play({ round, holding: false, rules }).map((note) => note.voice));

describe('chase music composer', () => {
  it.each(GAMES)('cueAfter_everyRoundOfA $length Game_holdsItsBreathOnlyBeforeASighting', (rules) => {
    const held = ROUNDS.filter((round) => round < rules.rounds && cueAfter(round, rules).holding);
    expect(held).toEqual(rules.reveals.map((round) => round - 1));
  });

  it('composeBar_everyRound_keepsEveryNotePlayable', () => {
    for (const round of ROUNDS) {
      for (const holding of [false, true]) {
        for (const { voice, beat, beats, key, level } of play({ round, holding, rules })) {
          expect(beat).toBeGreaterThanOrEqual(0);
          expect(beat).toBeLessThan(BEATS_PER_BAR);
          expect(beats).toBeGreaterThan(0);
          expect(level).toBeGreaterThan(0);
          expect(level).toBeLessThanOrEqual(1.5);
          if (voice === 'bass') expect(key).toBeGreaterThanOrEqual(31);
          if (voice === 'bass') expect(key).toBeLessThanOrEqual(52);
        }
      }
    }
  });

  it('composeBar_asTheHuntGoesOn_getsBusierAndFaster', () => {
    const chapters = [1, 5, 10, 15, 22];
    expect(new Set(chapters.map((round) => chapterAt({ round, rules }))).size).toBe(5);
    const notes = chapters.map(
      (round) => play({ round, holding: false, rules }).length / beatSeconds({ round, rules })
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
    expect(voices(1)).toContain('vibes');
  });

  it('composeBar_holdingItsBreath_thinsOutAndInhalesOnce', () => {
    for (const round of [2, 7, 12, 17, 23]) {
      const held = play({ round, holding: true, rules });
      expect(held.length).toBeLessThan(play({ round, holding: false, rules }).length);
      expect(held.filter((note) => note.voice === 'inhale')).toHaveLength(1);
      expect(held.some((note) => note.voice === 'horn' || note.voice === 'swish')).toBe(false);
    }
  });
});
