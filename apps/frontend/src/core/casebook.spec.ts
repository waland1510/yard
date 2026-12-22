import { casebookMonths, readCasebook, readRecord, totalsOf, unfiledCount } from './casebook';
import { dailyCase, possibleHideouts } from './daily-case';

const missesOf = (number: number) => {
  const file = dailyCase(number);
  return [...possibleHideouts(file, [])].filter((node) => node !== file.hideout);
};
const bookOf = (record: unknown, casebook: unknown = null) => ({
  ...readRecord(record),
  ...readCasebook(casebook, record),
});
const pagesOf = (today: number, record: unknown, casebook: unknown = null) =>
  casebookMonths(today, bookOf(record, casebook)).flatMap(({ pages }) => pages);
const stampsOf = (today: number, record: unknown, casebook: unknown = null) =>
  Object.fromEntries(pagesOf(today, record, casebook).map(({ number, stamp, raids }) => [number, [stamp, raids]]));

describe('casebook from an older save', () => {
  const streak = {
    caseNumber: 6,
    raids: [missesOf(6)[0], dailyCase(6).hideout],
    played: 5,
    caught: 4,
    streak: 3,
    bestStreak: 3,
    lastCaught: 6,
    spread: [1, 2, 1],
  };

  it('casebook_oldSaveOnAStreak_stampsTheStreakAndCountsOnlyKnownRaids', () => {
    expect(stampsOf(7, streak)).toEqual({
      7: ['open', null],
      6: ['caught', 2],
      5: ['caught', null],
      4: ['caught', null],
      3: ['unfiled', null],
      2: ['unfiled', null],
      1: ['unfiled', null],
    });
    expect(unfiledCount(bookOf(streak))).toBe(2);
  });

  it('casebook_oldSaveFullyAccountedFor_callsTheOtherDaysUnsolved', () => {
    expect(stampsOf(7, { ...streak, played: 3, caught: 3 })[2]).toEqual(['unsolved', null]);
  });

  it('casebook_oldSaveEndingInALoss_stampsTheLossAndTheLastArrest', () => {
    const raids = missesOf(6).slice(0, 3);
    const stamps = stampsOf(6, { ...streak, raids, streak: 0, lastCaught: 4 });
    expect(stamps[6]).toEqual(['escaped', null]);
    expect(stamps[4]).toEqual(['caught', null]);
    expect(stamps[5]).toEqual(['unfiled', null]);
  });

  it('casebook_oldSaveMidCase_doesNotCallItALoss', () => {
    const record = { ...streak, raids: missesOf(6).slice(0, 2), lastCaught: 5, streak: 2, played: 2, caught: 2 };
    expect(stampsOf(7, record)[6]).toEqual(['unsolved', null]);
  });

  it('casebook_launchDayMidCaseWithFiveRaids_doesNotCallItALoss', () => {
    const record = { caseNumber: 1, raids: missesOf(1).slice(0, 4), spread: [0, 0, 0, 0, 0] };
    expect(stampsOf(2, record)[1]).toEqual(['unsolved', null]);
    expect(stampsOf(2, { ...record, raids: missesOf(1).slice(0, 5) })[1]).toEqual(['escaped', null]);
  });
});

describe('casebook from a damaged save', () => {
  it.each([
    ['null', null],
    ['a list', [1, 2]],
    ['text', 'oops'],
    ['wrong types', { caseNumber: 'x', raids: 'y', played: null, streak: {}, spread: { 0: 1 } }],
    ['impossible numbers', { caseNumber: 1e15, raids: [-4, 9999, null], streak: 1e15, lastCaught: 1e15, played: -3 }],
    ['a streak from the future', { caseNumber: 2, lastCaught: 900_000, streak: 900_000, spread: ['a', -1, 2.5] }],
  ])('casebook_%s_inventsNothing', (_, saved) => {
    for (const stamps of [stampsOf(3, saved, saved), stampsOf(3, saved, { files: saved, unfiledTo: 'x' })]) {
      expect(stamps).toEqual({ 1: ['unsolved', null], 2: ['unsolved', null], 3: ['open', null] });
    }
    expect(totalsOf(bookOf(saved)).spread).toEqual([0, 0, 0]);
  });

  it('casebook_oneDamagedFile_losesOnlyThatFile', () => {
    const files = {
      1: { caught: true, raids: [dailyCase(1).hideout], late: false },
      2: 'banana',
      3: { caught: true, raids: ['?'] },
      [-4]: { caught: true, raids: null },
    };
    const stamps = stampsOf(4, { played: 3, caught: 3, caseNumber: 3, lastCaught: 1 }, { files, unfiledTo: 0 });
    expect(stamps).toEqual({
      4: ['open', null],
      3: ['caught', null],
      2: ['unfiled', null],
      1: ['caught', 1],
    });
  });

  it('casebook_lostTotals_countsTheCasesOnFile', () => {
    const files = {
      1: { caught: true, raids: [dailyCase(1).hideout], late: false },
      2: { caught: false, raids: missesOf(2).slice(0, 3), late: false },
    };
    expect(totalsOf(bookOf(null, { files, unfiledTo: 0 }))).toMatchObject({ played: 2, solved: 1, spread: [1, 0, 0] });
  });
});

describe('casebookMonths', () => {
  const caught = (number: number, late = false) => ({ caught: true, raids: [dailyCase(number).hideout], late });

  it('casebookMonths_newYear_startsANewMonthWithTheNewestFirst', () => {
    const months = casebookMonths(13, bookOf(null));
    expect(months.map(({ month }) => month)).toEqual(['January 2027', 'December 2026']);
    expect(months[0].pages.map(({ number }) => number)).toEqual([13, 12]);
  });

  it('casebookMonths_lateArrest_isStampedButTiedToNoStreak', () => {
    const files = { 1: caught(1), 2: caught(2), 3: caught(3, true), 4: caught(4) };
    const tied = pagesOf(4, null, { files, unfiledTo: 0 }).map(({ tiedToOlder, tiedToNewer }) => [
      tiedToOlder,
      tiedToNewer,
    ]);
    expect(tied).toEqual([
      [false, false],
      [false, false],
      [true, false],
      [false, true],
    ]);
  });
});
