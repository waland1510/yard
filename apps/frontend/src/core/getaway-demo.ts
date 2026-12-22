import type { GameState, Move, MoveType, Player, RoleType } from '@yard/shared-utils';

export const GETAWAY_DEMO_CHANNEL = 'mock-getaway';
/** Mr. X, then the five detectives. */
export const GETAWAY_DEMO_STARTS: readonly number[] = [34, 103, 26, 53, 174, 50];

// A full 24-round game, one round per line: Mr. X, then the five detectives.
// t/b/u is the transport, `*` a secret ticket and `-` a detective with no move left.
const CHASE = `
b46 t88 b41 t54 t161 t37
u79 t89 b52 t41 b159 t24
u111 u13 b67 b15 u89 t38
u153 b52 u111 b41 u13 t51
u185* b67 u163 t54 b52 t38
b199 b82 u153 t70 b67 t51
b159 b140 u185 t71 u89 t67
t143 u159 b199 t70 u140 u89
t129 t143 t200 t87 b156 u159
t128 t129 t199 b41 b140 b142
t116* t128 b187 b52 b156 t129
b127 t116 b185 t69 t140 t135
t115 b118 b157 t52 t126 t143
t127 b116 b142 b86 t115 t129
b133 b127 t159 b102 t114 -
b140 b133 t142 b127 t132 -
u89* t140 t158 t133 t114 -
u67 u89 t142 t127 t101 -
t68 u67 t159 b102 t82 -
t69 t68 t142 - b65 -
t52 t69 t159 - t66 -
b13 t68 t160 - t67 -
t4 t51 t143 - b52 -
t3 - - - - -`;

const TRANSPORT: Record<string, MoveType> = { t: 'taxi', b: 'bus', u: 'underground' };
const ROLES: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

export function getawayDemoState(): GameState {
  const moves: Move[] = CHASE.trim()
    .split('\n')
    .flatMap((round) =>
      round.split(' ').flatMap((step, i) =>
        step === '-'
          ? []
          : [
              {
                role: ROLES[i],
                type: TRANSPORT[step[0]],
                position: Number.parseInt(step.slice(1), 10),
                secret: step.endsWith('*'),
              },
            ]
      )
    );
  const players: Player[] = ROLES.map((role, i) => ({
    id: i + 1,
    role,
    position: moves.filter((m) => m.role === role).at(-1)?.position ?? 1,
    taxiTickets: 0,
    busTickets: 0,
    undergroundTickets: 0,
  }));
  return {
    channel: GETAWAY_DEMO_CHANNEL,
    players,
    moves,
    currentTurn: 'detective1',
    status: 'finished',
    isDoubleMove: false,
  };
}
