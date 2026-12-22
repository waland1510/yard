import './server-wait.css';
import { useEffect, useState } from 'react';

const SLOW_MS = 2500;
const VERY_SLOW_MS = 60_000;

/** Says why nothing is happening yet, once the wait is long enough to wonder. */
export function ServerWait({ onCancel, floating = false }: { onCancel?: () => void; floating?: boolean }) {
  const [stage, setStage] = useState<'quick' | 'slow' | 'very-slow'>('quick');
  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStage('slow'), SLOW_MS),
      window.setTimeout(() => setStage('very-slow'), VERY_SLOW_MS),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, []);
  return (
    <div className="server-wait" data-floating={floating} data-shown={stage !== 'quick'} role="status">
      {stage !== 'quick' && (
        <>
          <strong>Waking up Scotland Yard…</strong>
          <span>
            {stage === 'slow'
              ? 'The night desk nods off when it’s quiet. This can take up to a minute.'
              : 'This is taking longer than usual. Your game will start as soon as the server answers.'}
          </span>
          {onCancel && (
            <button type="button" onClick={onCancel}>
              Back to the menu
            </button>
          )}
        </>
      )}
    </div>
  );
}
