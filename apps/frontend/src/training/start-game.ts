import type { RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { openGame } from '../net/open-game';
import { recordVisit } from '../net/rest-client';
import { useRunnerStore } from '../stores/runner-store';

/** Opens a real game against the AI, as Quick play does, and returns its address. Null if it couldn't. */
export async function startGame(role: RoleType, signal?: AbortSignal, tips = true): Promise<string | null> {
  const { lastUsername, squadNames } = useRunnerStore.getState();
  const name = lastUsername || wording().setup.newPlayer;
  const request = {
    theme: 'classic',
    withAI: true,
    length: 'quick',
    ...(role === 'detective1' && { rookie: true }),
  } as const;
  const created = await openGame(request, role, signal, squadNames.classic);
  if (!created) return null;
  recordVisit(name);
  const seat = new URLSearchParams({ role, name, theme: 'classic' });
  if (tips && role === 'detective1') seat.set('guide', '1');
  return `/game/${encodeURIComponent(created.channel)}?${seat}`;
}
