import type { Player } from './shared-utils';

type Tickets = Pick<Player, 'taxiTickets' | 'busTickets' | 'undergroundTickets' | 'secretTickets' | 'doubleTickets'>;

export type GameLength = 'full' | 'quick';

export interface GameRules {
  length: GameLength;
  /** Mr. X escapes once he has made this many moves. */
  rounds: number;
  /** The moves after which everybody sees Mr. X, counted from 1. */
  reveals: readonly number[];
  tickets: { detective: Tickets; culprit: Tickets };
}

export const FULL_GAME: GameRules = {
  length: 'full',
  rounds: 24,
  reveals: [3, 8, 13, 18, 24],
  tickets: {
    detective: { taxiTickets: 10, busTickets: 8, undergroundTickets: 4 },
    culprit: { taxiTickets: 24, busTickets: 24, undergroundTickets: 24, secretTickets: 5, doubleTickets: 2 },
  },
};

export const QUICK_GAME: GameRules = {
  length: 'quick',
  rounds: 12,
  reveals: [2, 4, 7, 10, 12],
  tickets: {
    detective: { taxiTickets: 8, busTickets: 5, undergroundTickets: 3 },
    culprit: { taxiTickets: 12, busTickets: 4, undergroundTickets: 2, secretTickets: 2, doubleTickets: 1 },
  },
};

// Every other code is made of digits and lower-case letters alone, so none can hold the hyphen.
const QUICK_MARK = 'quick-';

export const RULES: Record<GameLength, GameRules> = { full: FULL_GAME, quick: QUICK_GAME };

/** The code is the only thing that says how long a game is. */
export function rulesFor(channel: string): GameRules {
  return channel.startsWith(QUICK_MARK) ? QUICK_GAME : FULL_GAME;
}

/** A page opened before quick games existed would show Mr. X on the wrong rounds, so it stays out. */
export function knowsTheRules(channel: string, rounds: number | undefined): boolean {
  const rules = rulesFor(channel);
  return rules.length === 'full' || rounds === rules.rounds;
}

export function channelFor(code: string, { length }: GameRules): string {
  return length === 'quick' ? `${QUICK_MARK}${code}` : code;
}
