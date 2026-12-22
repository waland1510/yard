import { ordersFor } from '../core/weekly-orders';
import { ordersCarriedOut, readDesk, sealedWeeks, useWeeklyStore, weekFile } from './weekly-store';

const KEY = 'yard-weekly-orders';
const saved = () => JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
const store = () => useWeeklyStore.getState();
const IDS = ordersFor(1).map(({ id }) => id);

describe('weeklyStore', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 23, 12), toFake: ['Date'] });
    window.localStorage.clear();
    useWeeklyStore.setState({ weeks: {}, games: [] });
  });
  afterEach(() => vi.useRealTimers());

  it('weeklyStore_openingALetter_isRemembered', () => {
    store().openLetter(1);
    expect(saved().weeks[1].opened).toBe(true);
    expect(weekFile(store(), 2).opened).toBe(false);
  });

  it('weeklyStore_whenAllThreeAreDone_sealsTheWeek', () => {
    store().carryOut(1, 'real1', IDS.slice(0, 2));
    expect(sealedWeeks(store())).toEqual([]);
    store().carryOut(1, 'real2', IDS);
    expect(sealedWeeks(store())).toEqual([1]);
    expect(weekFile(store(), 1).done).toEqual({ [IDS[0]]: 'real1', [IDS[1]]: 'real1', [IDS[2]]: 'real2' });
  });

  it('weeklyStore_forADemoGame_savesNothing', () => {
    store().noteGame('mock-getaway');
    store().carryOut(1, 'mock-getaway', IDS);
    expect(saved()).toBeNull();
    expect(ordersCarriedOut(weekFile(store(), 1), 1)).toBe(0);
  });

  it('weeklyStore_notingAGameTwice_keepsTheWeekItBeganInAndItsCards', () => {
    store().noteGame('real1');
    store().noteCardFound('real1');
    vi.setSystemTime(new Date(2026, 11, 28, 0, 5));
    store().noteGame('real1');
    expect(store().games).toEqual([{ channel: 'real1', week: 1, cardsFound: 1 }]);
  });

  it('weeklyStore_withWorkSavedByAnotherTab_keepsBoth', () => {
    store().carryOut(1, 'real1', [IDS[0]]);
    const other = saved();
    other.weeks[1].done[IDS[1]] = 'real2';
    window.localStorage.setItem(KEY, JSON.stringify(other));
    store().carryOut(1, 'real3', [IDS[2]]);
    expect(ordersCarriedOut(weekFile(store(), 1), 1)).toBe(3);
  });

  it('weeklyStore_overDamagedStorage_startsAgain', () => {
    window.localStorage.setItem(KEY, '{"weeks":');
    store().openLetter(1);
    expect(saved().weeks).toEqual({ 1: { opened: true, done: {} } });
  });

  it('weeklyStore_withoutStorage_worksUntilThePageCloses', () => {
    const blocked = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    store().carryOut(1, 'real1', [IDS[0]]);
    store().carryOut(1, 'real2', [IDS[1]]);
    expect(ordersCarriedOut(weekFile(store(), 1), 1)).toBe(2);
    blocked.mockRestore();
    full.mockRestore();
  });
});

describe('readDesk', () => {
  it.each([null, 7, 'x', [], { weeks: [], games: {} }])('readDesk_of %j_isEmpty', (junk) => {
    expect(readDesk(junk)).toEqual({ weeks: {}, games: [] });
  });

  it('readDesk_withSomeDamage_keepsWhatMakesSense', () => {
    const desk = readDesk({
      weeks: { 1: { opened: 'yes', done: { a: 'real1', b: 4 } }, 2: null, zero: { opened: true }, '-1': {} },
      games: [{ channel: 'real1', week: 1, cardsFound: 2 }, { channel: 'real2', week: 'x' }, null],
    });
    expect(desk).toEqual({
      weeks: { 1: { opened: false, done: { a: 'real1' } }, 2: { opened: false, done: {} } },
      games: [{ channel: 'real1', week: 1, cardsFound: 2 }],
    });
  });
});
