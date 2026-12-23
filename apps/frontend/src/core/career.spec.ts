import { FULL_GAME, QUICK_GAME, type RoleType } from '@yard/shared-utils';
import {
  appraise,
  type CareerSide,
  type CaseRecord,
  careerStats,
  closeCase,
  countsTowardsCareer,
  pointsOn,
  RANK_POINTS,
  standingFor,
} from './career';
import { formatReward, rankFor, rewardFor } from './career-ranks';
import { buildChaseStory, type ChaseStory } from './chase-story';
import { getawayDemoState } from './getaway-demo';
import { THEME_NAMES } from './theme-registry';

const { moves, players } = getawayDemoState();
const full = buildChaseStory(moves, players, 'culprit', FULL_GAME) as ChaseStory;
const story = (rounds: number, captor: RoleType | null): ChaseStory => ({
  ...full,
  legs: full.legs.slice(0, rounds),
  captor,
});
const pay = (role: RoleType, rounds: number, captor: RoleType | null) =>
  closeCase('game', story(rounds, captor), role).points;
const inAQuickGame = (rounds: number, captor: RoleType | null) => ({ ...story(rounds, captor), rules: QUICK_GAME });
const game = (channel: string, extra: Partial<CaseRecord> = {}): CaseRecord => ({
  channel,
  side: 'detective',
  won: false,
  rounds: 10,
  points: 20,
  ...extra,
});

describe('closeCase', () => {
  it.each([
    ['culprit', null, 'fugitive', true],
    ['culprit', 'detective2', 'fugitive', false],
    ['detective1', null, 'detective', false],
    ['detective1', 'detective2', 'detective', true],
  ] as const)('closeCase_as%s_withCaptor%s_filesTheRightSideAndResult', (role, captor, side, won) => {
    expect(closeCase('game', story(24, captor), role)).toMatchObject({ channel: 'game', side, won, rounds: 24 });
  });

  it('closeCase_onAnyResult_paysWinnersMoreAndLosersALittle', () => {
    expect(pay('detective1', 24, null)).toBeGreaterThan(0);
    expect(pay('detective1', 24, 'detective1')).toBeGreaterThan(pay('detective1', 24, null));
    expect(pay('culprit', 24, null)).toBeGreaterThan(pay('culprit', 24, 'detective1'));
  });

  it('closeCase_forDetectives_paysMoreForAQuickCapture', () => {
    expect(pay('detective2', 5, 'detective1')).toBeGreaterThan(pay('detective2', 15, 'detective1'));
  });

  it('closeCase_forTheFugitive_paysMoreForALongRun', () => {
    expect(pay('culprit', 15, 'detective1')).toBeGreaterThan(pay('culprit', 5, 'detective1'));
  });

  it('closeCase_makingTheArrestYourself_isWorthItsMedal', () => {
    const withoutMedals = closeCase('game', story(12, null), 'detective1');
    const withArrest = closeCase('game', story(12, 'detective1'), 'detective1');
    expect(withArrest.points - withoutMedals.points).toBeGreaterThan(60 - 20);
  });
});

describe('closeCase in a quick game', () => {
  const plain = (role: RoleType, chase: ChaseStory) =>
    closeCase('quick-1', { ...chase, legs: chase.legs.map((leg) => ({ ...leg, to: 1, gap: 2 })) }, role).points;

  it('closeCase_forHalfTheRounds_paysHalfAsMuch', () => {
    const medals = 10;
    expect(plain('culprit', inAQuickGame(12, null)) * 2).toBe(plain('culprit', story(24, null)));
    expect(plain('detective1', inAQuickGame(12, null)) * 2).toBe(plain('detective1', story(24, null)));
    const [quick, full] = [inAQuickGame(8, 'detective1'), story(16, 'detective1')];
    expect(Math.abs(plain('detective2', quick) * 2 - plain('detective2', full))).toBeLessThanOrEqual(medals);
  });

  it('closeCase_forTheBestQuickGame_isWorthLessThanAFullOne', () => {
    expect(closeCase('quick-1', inAQuickGame(12, null), 'culprit').points).toBeLessThan(pay('culprit', 24, null));
    expect(closeCase('quick-1', inAQuickGame(6, 'detective1'), 'detective1').points).toBeLessThan(
      pay('detective1', 6, 'detective1')
    );
  });
});

describe('standingFor', () => {
  it('standingFor_atEveryThreshold_reachesExactlyThatRank', () => {
    RANK_POINTS.forEach((needed, rank) => {
      expect(standingFor(needed).rank).toBe(rank);
      if (rank > 0) expect(standingFor(needed - 1).rank).toBe(rank - 1);
    });
  });

  it('standingFor_betweenRanks_measuresTheWayUp', () => {
    expect(standingFor(95)).toEqual({ points: 95, rank: 1, progress: 0.5, toNext: 55 });
  });

  it('standingFor_beyondTheTop_staysThere', () => {
    expect(standingFor(99_999)).toMatchObject({ rank: RANK_POINTS.length - 1, progress: 1, toNext: null });
  });

  it('standingFor_afterTwoOfTheWorstGames_isAlreadyPromoted', () => {
    expect(standingFor(2 * pay('detective1', 24, null)).rank).toBeGreaterThanOrEqual(1);
    expect(standingFor(2 * pay('culprit', 1, 'detective1')).rank).toBeGreaterThanOrEqual(1);
  });

  it('standingFor_theTop_takesDozensOfGoodWins', () => {
    const top = RANK_POINTS[RANK_POINTS.length - 1];
    expect(top / pay('detective1', 10, 'detective1')).toBeGreaterThan(24);
    expect(top / pay('culprit', 24, null)).toBeGreaterThan(24);
  });
});

describe('appraise', () => {
  it('appraise_whenAGameCrossesAThreshold_promotes', () => {
    const outcome = appraise([game('a', { points: 30 })], game('b', { points: 20 }));
    expect(outcome).toMatchObject({ promoted: true, before: { rank: 0 }, after: { rank: 1, points: 50 } });
  });

  it('appraise_countsOnlyTheSideYouPlayed', () => {
    const outcome = appraise([game('a', { side: 'fugitive', points: 500 })], game('b'));
    expect(outcome).toMatchObject({ promoted: false, before: { points: 0 }, after: { points: 20 } });
  });

  it('appraise_whenTheGameIsAlreadyOnFile_repeatsItsResultWithoutPayingAgain', () => {
    const history = [game('a', { points: 30 }), game('b', { points: 20 }), game('c', { points: 90 })];
    expect(appraise(history, game('b', { points: 75 }))).toEqual(
      appraise([game('a', { points: 30 })], game('b', { points: 20 }))
    );
  });

  it('appraise_whenTheGameIsOnFileForTheOtherSide_saysNothing', () => {
    expect(appraise([game('a', { side: 'fugitive' })], game('a'))).toBeNull();
  });
});

describe('careerStats', () => {
  it('careerStats_withNoGames_isBlank', () => {
    expect(careerStats([])).toEqual({
      games: 0,
      captures: 0,
      escapes: 0,
      longestRun: null,
      quickestCapture: null,
      bestStreak: 0,
    });
  });

  it('careerStats_overMixedGames_countsBothSides', () => {
    const history = [
      game('a', { won: true, rounds: 12 }),
      game('b', { won: true, rounds: 7 }),
      game('c', { side: 'fugitive', won: true, rounds: 24 }),
      game('d', { side: 'fugitive', rounds: 9 }),
      game('e', { won: true, rounds: 20 }),
    ];
    expect(careerStats(history)).toEqual({
      games: 5,
      captures: 3,
      escapes: 1,
      longestRun: 24,
      quickestCapture: 7,
      bestStreak: 3,
    });
    expect(pointsOn('fugitive', history)).toBe(40);
  });
});

describe('career ranks', () => {
  it.each(THEME_NAMES)('careerRanks_in%s_nameEveryRankOnce', (theme) => {
    for (const side of ['detective', 'fugitive'] satisfies CareerSide[]) {
      const titles = RANK_POINTS.map((_, rank) => rankFor(side, rank, theme).title);
      expect(titles.every(Boolean)).toBe(true);
      expect(new Set(titles).size).toBe(RANK_POINTS.length);
    }
  });

  it('careerRanks_inAnotherWorld_keepTheYardTitleBeside', () => {
    const { title, remark } = rankFor('detective', 1, 'barbie');
    expect(title).toBe('Junior Sleuth');
    expect(remark).toContain('Detective Constable');
  });

  it('careerRanks_reward_risesWithEveryRank', () => {
    const rewards = RANK_POINTS.map((_, rank) => rewardFor(rank));
    expect(rewards).toEqual([...new Set(rewards)].sort((a, b) => a - b));
    expect(formatReward(1000)).toBe('£1,000');
    expect(formatReward(1000, 'harry-potter')).toBe('1,000 Galleons');
  });
});

describe('countsTowardsCareer', () => {
  it('countsTowardsCareer_forDemosAndUnknownGames_isFalse', () => {
    expect(['mock', 'mock-getaway', 'mock-x1y2z3', ''].some(countsTowardsCareer)).toBe(false);
    expect(countsTowardsCareer('y6o8gi')).toBe(true);
  });
});
