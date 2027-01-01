import {
  type GameLength,
  type GameState,
  getNextRole,
  type Move,
  type MoveType,
  type Player,
  RULES,
} from '@yard/shared-utils';
import { SEATS } from './challenge';

export const CASE_REVIEW_DEMO_CHANNEL = 'mock-case-review';

export interface RecordedGame {
  length: GameLength;
  /** Mr. X, then the five detectives. */
  starts: readonly number[];
  /** The detectives' names, in seat order. */
  squad?: readonly string[];
  /** Seat, transport and stop, with `*` for a secret ticket and `+` for the first half of a double move. */
  log: string;
}

const SQUAD = ['Ada', 'Bram', 'Cleo', 'Dev', 'Edie'];

/** Seed 20 of the backend's simulator: the heuristic detectives against the crafty Mr. X, who gets away. */
export const CASE_REVIEW_DEMO: RecordedGame = {
  length: 'full',
  starts: [117, 198, 34, 13, 138, 197],
  squad: SQUAD,
  log: `
0t88* 1t187 2b63 3u46 4t124 5t184
0t117 1b159 2b34 3u13 4b153 5b156
0t118 1b135 2b46 3u89 4u140 5t157
0b116* 1b118 2u13 3t105 4u159 5b142
0t127 1b116 2u89 3t118 4t143 5t129
0b133 1t127 2u159 3b135 4t160 5t142
0b140+ 0t139 1t133 2u140 3b159 4t161 5b157
0t153* 1t127 2t154 3u140 4b159 5b185
0u111* 1t133 2t139 3t154 4u140 5t184
0u163* 1b157 2t130 3t153 4u159 5t183
0t164 1t156 2t124 3b180 4t188 5t184
0t147 1t140 2t123 3t165 4t187 5b153
0t146 1t154 2t137 3t179 4b185 5u163
0t145 1b153 2t147 3t164 4b184 5b144
0t121 1u163 2t146 3t148 4b180 5b123
0t120 1b144 2t163 3t149 4t165 5t148
0t121 1b122 2b144 3t123 4t149 5t164
0t145+ 0t146 1t121 2b122 3b124 4t123 5t163
0t147 1t145 2b144 3b77 4b122 5u153
0t164 2t177 3b124 4b144 5u140
0t163 3b123 4b122 5u159
0t164 3b124 4t95 5b135`,
};

const TRANSPORT: Record<string, MoveType> = { t: 'taxi', b: 'bus', u: 'underground', r: 'river' };

export function decodeLog(log: string): Move[] {
  return log
    .trim()
    .split(/\s+/)
    .map((step) => ({
      role: SEATS[Number(step[0])],
      type: TRANSPORT[step[1]],
      position: Number.parseInt(step.slice(2), 10),
      secret: step.includes('*'),
      double: step.endsWith('+'),
    }));
}

export function finishedState({ length, starts, squad = [], log }: RecordedGame, channel: string): GameState {
  const { tickets } = RULES[length];
  const moves = decodeLog(log);
  const players: Player[] = SEATS.map((role, seat) => {
    const mine = moves.filter((move) => move.role === role);
    const dealt = tickets[role === 'culprit' ? 'culprit' : 'detective'];
    const rides = (type: MoveType) => mine.filter((move) => move.type === type && !move.secret).length;
    return {
      id: seat + 1,
      role,
      username: squad[seat - 1],
      position: mine.at(-1)?.position ?? starts[seat],
      taxiTickets: dealt.taxiTickets - rides('taxi'),
      busTickets: dealt.busTickets - rides('bus'),
      undergroundTickets: dealt.undergroundTickets - rides('underground'),
      secretTickets: (dealt.secretTickets ?? 0) - mine.filter((move) => move.secret).length,
      doubleTickets: (dealt.doubleTickets ?? 0) - mine.filter((move) => move.double).length,
    };
  });
  const last = moves.at(-1);
  return {
    channel,
    players,
    moves,
    currentTurn: last?.role ? getNextRole(last.role, !!last.double) : 'culprit',
    status: 'finished',
    isDoubleMove: false,
  };
}

export const caseReviewDemoState = (): GameState => finishedState(CASE_REVIEW_DEMO, CASE_REVIEW_DEMO_CHANNEL);
