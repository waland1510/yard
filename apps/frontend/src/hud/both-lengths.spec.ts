import {
  channelFor,
  FULL_GAME,
  GAME_GRAPH,
  type GameRules,
  type Move,
  nextStep,
  type Player,
  QUICK_GAME,
  type RoleType,
} from '@yard/shared-utils';
import { buildChaseStory } from '../core/chase-story';
import { escapeRoutes, lastSeen } from '../core/last-seen';
import { movesUntilReveal, nodeDisplayName } from '../core/map-data';
import { describeMove } from '../core/move-feed';
import { culpritMoveCount } from '../core/move-validator';
import { watchNet } from '../core/net-closing';
import { remarkAfter } from '../core/radio-banter';
import { freshSighting, writeRevealReport } from '../core/reveal-report';
import { sightings } from '../core/sightings';
import { getTheme } from '../core/theme-registry';
import { whereabouts } from '../core/whereabouts';
import { visiblePlayers } from './visible-players';

const theme = getTheme('classic');
const STARTS: readonly (readonly [RoleType, number])[] = [
  ['culprit', 13],
  ['detective1', 197],
  ['detective2', 198],
];

function wander(rules: GameRules): { moves: Move[]; players: Player[] } {
  const at = new Map(STARTS);
  const moves: Move[] = [];
  for (let i = 0; i < rules.rounds * STARTS.length; i++) {
    const [role] = STARTS[i % STARTS.length];
    const exits = GAME_GRAPH.get(at.get(role) ?? 0)?.taxi?.filter((stop) => ![...at.values()].includes(stop)) ?? [];
    const position = exits[(i * 7) % exits.length];
    at.set(role, position);
    moves.push({ role, type: 'taxi', position });
  }
  return { moves, players: STARTS.map(([role]) => ({ role, position: at.get(role) }) as Player) };
}

describe.each([FULL_GAME, QUICK_GAME])('what the detectives learn in a $length game', (rules) => {
  const { moves, players } = wander(rules);
  const wiped = (log: readonly Move[]) => {
    let round = 0;
    return log.map((move) =>
      move.role === 'culprit' && !rules.reveals.includes(++round) ? { ...move, position: 77 } : move
    );
  };
  const roundsWhere = (seen: (log: Move[], round: number) => boolean) =>
    moves.flatMap(({ role }, i) => {
      const log = moves.slice(0, i + 1);
      const round = culpritMoveCount(log);
      return role === 'culprit' && seen(log, round) ? [round] : [];
    });

  it('mrX_onEveryRound_isShownOnSightingRoundsAlone', () => {
    expect(rules.reveals.length).toBeGreaterThan(3);
    const drawn = roundsWhere((log) =>
      visiblePlayers(players, 'detective1', log, rules).some(({ role }) => role === 'culprit')
    );
    expect(drawn).toEqual(rules.reveals);
    expect(roundsWhere((log) => lastSeen(log, rules)?.roundsAgo === 0)).toEqual(rules.reveals);
    expect(roundsWhere((log) => freshSighting(log.slice(0, -1), log, rules) !== null)).toEqual(rules.reveals);
    expect(roundsWhere((log, round) => sightings(log, round, rules).at(-1)?.round === round)).toEqual(rules.reveals);
    expect(roundsWhere((_, round) => movesUntilReveal(round - 1, rules) === 1)).toEqual(rules.reveals);
    const story = buildChaseStory(moves, players, 'culprit', rules);
    expect(story?.legs.filter(({ revealed }) => revealed).map(({ round }) => round)).toEqual(rules.reveals);
  });

  it('messageFeed_onEveryRound_namesHisStopOnSightingRoundsAlone', () => {
    const named = roundsWhere((log) => {
      const move = { ...log[log.length - 1], role: 'culprit' as const };
      const { kind, message } = describeMove(move, log, players, theme, rules);
      return kind !== 'info' || message.includes(nodeDisplayName(move.position, 'classic'));
    });
    expect(named).toEqual(rules.reveals);
  });

  it('search_onEveryMove_findsHimButNeverReadsHisHiddenStop', () => {
    const channel = {
      name: channelFor('abc12', rules),
      theme,
      players,
      automated: new Set<RoleType>(['detective1', 'culprit']),
    };
    moves.forEach((move, i) => {
      const log = moves.slice(0, i + 1);
      const lit = whereabouts(log, [], rules);
      const his = log.filter(({ role }) => role === 'culprit').at(-1)?.position ?? 0;
      expect(lit.has(his)).toBe(true);
      expect(whereabouts(wiped(log), [], rules)).toEqual(lit);
      expect(escapeRoutes(wiped(log), [], rules)).toEqual(escapeRoutes(log, [], rules));
      expect(remarkAfter(wiped(log), channel)).toEqual(remarkAfter(log, channel));
      if (move.role === 'culprit' && rules.reveals.includes(culpritMoveCount(log))) expect(lit.size).toBe(1);
    });
  });

  it('netClosing_whenHeSurfaces_leavesTheSceneToTheSighting', () => {
    const [many, one] = [new Set([1, 2, 3]), new Set([4])];
    const closed = roundsWhere(
      (log) => watchNet({ lit: many, moves: log.slice(0, -1), closing: null }, one, log, rules).closing === null
    );
    expect(closed).toEqual(rules.reveals);
  });

  it('lastRound_isASightingThatTheDetectivesAnswerBeforeHeHasEscaped', () => {
    const seated = players.map((player) => ({ ...player, ...rules.tickets.detective }));
    const endings = moves.map((_, i) => nextStep({ players: seated, moves: moves.slice(0, i + 1) }, rules).ending);
    const answers = STARTS.length - 1;
    expect(endings.slice(0, -1).every((ending) => ending === undefined)).toBe(true);
    expect(endings.slice(-answers - 1, -1)).toHaveLength(answers);
    expect(nextStep({ players: seated, moves }, rules, 'detective5')).toEqual({ ending: 'escaped', winner: 'culprit' });
    expect(writeRevealReport(moves, players, theme, rules)?.nextIn).toBeNull();
  });
});
