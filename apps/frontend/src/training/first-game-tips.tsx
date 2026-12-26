import { useEffect, useRef } from 'react';
import { notifications } from '../core/notification-service';
import { wording } from '../i18n/wording';

export function FirstGameTips({ ready, turn }: { ready: boolean; turn: number }) {
  const shown = useRef(-1);
  const tip = wording().training.tips[turn];
  useEffect(() => {
    if (!ready || !tip || shown.current === turn) return;
    let id: number | undefined;
    const timer = window.setTimeout(() => {
      shown.current = turn;
      id = notifications.push('info', tip, 6000);
    }, 1650);
    return () => {
      window.clearTimeout(timer);
      if (id !== undefined) notifications.dismiss(id);
    };
  }, [ready, turn, tip]);
  return null;
}
