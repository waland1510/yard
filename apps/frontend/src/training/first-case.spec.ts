import { FULL_GAME, type RoleType } from '@yard/shared-utils';
import { isRevealRound, KINGS_CROSS, neighborsOf, PICCADILLY_CIRCUS } from '../core/map-data';
import { isCapture, validateMove } from '../core/move-validator';
import { ALL_NODE_IDS } from '../game/london-coords';
import { BRIEFING, nudgeFor, PATIENCE } from './chief-lines';
import {
  colleaguesMove,
  culpritMoves,
  type FirstCase,
  LESSONS,
  lamps,
  openCase,
  ROOKIE,
  ROUNDS,
  ride,
  roundOf,
  type Step,
  standing,
  TIPS,
  take,
  tipFits,
  waysTo,
} from './first-case';

const isLegal = (file: FirstCase, role: RoleType, { to, type, secret }: Step) =>
  validateMove({ role, targetNodeId: to, transport: type, secret }, { currentTurn: role, players: [...file.players] });

const answer = (file: FirstCase): FirstCase => {
  const verdict = ride(file, roundOf(file)?.answer.to ?? 0);
  if (!verdict.ok) throw new Error(`the answer was refused: ${verdict.because}`);
  return verdict.file;
};

/** The case as it stands at the player's turn in each round. */
const turns = ROUNDS.slice(1).reduce(
  (files) => [...files, culpritMoves(colleaguesMove(answer(files[files.length - 1])))],
  [openCase()]
);

describe('firstCase', () => {
  it('firstCase_everyScriptedMove_isLegalOnTheRealBoard', () => {
    const start = openCase();
    const beforeHisFirst: FirstCase = {
      ...start,
      moves: [],
      players: start.players.map((player) =>
        player.role === 'culprit' ? { ...player, position: 94, taxiTickets: player.taxiTickets + 1 } : player
      ),
    };
    expect(isLegal(beforeHisFirst, 'culprit', ROUNDS[0].culprit)).toEqual({ ok: true });

    turns.forEach((file, i) => {
      const { colleagues } = ROUNDS[i];
      const moved = answer(file);
      if (!colleagues) return;
      expect(isLegal(moved, 'detective2', colleagues.detective2)).toEqual({ ok: true });
      const then = take(moved, 'detective2', colleagues.detective2);
      expect(isLegal(then, 'detective3', colleagues.detective3)).toEqual({ ok: true });
      expect(isLegal(colleaguesMove(moved), 'culprit', ROUNDS[i + 1].culprit)).toEqual({ ok: true });
    });
  });

  it('firstCase_eachAnswer_canBePaidForWithEveryTicketTheScriptAllows', () => {
    turns.forEach((file, i) => {
      const { to, rides } = ROUNDS[i].answer;
      expect(waysTo(file, to)).toEqual(expect.arrayContaining([...rides]));
    });
  });

  it('firstCase_everyTurn_keepsHimUnderOneOfTheLamps', () => {
    for (const file of turns) expect(lamps(file)).toContain(standing(file, 'culprit'));
    expect(turns.slice(1).map((file) => lamps(file).size)).toEqual([6, 1, 10, 1]);
  });

  it('firstCase_afterHisUndergroundTicket_onlyThePiccadillyTipFits', () => {
    expect(turns[1].lesson).toBe('tip');
    expect(TIPS.filter((tip) => tipFits(turns[1], tip))).toEqual([PICCADILLY_CIRCUS]);
  });

  it('firstCase_onRoundThree_heSurfacesWhereTheRulesSayHeMust', () => {
    const rounds = ROUNDS.map(({ lesson }, i) => ({ lesson, shown: isRevealRound(i + 1, FULL_GAME) }));
    expect(rounds.filter(({ shown }) => shown)).toEqual([{ lesson: 'tube', shown: true }]);
    expect([...lamps(turns[2])]).toEqual([KINGS_CROSS]);
  });

  it('firstCase_onTheLastRound_theChiefIsRightAboutTheTwoStations', () => {
    const before = lamps(colleaguesMove(answer(turns[3])));
    const stations = [...before].filter((node) => neighborsOf(node, 'underground').length > 0);
    expect(stations).toHaveLength(2);
    for (const node of stations) expect(neighborsOf(node, 'underground')).toEqual([KINGS_CROSS]);
  });

  it('firstCase_beforeTheEnd_nobodyCanCatchHimEarly', () => {
    for (const file of turns.slice(0, -1)) expect(waysTo(file, standing(file, 'culprit'))).toEqual([]);
  });

  it('firstCase_followedToTheEnd_closesWithTheRookieMakingTheArrest', () => {
    const last = turns[turns.length - 1];
    const arrest = { role: ROOKIE, targetNodeId: KINGS_CROSS, transport: 'bus' as const };
    expect(isCapture(arrest, { currentTurn: ROOKIE, players: [...last.players] })).toBe(true);
    const closed = answer(last);
    expect(closed.lesson).toBe('closed');
    expect(standing(closed)).toBe(standing(closed, 'culprit'));
    expect(turns.map(({ lesson }) => lesson)).toEqual(['taxi', 'tip', 'tube', 'secret', 'arrest']);
    expect(LESSONS.filter((lesson) => lesson !== 'closed')).toEqual(Object.keys(BRIEFING));
  });

  it('firstCase_onAnyWrongStopInLondon_nudgesAndLeavesTheAnswerOpen', () => {
    turns.forEach((file, i) => {
      const { lesson, answer: right } = ROUNDS[i];
      for (const node of ALL_NODE_IDS.filter((id) => id !== right.to)) {
        const verdict = ride(file, node);
        if (verdict.ok) throw new Error(`${node} was accepted in the ${lesson} lesson`);
        expect(nudgeFor(lesson, node, verdict, 0).length).toBeGreaterThan(10);
        expect(nudgeFor(lesson, node, verdict, PATIENCE)).toContain('ring round');
      }
      expect(ride(file, right.to).ok).toBe(true);
    });
  });
});
