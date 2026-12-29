import { createRevealScore, STRIKES } from './reveal-score';
import { createSynth, type Synth } from './synth';
import { THEME_NAMES, type ThemeName } from './theme-registry';

vi.mock('./synth', async (original) => ({ ...(await original<typeof import('./synth')>()), createSynth: vi.fn() }));

function strike(theme?: ThemeName, drums?: number) {
  const notes: { at: number; peak: number; pitch: number }[] = [];
  const play = (at: number, peak: number, pitch = 0) => notes.push({ at, peak, pitch });
  vi.mocked(createSynth).mockReturnValue({
    audio: { currentTime: 0 },
    tone: vi.fn((_type, pitch, at, { peak }) => play(at, peak, pitch)),
    hiss: vi.fn((at, { peak }) => play(at, peak)),
    noiseBed: () => ({ gain: { setTargetAtTime: vi.fn() } }),
    close: vi.fn(),
  } as unknown as Synth);
  createRevealScore(theme, drums).strike();
  return notes;
}

describe('createRevealScore', () => {
  it('revealScore_inEachWorld_strikesItsOwnTune', () => {
    const tunes = THEME_NAMES.map((theme) => JSON.stringify(strike(theme)));
    expect(new Set(tunes).size).toBe(THEME_NAMES.length);
    expect(JSON.stringify(strike())).toBe(tunes[THEME_NAMES.indexOf('classic')]);
  });

  it.each(['harry-potter', 'barbie', 'hunger-games', 'toronto'] as const)(
    'revealScore_theTuneOf %s_runsNoLongerOrLouderThanLondons',
    (theme) => {
      const furthest = (notes: ReturnType<typeof strike>) => ({
        at: Math.max(...notes.map(({ at }) => at)),
        peak: Math.max(...notes.map(({ peak }) => peak)),
      });
      const london = furthest(strike('classic'));
      for (const drums of STRIKES) {
        const own = furthest(strike(theme, drums));
        expect(own.at).toBeLessThanOrEqual(london.at);
        expect(own.peak).toBeLessThanOrEqual(london.peak);
      }
    }
  );

  it.each(THEME_NAMES)('revealScore_sightingAfterSightingIn %s_neverSoundsTheSame', (theme) => {
    const heard = STRIKES.map((drums) => JSON.stringify(strike(theme, drums)));
    expect(new Set(heard).size).toBe(STRIKES.length);
  });

  it('revealScore_withoutAudio_staysSilent', () => {
    vi.mocked(createSynth).mockReturnValue(null);
    expect(() => createRevealScore('barbie').strike()).not.toThrow();
  });
});
