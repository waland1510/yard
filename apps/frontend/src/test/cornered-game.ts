import { initialPlayers, type Move, type Player, type RoleType } from '@yard/shared-utils';

const CROWDED_OUT = 56;
const step = (role: RoleType, position: number): Move => ({ role, type: 'taxi', position });

/** Mr. X walks into stop 56, whose two ways out are 42 and 91, and two detectives shut them behind him. */
export function corneredGame(names: Partial<Record<RoleType, string>> = {}): { moves: Move[]; players: Player[] } {
  const moves = [
    step('culprit', 91),
    step('detective1', 1),
    step('detective2', 30),
    step('detective3', 5),
    step('detective4', 105),
    step('detective5', 7),
    step('culprit', CROWDED_OUT),
    step('detective1', 8),
    step('detective2', 42),
    step('detective3', 15),
    step('detective4', 91),
    step('detective5', 17),
  ];
  const players = initialPlayers.map((player) => ({
    ...player,
    username: names[player.role],
    position: moves.filter(({ role }) => role === player.role).at(-1)?.position ?? player.position,
  }));
  return { moves, players };
}
