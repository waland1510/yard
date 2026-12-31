import { useEffect, useRef, useState } from 'react';
import { sendInvite } from '../core/invite';
import { culpritMoveCount } from '../core/move-validator';
import { notifications } from '../core/notification-service';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { Icon } from './icons';

const t = wording().table.invite;

/** Friends join at the start. After Mr. X first shows himself, the invitation waits in the settings. */
const OPENING_MOVES = 3;
const COPIED_MS = 1800;

export const isShared = (channel: string) => channel !== '' && channel !== 'mock' && !channel.startsWith('mock-');

/** Whether to keep the invitation at hand: the game is young and somebody could still take a seat. */
export const useInviteOpen = (): boolean =>
  useGameStateStore(
    ({ channel, status, moves, players, occupiedRoles }) =>
      isShared(channel) &&
      status === 'active' &&
      occupiedRoles.size > 0 &&
      occupiedRoles.size < players.length &&
      culpritMoveCount(moves) < OPENING_MOVES
  );

export function useInvite() {
  const channel = useGameStateStore((s) => s.channel);
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);
  const invite = async () => {
    const outcome = await sendInvite(channel);
    if (outcome === 'failed') notifications.push('error', t.failed);
    if (outcome !== 'copied') return;
    setCopied(true);
    notifications.push('success', t.copied);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  };
  return { channel, copied, invite };
}

export function InviteButton() {
  const open = useInviteOpen();
  const { copied, invite } = useInvite();
  if (!open) return null;
  return (
    <button type="button" onClick={invite} title={t.hint} aria-label={t.label}>
      <Icon name={copied ? 'check' : 'link'} />
    </button>
  );
}
