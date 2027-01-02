import type { RoleType } from '@yard/shared-utils';
import { type Chapter, isMission, MIDNIGHT } from '../core/midnight';
import type { ThemeName } from '../core/theme-registry';

// The briefing belongs to the device that launched the case, never to an invite or spectator URL.
// One entry per chapter bounds storage. Completed chapters live in the career ledger.
const key = (chapter: Chapter) => `yard-midnight-${chapter.number}`;
const session = new Map<number, string>();

export function rememberAttempt(chapter: Chapter, channel: string) {
  if (!isMission(chapter, channel, chapter.role, 'classic')) return;
  try {
    window.localStorage.setItem(key(chapter), channel);
    session.delete(chapter.number);
  } catch {
    session.set(chapter.number, channel);
  }
}

export function currentChapter(channel: string, role: RoleType | null, theme: ThemeName): Chapter | undefined {
  return MIDNIGHT.find((chapter) => {
    if (!isMission(chapter, channel, role, theme)) return false;
    try {
      return (session.get(chapter.number) ?? window.localStorage.getItem(key(chapter))) === channel;
    } catch {
      return session.get(chapter.number) === channel;
    }
  });
}
