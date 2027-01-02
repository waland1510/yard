import type { CaseRecord } from '../core/career';
import { loadCareer, loadPin, useCareerStore } from './career-store';

const KEY = 'yard-career';
const game = (channel: string, points = 20): CaseRecord => ({
  channel,
  side: 'detective',
  won: true,
  rounds: 8,
  points,
});
const saved = () => JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
const { file } = useCareerStore.getState();

describe('careerStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useCareerStore.setState({ games: [], pin: null, pending: [] });
  });
  afterEach(() => vi.restoreAllMocks());

  it('careerStore_wear_remembersOnlyUnlockedPinsAndAllowsRemoval', () => {
    const { wear } = useCareerStore.getState();
    file({ ...game('a'), theme: 'toronto' });
    wear('toronto');
    wear('all');
    expect(loadPin(loadCareer())).toBe('toronto');
    expect(loadPin([])).toBeNull();
    expect(useCareerStore.getState().pin).toBe('toronto');
    wear(null);
    expect(loadPin(loadCareer())).toBeNull();
  });

  it('loadCareer_withInvalidWorld_keepsThePointsAndDropsDemoCases', () => {
    window.localStorage.setItem(KEY, JSON.stringify([{ ...game('a'), theme: 'unknown' }, game('mock-tour')]));
    expect(loadCareer()).toEqual([game('a')]);
  });

  it('careerStore_file_countsEachGameOnce', () => {
    file(game('a'));
    file(game('a', 999));
    file(game('b'));
    expect(useCareerStore.getState().games).toEqual([game('a'), game('b')]);
    expect(saved()).toEqual([game('a'), game('b')]);
  });

  it('careerStore_file_ignoresDemoGames', () => {
    file(game('mock-getaway'));
    file(game('mock'));
    expect(useCareerStore.getState().games).toEqual([]);
    expect(saved()).toBeNull();
  });

  it('careerStore_file_keepsGamesFinishedInAnotherTab', () => {
    window.localStorage.setItem(KEY, JSON.stringify([game('other')]));
    file(game('a'));
    expect(saved()).toEqual([game('other'), game('a')]);
  });

  it('careerStore_file_whenAnotherTabFiledTheSameGame_countsItOnce', () => {
    window.localStorage.setItem(KEY, JSON.stringify([game('a', 70)]));
    file(game('a'));
    expect(useCareerStore.getState().games).toEqual([game('a', 70)]);
  });

  it('careerStore_file_whenStorageIsFull_stillShowsTheGame', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    file(game('a'));
    file(game('b'));
    file(game('a'));
    expect(useCareerStore.getState().games).toEqual([game('a'), game('b')]);
    vi.restoreAllMocks();
    file(game('c'));
    expect(saved()).toEqual([game('a'), game('b'), game('c')]);
  });

  it.each(['{', 'null', '7', '"text"', '{"games":[]}'])('loadCareer_fromDamagedData_startsAfresh (%s)', (text) => {
    window.localStorage.setItem(KEY, text);
    expect(loadCareer()).toEqual([]);
  });

  it('loadCareer_withSomeDamagedEntries_keepsTheGoodOnes', () => {
    const damaged = [
      null,
      3,
      {},
      { ...game('x'), side: 'daily' },
      { ...game('y'), points: '20' },
      { ...game('z'), rounds: -1 },
    ];
    window.localStorage.setItem(KEY, JSON.stringify([...damaged, game('a'), game('a', 50)]));
    expect(loadCareer()).toEqual([game('a')]);
  });
});
