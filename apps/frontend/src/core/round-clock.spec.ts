import { FULL_GAME, QUICK_GAME, type RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { roundClock } from './round-clock';

const at = (culpritMoves: number, currentTurn: RoleType, rules = FULL_GAME, finished = false) =>
  roundClock({ culpritMoves, currentTurn, finished }, rules);

describe('roundClock', () => {
  it.each([
    [0, 'culprit', 1, 'in 2 rounds'],
    [1, 'detective1', 1, 'in 2 rounds'],
    [1, 'culprit', 2, 'next round'],
    [2, 'detective5', 2, 'on the next move'],
    [2, 'culprit', 3, 'this round'],
    [7, 'detective1', 7, 'on the next move'],
    [7, 'culprit', 8, 'this round'],
    [8, 'detective1', 8, 'in 5 rounds'],
    [24, 'detective1', 24, null],
  ] as const)('roundClock_after%iMovesOn%ssTurn_isRound%i', (moves, turn, round, said) => {
    const clock = at(moves, turn);
    expect(clock.round).toBe(round);
    expect(clock.nextSighting && wording().table.briefing.wait(clock.nextSighting)).toBe(said);
  });

  it.each([FULL_GAME, QUICK_GAME])('roundClock_throughAWholeGame_showsHimOnTheListedRoundsAlone', (rules) => {
    const rounds = Array.from({ length: rules.rounds }, (_, i) => i + 1);
    for (const round of rounds) {
      expect(at(round - 1, 'culprit', rules)).toMatchObject({ round, seenNow: false });
      expect(at(round, 'detective3', rules).round).toBe(round);
    }
    expect(rounds.filter((round) => at(round, 'detective1', rules).seenNow)).toEqual(rules.reveals);
  });

  it('roundClock_whenMrXIsCorneredOnHisTurn_staysOnTheRoundHeReached', () => {
    expect(at(6, 'culprit', FULL_GAME, true).round).toBe(6);
  });
});
