import type { RoleType } from '@yard/shared-utils';
import { openGame } from '../net/open-game';
import { makeMockChannel, recordVisit } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';

/** Opens a real game against the AI, as Quick play does, and returns its address. */
export async function startGame(role: RoleType): Promise<string> {
  const name = useRunnerStore.getState().lastUsername.trim() || 'Rookie';
  recordVisit(name);
  const created = await openGame({ theme: 'classic', withAI: true }, role);
  const seat = new URLSearchParams({ role, name, theme: 'classic' });
  return `/game/${encodeURIComponent(created?.channel ?? makeMockChannel())}?${seat}`;
}
