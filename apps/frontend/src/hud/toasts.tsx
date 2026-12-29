// Renders the notification-service queue as a stack of toasts under the top HUD.
// Click a toast to dismiss it early.

import './station-sighting.css';
import { useSyncExternalStore } from 'react';
import { type NotificationKind, notifications } from '../core/notification-service';
import { wording } from '../i18n/wording';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { Icon, type IconName } from './icons';
import { COLOR, centeredX, FONT, RADIUS, SHADOW } from './tokens';
import { useNarrowViewport } from './use-viewport';

const t = wording().table.toasts;

const ACCENT: Record<NotificationKind, string> = {
  info: COLOR.blueTint,
  success: '#6fcf8e',
  warning: COLOR.gold,
  error: COLOR.red,
  capture: COLOR.redTint,
  reveal: COLOR.redTint,
  'station-sighting': COLOR.gold,
  pin: COLOR.blueTint,
};

const ICON: Record<NotificationKind, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  error: 'close',
  capture: 'handcuffs',
  reveal: 'eye',
  'station-sighting': 'eye',
  pin: 'pin',
};

export function Toasts() {
  const queue = useSyncExternalStore(notifications.subscribe, notifications.list);
  const narrow = useNarrowViewport();
  const onPhone = useRunnerStore((s) => s.deviceType === 'phone') || narrow;
  const onStreet = useRunnerStore(selectActiveSurface) === 'fpv';
  const pinning = useSquadPinStore((s) => s.placing);
  if (queue.length === 0) return null;
  return (
    <div style={narrow ? stackNarrow : onStreet && !onPhone ? stackOnStreet : stack} role="status" aria-live="polite">
      {queue.slice(-4).map((n) => (
        <button
          key={n.id}
          className={n.kind === 'station-sighting' ? 'station-sighting' : undefined}
          type="button"
          style={{
            ...toast,
            borderLeft: `3px solid ${ACCENT[n.kind]}`,
            pointerEvents: pinning || onPhone ? 'none' : 'auto',
            opacity: pinning ? 0.35 : 1,
          }}
          onClick={() => notifications.dismiss(n.id)}
          title={t.dismiss}
        >
          <span style={{ color: ACCENT[n.kind] }}>
            <Icon name={ICON[n.kind]} />
          </span>
          <span>
            {n.kind === 'station-sighting' && <strong>{t.confirmed}</strong>}
            {n.message}
          </span>
        </button>
      ))}
    </div>
  );
}

// Phone: the turn banner drops below the map's button column, so toasts follow it down.
const STACK_TOP_NARROW = 250;

const stack: React.CSSProperties = {
  position: 'fixed',
  // Below the turn banner (top 152, ~46px tall) so a toast never hides under it.
  top: 210,
  ...centeredX(),
  zIndex: 45,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  pointerEvents: 'none',
  width: 'max-content',
  maxWidth: 'calc(100vw - 32px - 2 * var(--hud-shift, 0px))',
};

/** The signs above the vehicles need the middle. */
const stackOnStreet: React.CSSProperties = {
  ...stack,
  top: 16,
  right: 16,
  left: 'auto',
  transform: 'none',
  alignItems: 'flex-end',
  maxWidth: 'min(340px, calc(50vw - 240px))',
};

/** Clear of the folded squad panel only: open, it leaves a phone no room beside it. */
const SHIFT_NARROW = 'min(var(--hud-shift, 0px), 40px)';

const stackNarrow: React.CSSProperties = {
  ...stack,
  top: STACK_TOP_NARROW,
  left: `calc(50% + ${SHIFT_NARROW})`,
  maxWidth: `calc(100vw - 32px - 2 * ${SHIFT_NARROW})`,
};

const toast: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  maxWidth: 420,
  padding: '9px 14px',
  background: COLOR.panel,
  color: COLOR.fg,
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.card,
  boxShadow: SHADOW.pillDark,
  font: `500 13px ${FONT.ui}`,
  textAlign: 'left',
  overflowWrap: 'anywhere',
  cursor: 'pointer',
  animation: 'sy-toast-in .22s ease-out',
};
