export type InviteOutcome = 'shared' | 'copied' | 'failed';

export const inviteUrl = (channel: string) => `${window.location.origin}/game/${encodeURIComponent(channel)}`;

/** Opens the share menu on a phone, and copies the link anywhere else. */
export async function sendInvite(channel: string): Promise<InviteOutcome> {
  const url = inviteUrl(channel);
  if (window.matchMedia('(pointer: coarse)').matches && navigator.share) {
    try {
      await navigator.share({ text: 'Help me catch Mr. X. Your seat is waiting:', url });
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
