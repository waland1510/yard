import './manhunt.css';
import { useEffect, useRef } from 'react';
import { createManhuntScore, type ManhuntScore } from '../core/manhunt-score';
import { compassFromDelta, getNode } from '../core/map-data';
import { selectCallJoined, useCallStore } from '../stores/call-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';

const BEAT_MS: Record<number, number> = { 1: 540, 2: 800 };
const STRENGTH: Record<number, number> = { 1: 1, 2: 0.5 };
/** The heart races on arrival, then settles so nobody has to think over a drum. */
const RACING_MS = 11_000;
const SETTLED = 0.4;
const CALL_MS = 3400;
const SIREN_REST_MS = 25_000;

/** What being hunted feels like. Shown to Mr. X alone. */
export function Manhunt() {
  const dreadRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<ManhuntScore | null>(null);
  const sirenAt = useRef(Number.NEGATIVE_INFINITY);
  const danger = useManhuntStore((s) => s.danger);
  const alarms = useManhuntStore((s) => s.alarms);
  const closeCall = useManhuntStore((s) => s.closeCall);
  const revealing = useRunnerStore((s) => s.revealing);
  const onMap = useRunnerStore(selectActiveSurface) === 'map';
  const classic = useGameStateStore((s) => s.theme === 'classic');
  const home = useGameStateStore((s) => s.players.find((p) => p.role === 'culprit')?.position ?? null);
  const hunted = useRunnerStore((s) => s.myRole === 'culprit');
  // On a call the detectives could hear these through his microphone. A paired phone lies beside
  // the desktop, which already makes the noise.
  const onCall = useCallStore(selectCallJoined);
  const audible = useRunnerStore((s) => s.pairingRole !== 'controller') && !onCall && !revealing;

  useEffect(() => useManhuntStore.getState().follow(), []);

  useEffect(() => {
    if (!hunted || !audible) return;
    const score = createManhuntScore();
    scoreRef.current = score;
    return () => {
      score?.stop();
      scoreRef.current = null;
    };
  }, [hunted, audible]);

  const stops = danger?.stops ?? null;
  useEffect(() => {
    const dread = dreadRef.current;
    if (stops === null || revealing || !dread) return;
    const strength = STRENGTH[stops] ?? 1;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) dread.style.opacity = String(strength * 0.6);
    const start = performance.now();
    const beat = () => {
      if (document.hidden || useManhuntStore.getState().closeCall) return;
      const force = strength * (performance.now() - start < RACING_MS ? 1 : SETTLED);
      scoreRef.current?.heartbeat(force);
      if (dread.style.opacity) return;
      dread.animate(
        [
          { opacity: force * 0.45 },
          { opacity: force, offset: 0.12 },
          { opacity: force * 0.6, offset: 0.3 },
          { opacity: force * 0.85, offset: 0.4 },
          { opacity: force * 0.45 },
        ],
        { duration: BEAT_MS[stops] ?? 540, easing: 'ease-out' }
      );
    };
    beat();
    const timer = window.setInterval(beat, BEAT_MS[stops] ?? 540);
    return () => {
      window.clearInterval(timer);
      dread.style.opacity = '';
    };
  }, [stops, alarms, revealing]);

  useEffect(() => {
    const now = performance.now();
    if (alarms === 0 || !classic || document.hidden || now - sirenAt.current < SIREN_REST_MS) return;
    if (!scoreRef.current) return;
    sirenAt.current = now;
    scoreRef.current.siren();
  }, [alarms, classic]);

  useEffect(() => {
    if (!closeCall) return;
    scoreRef.current?.closeCall();
    const timer = window.setTimeout(() => useManhuntStore.getState().settle(), CALL_MS);
    return () => window.clearTimeout(timer);
  }, [closeCall]);

  if (!hunted || revealing) return null;
  const here = home === null ? undefined : getNode(home);
  const there = danger ? getNode(danger.node) : undefined;
  return (
    <>
      <div className="manhunt" aria-hidden="true">
        <div ref={dreadRef} className="manhunt-dread" />
        {onMap && here && there && (
          <div
            key={alarms}
            className="manhunt-beacon"
            data-from={compassFromDelta(there.x - here.x, there.y - here.y)}
          />
        )}
      </div>
      {closeCall && (
        <div key={closeCall.round} className="manhunt-call" role="status">
          <p className="manhunt-kicker">{closeCall.kicker}</p>
          <h2>{closeCall.headline}</h2>
          <p>{closeCall.line}</p>
        </div>
      )}
    </>
  );
}
