import './street-wait.css';
import { useEffect, useState } from 'react';
import { wording } from '../i18n/wording';

const t = wording().table.street;

const NOTICED_MS = 500;
const LONG_MS = 4000;

export function StreetWait({ ready }: { ready: boolean }) {
  const [stage, setStage] = useState<'unnoticed' | 'noticed' | 'long'>('unnoticed');
  const [gone, setGone] = useState(ready);
  useEffect(() => {
    if (ready) return;
    const timers = [
      window.setTimeout(() => setStage('noticed'), NOTICED_MS),
      window.setTimeout(() => setStage('long'), LONG_MS),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [ready]);
  if (gone) return null;
  return (
    <div className="street-wait" data-lifted={ready} onTransitionEnd={() => setGone(true)}>
      <p role="status">
        {!ready && stage !== 'unnoticed' && (
          <>
            <strong>{t.preparing}</strong>
            {stage === 'long' && <span>{t.preparingLong}</span>}
          </>
        )}
      </p>
    </div>
  );
}
