import { readAlmanac, sealedRuns, seasonsWon, useSeasonStore } from './season-store';

const KEY = 'yard-seasons';
const saved = () => JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
const store = () => useSeasonStore.getState();

describe('seasonStore', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2027, 0, 31, 23, 50), toFake: ['Date'] });
    window.localStorage.clear();
    useSeasonStore.setState({ runs: {}, games: [] });
  });
  afterEach(() => vi.useRealTimers());

  it('seasonStore_withBothWorldsDone_earnsTheSeasonsSeal', () => {
    store().carryOut('winter-2026', 'classic', 'real1');
    expect(sealedRuns(store())).toEqual([]);
    store().carryOut('winter-2026', 'toronto', 'real2');
    expect(sealedRuns(store())).toEqual(['winter-2026']);
    expect(saved().runs).toEqual({ 'winter-2026': { classic: 'real1', toronto: 'real2' } });
  });

  it('seasonStore_doneAgain_keepsTheFirstGame', () => {
    store().carryOut('winter-2026', 'classic', 'real1');
    store().carryOut('winter-2026', 'classic', 'real2');
    expect(store().runs['winter-2026']).toEqual({ classic: 'real1' });
  });

  it('seasonsWon_inAnyYear_openTheirDisguiseForGood', () => {
    store().carryOut('winter-2026', 'classic', 'real1');
    store().carryOut('autumn-2027', 'toronto', 'real2');
    expect([...seasonsWon(store())].sort()).toEqual(['autumn-toronto', 'winter-classic']);
  });

  it('sealedRuns_overTheYears_areInOrder', () => {
    for (const run of ['winter-2027', 'spring-2027', 'winter-2026'])
      for (const world of ['classic', 'toronto'] as const) store().carryOut(run, world, 'real1');
    expect(sealedRuns(store())).toEqual(['winter-2026', 'spring-2027', 'winter-2027']);
  });

  it('noteGame_onTheLastEvening_keepsTheSeasonItBeganIn', () => {
    store().noteGame('real1');
    vi.setSystemTime(new Date(2027, 1, 1, 0, 10));
    store().noteGame('real1');
    store().noteGame('real2');
    expect(store().games).toEqual([{ channel: 'real1', run: 'winter-2026' }]);
  });

  it('seasonStore_forADemoGame_savesNothing', () => {
    store().noteGame('mock-getaway');
    store().carryOut('winter-2026', 'classic', 'mock-getaway');
    expect(saved()).toBeNull();
  });

  it('seasonStore_withWorkSavedByAnotherTab_keepsBoth', () => {
    store().carryOut('winter-2026', 'classic', 'real1');
    const other = saved();
    other.runs['winter-2026'].toronto = 'real2';
    window.localStorage.setItem(KEY, JSON.stringify(other));
    store().noteGame('real3');
    expect(sealedRuns(store())).toEqual(['winter-2026']);
  });

  it.each([null, 7, [], { runs: 3, games: {} }, { runs: { 'monsoon-1': { classic: 'a' } }, games: [{ run: 'x' }] }])(
    'readAlmanac_ofDamagedData_%j_startsAgain',
    (damaged) => expect(readAlmanac(damaged)).toEqual({ runs: {}, games: [] })
  );

  it('readAlmanac_partlyDamaged_keepsWhatMakesSense', () => {
    const runs = { 'spring-2027': { classic: 'real1', barbie: 'real1', toronto: 4 } };
    expect(readAlmanac({ runs }).runs).toEqual({ 'spring-2027': { classic: 'real1' } });
  });
});
