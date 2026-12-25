import { aiUsername, type RoleType } from '@yard/shared-utils';
import type { Nicknames } from '../core/squad-names';
import {
  type CreateGameRequest,
  type CreateGameResponse,
  createGame,
  isServerAwake,
  makeMockChannel,
  updatePlayer,
} from './rest-client';
import { pause, waitForServer } from './server-wait';

const ATTEMPTS = 3;
const RETRY_MS = 1500;

async function persist<T>(attempt: () => Promise<T | null | false>, signal?: AbortSignal): Promise<T | null> {
  for (let i = 0; i < ATTEMPTS && !signal?.aborted; i++) {
    if (i > 0) await pause(RETRY_MS, signal);
    const result = await attempt();
    if (result) return result;
  }
  return null;
}

/**
 * Creates a game and, when asked, hands every seat but the player's own to the AI. The nicknames
 * stay on their seats until a friend sits down. Waits for a sleeping server for as long as it takes.
 * Null when aborted, or when a server that is awake keeps refusing.
 */
export async function openGame(
  request: CreateGameRequest,
  role: RoleType,
  signal?: AbortSignal,
  nicknames: Nicknames = {}
): Promise<CreateGameResponse | null> {
  // Only a developer's machine may go without a server. A player must never land in a demo.
  if (import.meta.env.DEV && !(await isServerAwake(signal))) return { channel: makeMockChannel() };

  const created = await persist(async () => ((await waitForServer(signal)) ? createGame(request) : null), signal);
  if (!created || signal?.aborted) return null;
  const { withAI } = request;
  const others = created.players?.filter((player) => player.role !== role) ?? [];
  const settled = await Promise.all(
    others.map(({ id, role: seat }) => {
      if (!withAI && !nicknames[seat]) return true;
      const username = aiUsername(seat, nicknames[seat]);
      return persist(() => updatePlayer(id, withAI ? { isAI: true, username } : { username }), signal);
    })
  );
  if (signal?.aborted) return null;
  // A seat nobody plays would stop the game on its first turn. A missing nickname wouldn't.
  return !withAI || settled.every(Boolean) ? created : null;
}
