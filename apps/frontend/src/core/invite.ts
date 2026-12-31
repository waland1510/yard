import { wording } from '../i18n/wording';

export type InviteOutcome = 'shared' | 'copied' | 'failed';

export const inviteUrl = (channel: string) => `${window.location.origin}/game/${encodeURIComponent(channel)}`;

/** Opens the share menu on a phone, and copies the link anywhere else. */
export async function sendInvite(channel: string): Promise<InviteOutcome> {
  return sendLink(inviteUrl(channel), wording().table.invite.message);
}

export async function sendLink(url: string, text: string): Promise<InviteOutcome> {
  if (window.matchMedia('(pointer: coarse)').matches && navigator.share) {
    try {
      await navigator.share({ text, url });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
