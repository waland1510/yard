import { nicknameOf, type RoleType } from '@yard/shared-utils';
import { getGame, getPresence } from './rest-client';
import { pause, waitForServer } from './server-wait';

const LOOK_AGAIN_MS = 4000;

export interface Seats {
  /** Who sits where, by role. */
  people: ReadonlyMap<string, string>;
  nicknames: Partial<Record<RoleType, string>>;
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
      const people = new Map<string, string>();
      // A paired phone shares its player's seat and has no name of its own.
      for (const { role, username } of presence.members) people.set(role, username || (people.get(role) ?? ''));
      report({
        people,
        nicknames: Object.fromEntries(
          game.players.map(({ role, username }) => [role, nicknameOf(role, username) ?? undefined])
        ),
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
