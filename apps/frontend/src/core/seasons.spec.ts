import { readSeasonLook, readSeasonRun, SEASONS, seasonOn, setSeasonLook, timeOfYear } from './seasons';
import { THEME_NAMES } from './theme-registry';

const on = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour);

describe('seasonOn', () => {
  it.each([
    ['winter', on(2026, 12, 15), 'winter-2026', 48],
    ['winter over New Year', on(2027, 1, 1), 'winter-2026', 31],
    ['the last day of winter', on(2027, 1, 31, 23), 'winter-2026', 1],
    ['spring', on(2027, 3, 20, 0), 'spring-2027', 28],
    ['summer', on(2027, 7, 18), 'summer-2027', 1],
    ['autumn', on(2027, 10, 31), 'autumn-2027', 7],
  ])('seasonOn_in %s_namesItsRunAndCountsItsDays', (_, date, id, days) => {
    expect(seasonOn(date)).toMatchObject({ id, days });
  });

  it.each([on(2026, 12, 14), on(2027, 2, 1), on(2027, 5, 1), on(2027, 9, 1), on(2027, 11, 7)])(
    'seasonOn_betweenSeasons_%s_isNull',
    (date) => expect(seasonOn(date)).toBeNull()
  );

  it('seasonOn_overAWholeYear_visitsEachSeasonOnceForWeeksAtATime', () => {
    const found = Array.from({ length: 365 }, (_, i) => seasonOn(on(2027, 1, 1 + i))?.id ?? '-');
    const runs = found.filter((id, i) => id !== '-' && id !== found[i - 1]);
    expect(runs).toEqual(['winter-2026', 'spring-2027', 'summer-2027', 'autumn-2027', 'winter-2027']);
    for (const id of runs.slice(1, 4)) expect(found.filter((each) => each === id)).toHaveLength(28);
  });

  it('seasonOn_everyRun_readsBackFromItsName', () => {
    expect(readSeasonRun('winter-2026')).toEqual({ season: 'winter', year: 2026 });
    for (const broken of ['', 'winter', 'monsoon-2026', 'spring-27', 'spring-20270']) {
      expect(readSeasonRun(broken)).toBeNull();
    }
  });
});

describe('timeOfYear', () => {
  it('timeOfYear_inWinter_changesOnlyLondonAndToronto', () => {
    const seasonal = THEME_NAMES.filter((theme) => timeOfYear(theme, on(2026, 12, 25), 'auto'));
    expect(seasonal).toEqual(['classic', 'toronto']);
    expect(timeOfYear('toronto', on(2026, 12, 25), 'auto')).toEqual({ season: 'winter', world: 'toronto' });
    expect(timeOfYear('classic', on(2027, 5, 1), 'auto')).toBeNull();
  });

  it('timeOfYear_askedForInTheAddress_ignoresTheDate', () => {
    for (const season of SEASONS)
      expect(timeOfYear('classic', on(2027, 5, 1), season)).toEqual({ season, world: 'classic' });
    expect(timeOfYear('classic', on(2026, 12, 25), 'none')).toBeNull();
    expect(timeOfYear('barbie', on(2026, 12, 25), 'winter')).toBeNull();
  });

  it('timeOfYear_afterTheirChoice_followsItUntilTheCalendarIsBack', () => {
    setSeasonLook('autumn');
    expect(timeOfYear('toronto', on(2026, 12, 25))).toEqual({ season: 'autumn', world: 'toronto' });
    setSeasonLook('none');
    expect(timeOfYear('toronto', on(2026, 12, 25))).toBeNull();
    setSeasonLook('auto');
    expect(timeOfYear('toronto', on(2026, 12, 25))).toEqual({ season: 'winter', world: 'toronto' });
  });

  it('readSeasonLook_withAnythingUnknown_findsNothing', () => {
    expect(readSeasonLook('spring')).toBe('spring');
    for (const saved of ['monsoon', '', null, undefined, 3]) expect(readSeasonLook(saved)).toBeNull();
  });
});
