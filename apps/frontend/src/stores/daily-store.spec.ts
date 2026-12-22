import { dailyCase, possibleHideouts, RAIDS } from '../core/daily-case';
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
});
