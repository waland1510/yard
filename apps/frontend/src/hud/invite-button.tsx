// Small "Copy invite link" button — bottom-left corner. Copies a shareable URL
// (no role/name) to the clipboard so anyone with the link can join.

import { useState } from 'react';
import { notifications } from '../core/notification-service';
import { useGameStateStore } from '../stores/game-state-store';
import { Icon } from './icons';
import { SYSTEM_BAR_WIDTH } from './system-bar';
import { COLOR, FONT, pillCompact, SCREEN_MARGIN, TAP } from './tokens';

const GAP = 8;
/** Width to leave for this button beside the system bar, gaps included. */
export const INVITE_ROOM = 156;

export function InviteButton() {
  const channel = useGameStateStore((s) => s.channel);
  const [copied, setCopied] = useState(false);

  // Skip during mock-mode games — the link wouldn't work for anyone else
  if (!channel || channel === 'mock' || channel.startsWith('mock-')) return null;

  const inviteUrl = `${window.location.origin}/game/${encodeURIComponent(channel)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      notifications.push('success', 'Invite link copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notifications.push('error', 'Could not copy link');
    }
  };

  return (
    <button
      type="button"
      style={{
        ...container,
        background: copied ? COLOR.green : COLOR.pill,
      }}
      onClick={copy}
      title="Share this link so others can join the same game"
    >
      <Icon name={copied ? 'check' : 'link'} size={15} />
      <span style={label}>{copied ? 'Copied' : 'Invite'}</span>
      <span style={chip}>{channel}</span>
    </button>
  );
}

const container: React.CSSProperties = {
  ...pillCompact,
  position: 'fixed',
  bottom: SCREEN_MARGIN,
  right: `calc(${SYSTEM_BAR_WIDTH} + ${SCREEN_MARGIN + GAP}px)`,
  height: TAP,
  zIndex: 30,
};

const label: React.CSSProperties = {};

const chip: React.CSSProperties = {
  font: `600 11px ${FONT.mono}`,
  letterSpacing: '.06em',
  color: COLOR.gold,
};
