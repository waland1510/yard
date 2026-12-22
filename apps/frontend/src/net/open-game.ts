import type { RoleType } from '@yard/shared-utils';
import { type CreateGameRequest, type CreateGameResponse, createGame, updatePlayer } from './rest-client';

/** Creates a game and, when asked, hands every seat but the player's own to the AI. */
export async function openGame(request: CreateGameRequest, role: RoleType): Promise<CreateGameResponse | null> {
  const created = await createGame(request);
  if (request.withAI && created?.players) {
    await Promise.all(
      created.players
        .filter((p) => p.role !== role)
        .map((p) => updatePlayer(p.id, { isAI: true, username: `AI_${p.role}` }))
    );
  }
  return created;
}
