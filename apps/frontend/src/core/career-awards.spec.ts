import type { CaseRecord } from './career';
import { achievements, careerHighlights, personalRecords } from './career-awards';
import { THEME_NAMES } from './theme-registry';

const game = (channel: string, options: Partial<CaseRecord> = {}): CaseRecord => ({
  channel,
  side: 'detective',
  won: true,
  rounds: 9,
  points: 90,
  ...options,
});
const earned = (games: CaseRecord[]) =>
  achievements(games)
    .filter((pin) => pin.earned)
    .map((pin) => pin.id);

describe('career awards', () => {
  it('achievements_withOlderCases_keepsVerifiedProgressWithoutInventingAWorld', () => {
    const games = [game('quick-hard-a'), game('b', { side: 'fugitive' }), game('c', { points: 260 })];
    expect(earned(games)).toEqual(['versatile', 'streak', 'hard', 'inspector']);
    expect(personalRecords(games).games).toBe(3);
    expect(personalRecords(games, 'classic').games).toBe(0);
  });
  it('achievements_withWinsInEveryWorld_unlocksTheSetOnlyAfterTheFifthDistinctWin', () => {
    const wins = THEME_NAMES.map((theme, i) => game(`win${i}`, { theme, points: 40 }));
    const before = [
      ...wins.slice(0, -1),
      game('repeat', { theme: wins[0].theme }),
      game('hard-loss', { theme: wins[4].theme, won: false }),
    ];
    expect(achievements(before)).toContainEqual({ id: 'all', value: 4, target: 5, earned: false });
    expect(earned(before)).not.toContain('hard');
    expect(careerHighlights(before, wins[4])?.pins).toEqual([wins[4].theme, 'inspector', 'all']);
    expect(earned(wins)).toEqual([...THEME_NAMES, 'streak', 'all']);
    expect(achievements(wins).find((pin) => pin.id === 'streak')?.value).toBe(3);
  });
  it('achievements_whenAStreakBreaks_resetsProgressButKeepsAnEarnedPin', () => {
    const two = [game('a'), game('b')];
    const loss = game('loss', { won: false });
    const chain = (games: CaseRecord[]) => achievements(games).find((pin) => pin.id === 'streak');
    expect(chain(two)?.value).toBe(2);
    expect(chain([...two, loss])?.value).toBe(0);
    expect(chain([...two, game('c'), loss])?.earned).toBe(true);
  });
  it('personalRecords_withMixedResults_tracksBothConsecutiveAndBestRunsInTheChosenWorld', () => {
    const games = [
      game('a', { theme: 'barbie' }),
      game('b', { theme: 'toronto', won: false }),
      game('c', { theme: 'barbie', side: 'fugitive', rounds: 24 }),
      game('d', { theme: 'toronto', points: 125 }),
    ];
    expect(personalRecords(games)).toMatchObject({ games: 4, streak: 2, bestStreak: 2, highScore: 125 });
    expect(personalRecords(games, 'barbie')).toMatchObject({
      games: 2,
      captures: 1,
      escapes: 1,
      streak: 2,
      longestRun: 24,
      highScore: 90,
    });
    expect(personalRecords([...games, game('e', { theme: 'barbie', won: false })], 'barbie')).toMatchObject({
      bestStreak: 2,
      streak: 0,
    });
  });
  it('careerHighlights_forAnImprovedResult_announcesOnlyNewWorldBestsAndNewPins', () => {
    const a = game('a', { theme: 'toronto' });
    const b = game('b', { theme: 'toronto', rounds: 7, points: 100 });
    expect(careerHighlights([], a)).toMatchObject({ pins: ['toronto'], records: [] });
    expect(careerHighlights([a, game('x', { theme: 'classic', won: false, points: 130 })], b)).toEqual({
      theme: 'toronto',
      pins: [],
      records: [
        { key: 'quickestCapture', value: 7 },
        { key: 'bestStreak', value: 2 },
        { key: 'highScore', value: 100 },
      ],
    });
    expect(careerHighlights([a, b], game('c', { theme: 'toronto', won: false }))?.records).toEqual([]);
  });
  it('careerHighlights_forALongerEscape_awardsTheRunEvenWithoutAWin', () => {
    const run = game('a', { theme: 'classic', side: 'fugitive', won: false });
    expect(careerHighlights([run], { ...run, channel: 'b', rounds: 12 })?.records).toEqual([
      { key: 'longestRun', value: 12 },
    ]);
  });
  it('careerHighlights_forReplaysAndDemos_isSilent', () => {
    expect(careerHighlights([game('x')], game('x'))).toBeNull();
    expect(careerHighlights([], game('mock-tour'))).toBeNull();
  });
});
