import './chase-frame.css';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { type Deadline, SIGNALS, type Trail } from '../core/chase-pressure';
import { playSignal } from '../core/chase-signal';
import type { ThemeName } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { selectEffectsLevel, useRunnerStore } from '../stores/runner-store';

interface FrameProps {
  theme: ThemeName;
  clock: Deadline | null;
  trail: Trail | null;
  quiet: boolean;
}

/** Enter a cue only once. Finishing a ride, unmuting or closing CCTV mustn't replay the radio. */
export function ChaseFrame({ theme, clock, trail, quiet }: FrameProps) {
  const radio = useRunnerStore((s) => s.radioOn);
  const audible = useRunnerStore((s) => s.pairingRole !== 'controller' && selectEffectsLevel(s) > 0);
  const cue = trail ?? clock;
  const previous = useRef(cue);
  const silent = quiet || !audible || (!!trail && !radio);
  useEffect(() => {
    const changed = cue !== previous.current;
    previous.current = cue;
    if (!changed || !cue || silent || document.hidden) return;
    return playSignal(theme, cue);
  }, [cue, theme, silent]);

  if (quiet || !cue) return null;
  const { beam, flare } = SIGNALS[theme];
  return (
    <div
      key={cue}
      className="chase-frame"
      aria-hidden="true"
      data-cue={cue}
      data-clock={clock}
      style={{ '--beam': beam, '--flare': flare } as CSSProperties}
    />
  );
}

/** Share the countdown's row so the dispatch never covers the map controls on a phone. */
export function ChaseNotice({
  trail,
  theme,
  children,
}: {
  trail: Trail | null;
  theme: ThemeName;
  children: ReactNode;
}) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!trail) return;
    const timer = window.setTimeout(() => setExpired(true), 4000);
    return () => window.clearTimeout(timer);
  }, [trail]);
  if (!trail || expired) return children;
  return (
    <span className="chase-dispatch" aria-live="polite" style={{ borderBottom: `2px solid ${SIGNALS[theme].beam}` }}>
      {wording().table.map.dispatch[trail]}
    </span>
  );
}
