import {
  type GameLength,
  type GameRules,
  type Move,
  type Player,
  type RoleType,
  RULES,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { THEME_NAMES, type ThemeName } from './theme-registry';

/** The order the starting stops travel in: in the link, and to the server. */
export const SEATS: readonly RoleType[] = [
  'culprit',
  'detective1',
  'detective2',
  'detective3',
  'detective4',
  'detective5',
];
const NAME_LENGTH = 32;

/** An escape for someone else to beat: the same start, and how long the challenger lasted. */
export interface Challenge {
  from: string;
  rounds: number;
  starts: readonly number[];
  theme: ThemeName;
  length: GameLength;
}

export type Rival = Pick<Challenge, 'from' | 'rounds'>;
export type Duel = 'won' | 'lost' | 'level';

function areStarts(stops: readonly number[]): boolean {
  return (
    stops.length === SEATS.length &&
    new Set(stops).size === SEATS.length &&
    stops.every((stop) => VALID_STARTING_NODES.includes(stop))
  );
}

/** Where everyone stands before the first move. The move log never says, so this is the only chance to note it. */
export function readStarts(players: readonly Player[], moves: readonly Move[]): number[] | null {
  if (moves.length > 0) return null;
  const stops = SEATS.map((seat) => players.find(({ role }) => role === seat)?.position ?? 0);
  return areStarts(stops) ? stops : null;
}

export function challengeUrl(origin: string, { from, rounds, starts, theme, length }: Challenge): string {
  const query = new URLSearchParams({ from, rounds: String(rounds), at: starts.join('-') });
  if (theme !== 'classic') query.set('theme', theme);
  if (length !== 'full') query.set('length', length);
  return `${origin}/challenge?${query}`;
}

export function readChallenge(query: URLSearchParams): Challenge | null {
  const from = (query.get('from') ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH);
  const rounds = Number(query.get('rounds'));
  const starts = (query.get('at') ?? '').split('-').map(Number);
  const theme = THEME_NAMES.find((name) => name === query.get('theme')) ?? 'classic';
  // Links from before quick games existed don't say, and were all for full ones.
  const length = query.get('length') === 'quick' ? 'quick' : 'full';
  if (!from || !Number.isInteger(rounds) || rounds < 1 || rounds > RULES[length].rounds || !areStarts(starts))
    return null;
  return { from, rounds, starts, theme, length };
}

/** A last-gasp arrest must not read as an escape, nor an early escape, with every detective out of tickets, as an arrest. */
export function roundsSurvived(moves: number, caught: boolean, rules: GameRules): number {
  return caught ? Math.min(moves, rules.rounds - 1) : rules.rounds;
}

export const gotAway = (rounds: number, rules: GameRules) => rounds >= rules.rounds;

export const challengeText = (rounds: number, theme: ThemeName, rules: GameRules): string =>
  wording().chase.duel.dare(rounds, theme, gotAway(rounds, rules));

export function settleDuel(rival: Rival, rounds: number): Duel {
  if (rounds === rival.rounds) return 'level';
  return rounds > rival.rounds ? 'won' : 'lost';
}

export function duelLine(rival: Rival, rounds: number, rules: GameRules): string {
  const { duel } = wording().chase;
  const gap = Math.abs(rounds - rival.rounds);
  const outcome = settleDuel(rival, rounds);
  if (outcome === 'level') return gotAway(rounds, rules) ? duel.bothFree(rival.from) : duel.level(rival.from);
  return duel[outcome](rival.from, gap);
}

/** The newspaper's version, which names both players because it gets shared. */
export const duelHeadline = (rival: Rival, name: string, rounds: number, rules: GameRules): string =>
  wording().chase.duel.headline(
    { name: rival.from, rounds: rival.rounds, free: gotAway(rival.rounds, rules) },
    { name, rounds, free: gotAway(rounds, rules) }
  );
