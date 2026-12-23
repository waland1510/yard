import { type DailyCase, dailyCase, PRACTICE_FROM, possibleHideouts, stopsBetween } from './daily-case';
import { evidenceCopy, shareText } from './daily-share';
import { verdictLine } from './daily-verdict';
import { nodeDisplayName } from './map-data';

const URL = 'https://yard.test/daily';
const CASES = Array.from({ length: 60 }, (_, i) => dailyCase(i + 1));
const missesOf = (file: DailyCase) => [...possibleHideouts(file, [])].filter((node) => node !== file.hideout);
const closings = (file: DailyCase) => {
  const [a, b, c] = missesOf(file);
  return [[file.hideout], [a, file.hideout], [a, b, file.hideout], [a, b, c]];
};
/** The same day with everything else about it changed. */
const swapped = (file: DailyCase): DailyCase => ({ ...dailyCase(file.number + 500), number: file.number });

describe('evidenceCopy', () => {
  it('evidenceCopy_sameDayWithADifferentCase_readsExactlyTheSame', () => {
    for (const file of CASES) {
      const other = swapped(file);
      const others = closings(other);
      closings(file).forEach((raids, i) => {
        expect(evidenceCopy(file, raids, 4, URL)).toEqual(evidenceCopy(other, others[i], 4, URL));
      });
    }
  });

  it('evidenceCopy_caughtOnAStreak_saysHowManyRaidsAndDays', () => {
    const [file] = CASES;
    expect(evidenceCopy(file, closings(file)[1], 5, `${URL}?case=1`)).toMatchObject({
      caseName: 'Case No. 1',
      caught: true,
      outcome: 'Got him in 2 raids',
      streak: '5 days running',
      dare: 'Can you catch him?',
      address: 'yard.test/daily?case=1',
    });
  });

  it('evidenceCopy_escapedOrPractice_claimsNoStreakOrCaseNumber', () => {
    const file = dailyCase(PRACTICE_FROM + 7);
    expect(evidenceCopy(file, closings(file)[3], 0, URL)).toMatchObject({
      caseName: 'Practice case',
      caught: false,
      outcome: 'He got away',
      streak: null,
    });
  });
});

describe('shareText', () => {
  it('shareText_anyClosing_namesNoStop', () => {
    for (const file of CASES) {
      for (const raids of closings(file)) {
        const text = shareText(file, raids, 0, URL).replace(/No\. \d+:|\d\/3/g, '');
        for (const node of [...file.route, ...raids]) {
          expect(text).not.toContain(nodeDisplayName(node, 'classic'));
          expect(text).not.toMatch(new RegExp(`\\b${node}\\b`));
        }
      }
    }
  });

  it('shareText_missesAtTheSameDistances_readsTheSameWhereverTheyWere', () => {
    const [file] = CASES;
    const misses = missesOf(file);
    const distance = (node: number) => stopsBetween(node, file.hideout);
    const pair = misses.filter((node) => distance(node) === distance(misses[0]));
    expect(pair.length).toBeGreaterThan(1);
    expect(shareText(file, [pair[0], file.hideout], 0, URL)).toBe(shareText(file, [pair[1], file.hideout], 0, URL));
  });
});

describe('verdictLine', () => {
  it('verdictLine_everyEnding_hasItsOwnLines', () => {
    const lines = (caught: boolean, raids: number) =>
      new Set(Array.from({ length: 8 }, (_, i) => verdictLine(i + 1, caught, raids)));
    const all = [lines(true, 1), lines(true, 2), lines(true, 3), lines(false, 3)];
    expect(new Set(all.flatMap((set) => [...set])).size).toBe(16);
    expect(all[0]).toContain('Sherlock would be jealous.');
    expect(all[3]).toContain('He waved at you from the bus.');
    expect(verdictLine(1, true, 5)).toBe(verdictLine(1, true, 3));
  });
});
