import { FULL_GAME, type Move, type MoveType, type Player, QUICK_GAME, type RoleType } from '@yard/shared-utils';
import { corneredGame } from '../test/cornered-game';
import { buildChaseStory } from './chase-story';
import { getawayDemoState } from './getaway-demo';
import { MEDALS, medalsForDaily, medalsForGame } from './medals';

const { moves, players } = getawayDemoState();
const names = (role: RoleType, winner: RoleType, log: Move[] = moves, cast: Player[] = players, rules = FULL_GAME) => {
  const story = buildChaseStory(log, cast, winner, rules);
  return story ? medalsForGame(story, role).map(({ id }) => id) : [];
};
const run = (steps: readonly (readonly [RoleType, number, Partial<Move>?])[]) =>
  steps.map(([role, position, extra]) => ({ role, position, type: 'taxi' as MoveType, ...extra }));
const cast = (culprit: number, detective1: number) =>
  [
    { role: 'culprit', position: culprit },
    { role: 'detective1', position: detective1 },
  ] as Player[];

describe('medals', () => {
  it('medals_list_hasNoRepeatedIds', () => {
    expect(new Set(MEDALS.map(({ id }) => id)).size).toBe(MEDALS.length);
  });

  it('medalsForGame_whenMrXEscapesNarrowly_awardsCloseShaveNotGhost', () => {
    const won = names('culprit', 'culprit');
    expect(won).toContain('gone-by-morning');
    expect(won).toContain('close-shave');
    expect(won).not.toContain('ghost');
  });

  it('medalsForGame_whenNobodyCameNear_awardsTheGhost', () => {
    const log = run([
      ['culprit', 199],
      ['detective1', 13],
    ]);
    expect(names('culprit', 'culprit', log, cast(199, 13))).toEqual(['gone-by-morning', 'ghost']);
  });

  it('medalsForGame_whenMrXIsCaught_keepsOnlyWhatHeDidOnTheWay', () => {
    const log = run([
      ['culprit', 115, { type: 'river' }],
      ['culprit', 102, { double: true }],
      ['culprit', 103],
      ['culprit', 86, { double: true }],
      ['culprit', 69],
    ]);
    expect(names('culprit', 'detective1', log, cast(69, 53))).toEqual(['double-trouble', 'river-rat']);
  });

  it('medalsForGame_onAnArrest_tellsTheCaptorFromTheSquad', () => {
    const log = moves.slice(0, 12);
    const players = getawayDemoState().players.map((player) => ({ ...player, taxiTickets: 9 }));
    expect(names('detective2', 'detective2', log, players)).toEqual(expect.arrayContaining(['gotcha', 'quick-work']));
    expect(names('detective1', 'detective2', log, players)).toContain('team-effort');
    expect(names('detective1', 'detective2', log, players)).not.toContain('gotcha');
    expect(names('detective2', 'detective2')).toContain('eleventh-hour');
  });

  it('medalsForGame_whenHeIsCornered_sharesTheArrestAcrossTheSquad', () => {
    const { players: squad, moves: log } = corneredGame();
    for (const role of ['detective4', 'detective2', 'detective1'] as const) {
      const won = names(role, 'detective4', log, squad);
      expect(won).toEqual(expect.arrayContaining(['team-effort', 'quick-work']));
      expect(won).not.toContain('gotcha');
    }
    expect(names('culprit', 'detective4', log, squad)).toEqual([]);
  });

  it.each([
    [FULL_GAME, 'quick-work', 8, 9],
    [QUICK_GAME, 'quick-work', 6, 7],
    [FULL_GAME, 'eleventh-hour', 20, 19],
    [QUICK_GAME, 'eleventh-hour', 11, 10],
  ])('medalsForGame_forAnArrest_setsTheHourByTheLength', (rules, medal, earns, misses) => {
    const his = moves.flatMap(({ role }, i) => (role === 'culprit' ? [i] : []));
    const caughtIn = (rounds: number) =>
      names('detective1', 'detective1', moves.slice(0, his[rounds - 1] + 1), players, rules).includes(medal);
    expect(caughtIn(earns)).toBe(true);
    expect(caughtIn(misses)).toBe(false);
  });

  it('medalsForGame_inAQuickGame_asksHimToEscapeWithHisOnlyDouble', () => {
    const log = run([
      ['culprit', 102, { double: true }],
      ['culprit', 103],
    ]);
    expect(names('culprit', 'culprit', log, cast(103, 13), QUICK_GAME)).toContain('double-trouble');
    expect(names('culprit', 'detective1', log, cast(103, 13), QUICK_GAME)).not.toContain('double-trouble');
    expect(names('culprit', 'culprit', log, cast(103, 13))).not.toContain('double-trouble');
  });

  it('medalsForGame_whenMrXEscapes_givesDetectivesNoArrestMedals', () => {
    expect(names('detective1', 'culprit').filter((id) => id !== 'hot-on-the-trail')).toEqual([]);
  });

  it('medalsForDaily_fromSavedResults_awardsFirstRaidAndStreak', () => {
    expect(medalsForDaily({ bestStreak: 2, spread: [0, 4, 1] })).toEqual([]);
    expect(medalsForDaily({ bestStreak: 3, spread: [1, 0, 0] }).map(({ id }) => id)).toEqual([
      'sharp-eye',
      'on-the-case',
    ]);
  });
});
