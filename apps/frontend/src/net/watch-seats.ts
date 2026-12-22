import type { RoleType } from '@yard/shared-utils';
import { getGame, getPresence } from './rest-client';
import { pause, waitForServer } from './server-wait';

const LOOK_AGAIN_MS = 4000;

export interface Seats {
  /** Who sits where, by role. */
  people: ReadonlyMap<string, string>;
  keptByAI: ReadonlySet<RoleType>;
  theme?: string;
}

/** Reports a game's seats now and every few seconds, until the returned function is called. */
export function watchSeats(channel: string, report: (seats: Seats) => void): () => void {
  const leaving = new AbortController();
  const { signal } = leaving;
  const look = async (): Promise<void> => {
    if (!(await waitForServer(signal))) return;
    const [game, presence] = await Promise.all([getGame(channel), getPresence(channel)]);
    if (signal.aborted) return;
    if (game && presence) {
      report({
        people: new Map(presence.members.map((member) => [member.role, member.username])),
        keptByAI: new Set(game.players.flatMap(({ role, isAI }) => (isAI ? [role] : []))),
        theme: game.theme,
      });
    }
    await pause(LOOK_AGAIN_MS, signal);
    return look();
  };
  void look();
  return () => leaving.abort();
}
