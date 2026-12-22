import type { CaseRecord } from '../core/career';
import { loadCareer, useCareerStore } from './career-store';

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
    useCareerStore.setState({ games: [] });
  });
  afterEach(() => vi.restoreAllMocks());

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
    expect(useCareerStore.getState().games).toEqual([game('a')]);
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
