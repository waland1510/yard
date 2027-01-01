import { GAME_GRAPH } from './deduction-engine';
import type { GameRules } from './game-rules';
import { getNextRole, type Move, type MoveType, type Player, type RoleType } from './shared-utils';

const GROUND = ['taxi', 'bus', 'underground'] as const satisfies readonly MoveType[];

export type Ending = 'caught' | 'cornered' | 'escaped' | 'stranded';

export type NextStep =
  { turn: RoleType; ending?: undefined; winner?: undefined } | { turn?: undefined; ending: Ending; winner: RoleType };

/** Every stop a player holds a ticket to, whether or not somebody stands there. */
function reachOf(player: Player): Set<number> {
  const stop = GAME_GRAPH.get(player.position);
  const tickets = {
    taxi: player.taxiTickets,
    bus: player.busTickets,
    underground: player.undergroundTickets,
  };
  const reach = new Set(GROUND.flatMap((type) => (tickets[type] > 0 ? (stop?.[type] ?? []) : [])));
  if (player.role === 'culprit' && (player.secretTickets ?? 0) > 0) {
    for (const type of [...GROUND, 'river'] as const) for (const exit of stop?.[type] ?? []) reach.add(exit);
  }
  return reach;
}

/** Nobody may stop where a detective stands. */
export function canMove(player: Player, players: readonly Player[]): boolean {
  const taken = new Set(
    players.filter(({ role }) => role !== 'culprit' && role !== player.role).map(({ position }) => position)
  );
  return [...reachOf(player)].some((stop) => !taken.has(stop));
}

/** The detectives who leave Mr. X no move, the last to arrive first. Empty while he has one. */
export function corneredBy(players: readonly Player[], moves: readonly Move[]): RoleType[] {
  const culprit = players.find(({ role }) => role === 'culprit');
  if (!culprit || canMove(culprit, players)) return [];
  const exits = reachOf(culprit);
  const squad = players.filter(({ role }) => role !== 'culprit');
  const guards = squad.filter(({ position }) => exits.has(position));
  const movers = moves.map(({ role }) => role);
  // Out of tickets with nobody near, he is still caught, by the squad as a whole.
  return (guards.length > 0 ? guards : squad)
    .map(({ role }) => role)
    .sort((a, b) => movers.lastIndexOf(b) - movers.lastIndexOf(a));
}

/**
 * Who plays next, or how the game has ended. The server, the pages and the demos all ask here.
 * `passed` is a player whose turn is over without a move.
 */
export function nextStep(
  { players, moves }: { players: readonly Player[]; moves: readonly Move[] },
  { rounds }: GameRules,
  passed?: RoleType
): NextStep {
  const culprit = players.find(({ role }) => role === 'culprit');
  const detectives = players.filter(({ role }) => role !== 'culprit');
  const captor = detectives.find(({ position }) => position === culprit?.position);
  if (captor) return { ending: 'caught', winner: captor.role };

  const last = moves.at(-1);
  const lastRound = moves.filter(({ role }) => role === 'culprit').length >= rounds;
  const stranded = new Set(detectives.filter((player) => !canMove(player, players)).map(({ role }) => role));
  let turn = passed
    ? getNextRole(passed, false)
    : last?.role
      ? getNextRole(last.role, !!last.double && !lastRound)
      : 'culprit';
  while (turn !== 'culprit' && stranded.has(turn)) turn = getNextRole(turn, false);

  if (lastRound && turn === 'culprit') return { ending: 'escaped', winner: 'culprit' };
  const [closer] = turn === 'culprit' ? corneredBy(players, moves) : [];
  if (closer) return { ending: 'cornered', winner: closer };
  if (detectives.length > 0 && stranded.size === detectives.length) return { ending: 'stranded', winner: 'culprit' };
  return { turn };
}
