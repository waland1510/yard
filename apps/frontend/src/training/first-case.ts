import { FULL_GAME, initialPlayers, type Move, type MoveType, type Player, type RoleType } from '@yard/shared-utils';
import {
  BAKER_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  KINGS_CROSS,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
} from '../core/map-data';
import { moveTicketKind, validateMove } from '../core/move-validator';
import { whereabouts } from '../core/whereabouts';

export type RideLesson = 'taxi' | 'bus' | 'tube' | 'secret' | 'arrest';
export type Lesson = RideLesson | 'tip' | 'closed';
export type Ride = Exclude<MoveType, 'river'>;
type Colleague = 'detective2' | 'detective3';

export const LESSONS: readonly Lesson[] = ['taxi', 'tip', 'bus', 'tube', 'secret', 'arrest', 'closed'];
export const ROOKIE: RoleType = 'detective1';

export interface Step {
  to: number;
  type: MoveType;
  secret?: boolean;
}

export interface Round {
  lesson: RideLesson;
  culprit: Step;
  /** The one stop that carries the story on, and the tickets that may pay for it. */
  answer: { to: number; rides: readonly Ride[] };
  colleagues: Record<Colleague, Step> | null;
}

export interface FirstCase {
  players: readonly Player[];
  moves: readonly Move[];
  lesson: Lesson;
}

const STARTS: Partial<Record<RoleType, number>> = {
  detective1: BAKER_STREET,
  detective2: 112,
  detective3: 26,
  culprit: 94,
};

export const ROUNDS: readonly Round[] = [
  {
    lesson: 'taxi',
    culprit: { to: 93, type: 'taxi' },
    answer: { to: 23, rides: ['taxi'] },
    colleagues: { detective2: { to: 100, type: 'taxi' }, detective3: { to: 39, type: 'taxi' } },
  },
  {
    lesson: 'bus',
    culprit: { to: PICCADILLY_CIRCUS, type: 'underground' },
    answer: { to: OXFORD_CIRCUS, rides: ['bus'] },
    colleagues: { detective2: { to: 80, type: 'taxi' }, detective3: { to: 51, type: 'taxi' } },
  },
  {
    lesson: 'tube',
    culprit: { to: KINGS_CROSS, type: 'underground' },
    answer: { to: PICCADILLY_CIRCUS, rides: ['underground'] },
    colleagues: { detective2: { to: 63, type: 'taxi' }, detective3: { to: 52, type: 'taxi' } },
  },
  {
    lesson: 'secret',
    culprit: { to: REGENTS_PARK, type: 'underground', secret: true },
    answer: { to: 78, rides: ['taxi', 'bus'] },
    colleagues: { detective2: { to: PICCADILLY_CIRCUS, type: 'bus' }, detective3: { to: BAKER_STREET, type: 'bus' } },
  },
  {
    lesson: 'arrest',
    culprit: { to: KINGS_CROSS, type: 'underground' },
    answer: { to: KINGS_CROSS, rides: ['bus'] },
    colleagues: null,
  },
];

/** Where the three tip-offs place him after a taxi and an Underground ticket. */
export const TIPS = [CAMDEN_MARKET, PICCADILLY_CIRCUS, BUCKINGHAM_PALACE] as const;
export type Tip = (typeof TIPS)[number];

const SPENT = {
  taxi: 'taxiTickets',
  bus: 'busTickets',
  underground: 'undergroundTickets',
  secret: 'secretTickets',
} as const;
const RIDES: readonly Ride[] = ['taxi', 'bus', 'underground'];

export function take(file: FirstCase, role: RoleType, { to, type, secret }: Step): FirstCase {
  const purse = SPENT[moveTicketKind(type, secret)];
  return {
    ...file,
    players: file.players.map((player) =>
      player.role === role ? { ...player, position: to, [purse]: (player[purse] ?? 0) - 1 } : player
    ),
    moves: [...file.moves, { role, type, position: to, ...(secret && { secret }) }],
  };
}

export const roundOf = (file: FirstCase): Round | undefined =>
  ROUNDS[file.moves.filter(({ role }) => role === 'culprit').length - 1];

export const standing = (file: FirstCase, role: RoleType = ROOKIE): number =>
  file.players.find((player) => player.role === role)?.position ?? 0;

export function openCase(): FirstCase {
  const players = initialPlayers.flatMap((player) => {
    const position = STARTS[player.role];
    return position === undefined ? [] : [{ ...player, position }];
  });
  return take({ players, moves: [], lesson: 'taxi' }, 'culprit', ROUNDS[0].culprit);
}

/** The tickets that would take the player there now, cheapest first. */
export function waysTo(file: FirstCase, targetNodeId: number): Ride[] {
  const board = { currentTurn: ROOKIE, players: [...file.players] };
  return RIDES.filter((transport) => validateMove({ role: ROOKIE, targetNodeId, transport }, board).ok);
}

export type Verdict =
  | { ok: true; file: FirstCase }
  | { ok: false; because: 'here' | 'taken' | 'too-far' | 'wrong-stop' }
  | { ok: false; because: 'wrong-ride'; ride: Ride };

export function ride(file: FirstCase, node: number): Verdict {
  const round = roundOf(file);
  if (!round || node === standing(file)) return { ok: false, because: 'here' };
  if (file.players.some(({ role, position }) => role !== 'culprit' && position === node)) {
    return { ok: false, because: 'taken' };
  }
  const ways = waysTo(file, node);
  if (ways.length === 0) return { ok: false, because: 'too-far' };
  const { to, rides } = round.answer;
  const way = ways.find((kind) => rides.includes(kind));
  if (!way) return { ok: false, because: 'wrong-ride', ride: ways[0] };
  if (node !== to) return { ok: false, because: 'wrong-stop' };
  const moved = take(file, ROOKIE, { to, type: way });
  return { ok: true, file: round.lesson === 'arrest' ? { ...moved, lesson: 'closed' } : moved };
}

export function colleaguesMove(file: FirstCase): FirstCase {
  const colleagues = roundOf(file)?.colleagues;
  if (!colleagues) return file;
  return take(take(file, 'detective2', colleagues.detective2), 'detective3', colleagues.detective3);
}

/** His next move, and the lesson it brings with it. */
export function culpritMoves(file: FirstCase): FirstCase {
  const next = ROUNDS[file.moves.filter(({ role }) => role === 'culprit').length];
  if (!next) return file;
  return { ...take(file, 'culprit', next.culprit), lesson: next.lesson === 'bus' ? 'tip' : next.lesson };
}

export const tipFits = (file: FirstCase, tip: Tip): boolean => lamps(file).has(tip);

export const lamps = (file: FirstCase): Set<number> => whereabouts(file.moves, file.players, FULL_GAME);
