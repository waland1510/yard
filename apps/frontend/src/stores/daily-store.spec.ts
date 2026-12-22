import { dailyCase, PRACTICE_FROM, possibleHideouts, RAIDS } from '../core/daily-case';
import { useDailyStore } from './daily-store';

const store = () => useDailyStore.getState();
const missesOf = (number: number) => {
  const file = dailyCase(number);
  return [...possibleHideouts(file, [])].filter((node) => node !== file.hideout);
};
const play = (number: number, misses: number, ranked = true) => {
  const file = dailyCase(number);
  store().open(number, ranked);
  for (const node of missesOf(number).slice(0, misses)) store().raid(file, node);
  if (misses < RAIDS) store().raid(file, file.hideout);
};

describe('dailyStore', () => {
  beforeEach(() => window.localStorage.clear());

  it('dailyStore_caughtOnConsecutiveDays_buildsAStreak', () => {
    play(1, 0);
    play(2, 2);
    expect(store()).toMatchObject({ played: 2, caught: 2, streak: 2, bestStreak: 2, spread: [1, 0, 1] });
  });

  it('dailyStore_skippedDay_endsTheStreakButKeepsTheBest', () => {
    play(1, 0);
    play(2, 0);
    store().open(4, true);
    expect(store()).toMatchObject({ streak: 0, bestStreak: 2 });
  });

  it('dailyStore_everyRaidMissed_losesAndEndsTheStreak', () => {
    play(1, 0);
    play(2, RAIDS);
    expect(store()).toMatchObject({ played: 2, caught: 1, streak: 0 });
    store().raid(dailyCase(2), dailyCase(2).hideout);
    expect(store().raids).toHaveLength(RAIDS);
  });

  it('dailyStore_reopenedToday_remembersTheRaids', () => {
    const [miss] = missesOf(3);
    store().open(3, true);
    store().raid(dailyCase(3), miss);
    store().raid(dailyCase(3), miss);
    store().open(3, true);
    expect(store().raids).toEqual([miss]);
  });

  it('dailyStore_archiveCase_countsForNothingAndLeavesTodayAlone', () => {
    const [miss] = missesOf(5);
    store().open(5, true);
    store().raid(dailyCase(5), miss);
    play(2, 1, false);
    expect(store()).toMatchObject({ played: 0, caught: 0 });
    store().open(5, true);
    expect(store().raids).toEqual([miss]);
  });

  it('dailyStore_recordFromFiveRaidDays_keepsTheStreak', () => {
    window.localStorage.setItem(
      'yard-daily-mr-x',
      JSON.stringify({ caseNumber: 1, played: 1, caught: 1, streak: 1, lastCaught: 1, spread: [0, 1, 0, 0, 0] })
    );
    store().open(2, true);
    expect(store()).toMatchObject({ played: 1, streak: 1, spread: [0, 1, 0] });
  });

  it('dailyStore_corruptStorage_startsFresh', () => {
    window.localStorage.setItem('yard-daily-mr-x', '{oops');
    store().open(1, true);
    expect(store()).toMatchObject({ raids: [], played: 0 });
  });

  it('dailyStore_closedCases_areFiledWithTheirRaids', () => {
    play(1, 1);
    play(2, RAIDS);
    expect(store().files).toEqual({
      1: { caught: true, raids: [missesOf(1)[0], dailyCase(1).hideout], late: false },
      2: { caught: false, raids: missesOf(2).slice(0, RAIDS), late: false },
    });
  });

  it('dailyStore_lateArrest_isFiledWithoutTouchingTheStreak', () => {
    play(3, 0);
    const before = window.localStorage.getItem('yard-daily-mr-x');
    play(2, 0, false);
    expect(store().files[2]).toMatchObject({ caught: true, late: true });
    expect(window.localStorage.getItem('yard-daily-mr-x')).toBe(before);
    store().open(4, true);
    expect(store()).toMatchObject({ played: 1, streak: 1, bestStreak: 1 });
  });

  it('dailyStore_filedCaseReopened_staysClosedAndKeepsItsFirstResult', () => {
    play(1, RAIDS);
    store().open(1, false);
    expect(store().raids).toHaveLength(RAIDS);
    store().raid(dailyCase(1), dailyCase(1).hideout);
    expect(store().files[1].caught).toBe(false);
  });

  it('dailyStore_practiceCase_isNeverFiled', () => {
    play(PRACTICE_FROM + 3, 0, false);
    expect(store().files).toEqual({});
  });

  it('dailyStore_olderSave_keepsItsStreakAndIsFiledBeforeTheNextCaseReplacesIt', () => {
    const record = {
      caseNumber: 2,
      raids: [dailyCase(2).hideout],
      played: 2,
      caught: 2,
      streak: 2,
      bestStreak: 2,
      lastCaught: 2,
      spread: [2, 0, 0],
    };
    window.localStorage.setItem('yard-daily-mr-x', JSON.stringify(record));
    play(3, 1);
    expect(store()).toMatchObject({ played: 3, caught: 3, streak: 3, bestStreak: 3, spread: [2, 1, 0] });
    expect(store().files[1]).toEqual({ caught: true, raids: null, late: false });
    expect(store().files[2]).toEqual({ caught: true, raids: record.raids, late: false });
  });

  it('dailyStore_corruptCasebook_leavesTheStreakAlone', () => {
    play(1, 0);
    play(2, 0);
    window.localStorage.setItem('yard-daily-casebook', '{oops');
    play(3, 0);
    expect(store()).toMatchObject({ played: 3, streak: 3 });
    expect(Object.keys(store().files)).toEqual(['1', '2', '3']);
  });

  it('dailyStore_partlyDamagedSave_keepsWhatCanStillBeRead', () => {
    window.localStorage.setItem(
      'yard-daily-mr-x',
      JSON.stringify({ caseNumber: 4, raids: 'gone', played: 9, caught: 8, streak: 5, bestStreak: 6, lastCaught: 4 })
    );
    store().open(5, true);
    expect(store()).toMatchObject({ played: 9, streak: 5, bestStreak: 6, spread: [0, 0, 0] });
  });
});
