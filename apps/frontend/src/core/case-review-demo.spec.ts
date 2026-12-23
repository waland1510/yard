import { type Ending, FULL_GAME, nextStep, type Player, type RoleType, RULES, rulesFor } from '@yard/shared-utils';
import { decodeGame, PLAYED_GAMES } from '../test/played-games';
import { FULL_ARREST, FULL_STRANDED, QUICK_ARREST, QUICK_CORNERED, QUICK_ESCAPE } from '../test/recorded-games';
import { countsTowardsCareer } from './career';
import {
  CASE_REVIEW_DEMO,
  CASE_REVIEW_DEMO_CHANNEL,
  caseReviewDemoState,
  decodeLog,
  finishedState,
  type RecordedGame,
} from './case-review-demo';
import { readStarts, SEATS } from './challenge';
import { buildChaseStory } from './chase-story';
import { deriveWinner, spendsSecretTicket, validateMove } from './move-validator';
import { whereabouts } from './whereabouts';

const GAMES: readonly (readonly [string, RecordedGame, Ending, RoleType, number])[] = [
  ['theDemo', CASE_REVIEW_DEMO, 'escaped', 'culprit', 24],
  ['aQuickArrest', QUICK_ARREST, 'caught', 'detective3', 9],
  ['aQuickEscape', QUICK_ESCAPE, 'escaped', 'culprit', 12],
  ['aQuickCorner', QUICK_CORNERED, 'cornered', 'detective5', 9],
  ['aStrandedSquad', FULL_STRANDED, 'stranded', 'culprit', 23],
  ['aLateArrest', FULL_ARREST, 'caught', 'detective5', 22],
];

const holdings = ({
  role,
  position,
  taxiTickets,
  busTickets,
  undergroundTickets,
  secretTickets,
  doubleTickets,
}: Player) => ({
  role,
  position,
  taxiTickets,
  busTickets,
  undergroundTickets,
  secretTickets: secretTickets ?? 0,
  doubleTickets: doubleTickets ?? 0,
});

describe('decodeLog', () => {
  it.each([
    ['aTaxiOfMrX', '0t88', { role: 'culprit', type: 'taxi', position: 88, secret: false, double: false }],
    ['aBusOfTheFirstDetective', '1b7', { role: 'detective1', type: 'bus', position: 7, secret: false, double: false }],
    [
      'anUndergroundOfTheLastDetective',
      '5u163',
      { role: 'detective5', type: 'underground', position: 163, secret: false, double: false },
    ],
    ['aSecretBoat', '0r157*', { role: 'culprit', type: 'river', position: 157, secret: true, double: false }],
    [
      'theFirstHalfOfADoubleMove',
      '0b140+',
      { role: 'culprit', type: 'bus', position: 140, secret: false, double: true },
    ],
    [
      'aSecretFirstHalfOfADoubleMove',
      '0t40*+',
      { role: 'culprit', type: 'taxi', position: 40, secret: true, double: true },
    ],
  ] as const)('decodeLog_%s_readsSeatTransportStopAndMarks', (_name, step, move) => {
    expect(decodeLog(step)).toEqual([move]);
  });

  it('decodeLog_ofSeveralRounds_keepsTheOrderOfPlayAndMarksOnlyTheMarkedRide', () => {
    const moves = decodeLog('\n0t145+ 0t146* 1t121\n0t147 2b144\n');
    expect(moves.map(({ role, position }) => [role, position])).toEqual([
      ['culprit', 145],
      ['culprit', 146],
      ['detective1', 121],
      ['culprit', 147],
      ['detective2', 144],
    ]);
    expect(moves.map(({ double }) => double)).toEqual([true, false, false, false, false]);
    expect(moves.map(({ secret }) => secret)).toEqual([false, true, false, false, false]);
  });

  it('decodeGame_ofAPlayedGame_givesTheMovesDecodeLogReads', () => {
    const [game] = PLAYED_GAMES;
    const { moves, ...rest } = decodeGame(game);
    expect(moves).toEqual(decodeLog(game.log));
    expect(moves).toHaveLength(game.log.trim().split(/\s+/).length);
    expect(moves[0]).toEqual({ role: 'culprit', type: 'taxi', position: 156, secret: false, double: false });
    expect(moves.at(-1)).toEqual({ role: 'culprit', type: 'bus', position: 46, secret: false, double: false });
    const { log: _log, ...kept } = game;
    expect(rest).toEqual(kept);
  });
});

describe('finishedState', () => {
  it.each(GAMES)('finishedState_%s_replaysFromItsStartsWithoutBreakingARule', (_name, game) => {
    const { tickets } = RULES[game.length];
    const players: Player[] = SEATS.map((role, seat) => ({
      id: seat + 1,
      role,
      position: game.starts[seat],
      ...tickets[role === 'culprit' ? 'culprit' : 'detective'],
    }));
    expect(readStarts(players, [])).toEqual(game.starts);

    const finished = finishedState(game, 'any');
    for (const { role = 'culprit', type, position, secret, double } of finished.moves) {
      const verdict = validateMove(
        { role, transport: type, targetNodeId: position, secret, double },
        { currentTurn: role, players }
      );
      expect(verdict).toEqual({ ok: true });
      const mover = players[SEATS.indexOf(role)];
      mover.position = position;
      if (spendsSecretTicket(type, secret)) mover.secretTickets = (mover.secretTickets ?? 0) - 1;
      else if (type === 'taxi') mover.taxiTickets -= 1;
      else if (type === 'bus') mover.busTickets -= 1;
      else mover.undergroundTickets -= 1;
      if (double) mover.doubleTickets = (mover.doubleTickets ?? 0) - 1;
    }
    expect(finished.players.map(holdings)).toEqual(players.map(holdings));
  });

  it.each(GAMES)('finishedState_%s_endsTheWayItWasPlayed', (_name, game, ending, winner, rounds) => {
    const rules = RULES[game.length];
    const { players, moves, status } = finishedState(game, 'any');
    expect(status).toBe('finished');
    expect(nextStep({ players, moves }, rules)).toEqual({ ending, winner });
    expect(deriveWinner(undefined, players, moves, rules)).toBe(winner);

    const story = buildChaseStory(moves, players, winner, rules);
    expect(story?.legs).toHaveLength(rounds);
    expect(story?.legs.filter((leg) => leg.revealed).map((leg) => leg.round)).toEqual(
      rules.reveals.filter((round) => round <= rounds)
    );
  });
});

describe('caseReviewDemoState', () => {
  it('caseReviewDemoState_onItsChannel_isAFinishedFullGameThatCountsForNothing', () => {
    const { channel, status, players } = caseReviewDemoState();
    expect(channel).toBe(CASE_REVIEW_DEMO_CHANNEL);
    expect(status).toBe('finished');
    expect(rulesFor(channel)).toBe(FULL_GAME);
    expect(countsTowardsCareer(channel)).toBe(false);
    expect(players.map(({ username }) => username)).toEqual([undefined, 'Ada', 'Bram', 'Cleo', 'Dev', 'Edie']);
  });

  it('caseReviewDemoState_itsChase_holdsTheMomentsTheReviewPointsAt', () => {
    const { players, moves } = caseReviewDemoState();
    const story = buildChaseStory(moves, players, 'culprit', FULL_GAME);
    const rounds = (pick: (leg: NonNullable<typeof story>['legs'][number]) => boolean) =>
      story?.legs.filter(pick).map((leg) => leg.round);

    expect(rounds((leg) => leg.secret)).toEqual([1, 4, 9, 10, 11]);
    expect(rounds((leg) => leg.double)).toEqual([7, 19]);
    expect(rounds((leg) => leg.gap === 1)).toEqual([3, 4, 5, 6, 7, 8, 9, 11, 14, 15, 17, 18, 19, 20, 23]);
    expect(story?.closeCall).toBe(19);
    expect(whereabouts(moves, players, FULL_GAME)).toEqual(new Set([164]));
  });
});
