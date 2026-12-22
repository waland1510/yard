import {
  BEATS_PER_BAR,
  beatSeconds,
  chapterAt,
  composeBar,
  cueAfter,
  type MusicCue,
  type Voice,
} from './chase-music-composer';
import { SHOW_CULPRIT_AT_MOVES } from './map-data';

const ROUNDS = Array.from({ length: 24 }, (_, round) => round);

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
const voices = (round: number) => new Set(play({ round, holding: false }).map((note) => note.voice));

describe('chase music composer', () => {
  it('cueAfter_everyRound_holdsItsBreathOnlyBeforeASighting', () => {
    const held = ROUNDS.filter((round) => cueAfter(round).holding);
    expect(held).toEqual(SHOW_CULPRIT_AT_MOVES.map((round) => round - 1));
  });

  it('composeBar_everyRound_keepsEveryNotePlayable', () => {
    for (const round of ROUNDS) {
      for (const holding of [false, true]) {
        for (const { voice, beat, beats, key, level } of play({ round, holding })) {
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
    expect(new Set(chapters.map(chapterAt)).size).toBe(5);
    const notes = chapters.map((round) => play({ round, holding: false }).length / beatSeconds(round));
    expect(notes).toEqual([...notes].sort((a, b) => a - b));
    const tempos = ROUNDS.map(beatSeconds);
    expect(tempos).toEqual([...tempos].sort((a, b) => b - a));
  });

  it('composeBar_firstAndLastRounds_goFromJazzToElectronics', () => {
    const electronic: Voice[] = ['pulse', 'kick', 'strings'];
    expect(electronic.some((voice) => voices(1).has(voice))).toBe(false);
    expect(electronic.every((voice) => voices(22).has(voice))).toBe(true);
    expect(voices(1)).toContain('vibes');
  });

  it('composeBar_holdingItsBreath_thinsOutAndInhalesOnce', () => {
    for (const round of [2, 7, 12, 17, 23]) {
      const held = play({ round, holding: true });
      expect(held.length).toBeLessThan(play({ round, holding: false }).length);
      expect(held.filter((note) => note.voice === 'inhale')).toHaveLength(1);
      expect(held.some((note) => note.voice === 'horn' || note.voice === 'swish')).toBe(false);
    }
  });
});
