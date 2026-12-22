import { daysLeft, weekDates, weekOn } from './weekly-calendar';

describe('weekOn', () => {
  it('weekOn_firstWeek_runsFromMondayMidnightToSundayMidnight', () => {
    expect(weekOn(new Date(2026, 11, 21, 0, 0))).toBe(1);
    expect(weekOn(new Date(2026, 11, 27, 23, 59))).toBe(1);
    expect(weekOn(new Date(2026, 11, 28, 0, 0))).toBe(2);
  });

  it('weekOn_acrossNewYear_staysTheSameWeek', () => {
    expect(weekOn(new Date(2026, 11, 31, 23, 59))).toBe(2);
    expect(weekOn(new Date(2027, 0, 1, 0, 0))).toBe(2);
    expect(weekOn(new Date(2027, 0, 4))).toBe(3);
  });

  it('weekOn_everyDayForThreeYears_changesOnlyOnMondays', () => {
    let last = weekOn(new Date(2026, 11, 21));
    for (let day = 1; day < 1100; day++) {
      const midnight = new Date(2026, 11, 21 + day);
      const week = weekOn(midnight);
      expect(week - last).toBe(midnight.getDay() === 1 ? 1 : 0);
      expect(weekOn(new Date(2026, 11, 21 + day, 23, 59))).toBe(week);
      last = week;
    }
  });

  it('weekOn_withAClockSetBeforeLaunch_givesTheFirstWeek', () => {
    expect(weekOn(new Date(2020, 0, 1))).toBe(1);
  });
});

describe('daysLeft', () => {
  it('daysLeft_throughAWeek_countsDownToOneOnSunday', () => {
    const left = Array.from({ length: 8 }, (_, day) => daysLeft(new Date(2027, 2, 22 + day, 18)));
    expect(left).toEqual([7, 6, 5, 4, 3, 2, 1, 7]);
  });
});

describe('weekDates', () => {
  it.each([
    [1, '21 to 27 December'],
    [2, '28 December to 3 January'],
    [3, '4 to 10 January'],
  ])('weekDates_ofWeek %i_reads %s', (week, dates) => {
    expect(weekDates(week)).toBe(dates);
  });
});
