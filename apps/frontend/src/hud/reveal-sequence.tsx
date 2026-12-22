import './reveal-sequence.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { landmarkScene } from '../core/map-data';
import { speakOnRadio, warmUpRadioVoice } from '../core/radio-voice';
import { freshSighting, type RevealReport, writeRevealReport } from '../core/reveal-report';
import { createRevealScore } from '../core/reveal-score';
import { getTheme, type Theme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { createCctv } from '../three/cctv';
import { PLAYER_COLOR } from './tokens';
import { runTrackingMap } from './tracking-map';

type Phase = 'dark' | 'searching' | 'live' | 'frozen' | 'lost';

const DARK_MS = 650;
const LINE_MS = 1050;
const MIN_SEARCH_MS = 1500;
const MAX_SEARCH_MS = 4500;
const LIVE_MS = 2300;
const HOLD_MS = 3700;
const SKIP_KEYS = new Set(['Enter', ' ', 'Escape']);

/** Cuts in whenever Mr. X surfaces: silence, the radio, then a camera finding him. */
export function RevealSequence() {
  const [report, setReport] = useState<{ sighting: RevealReport; theme: Theme } | null>(null);
  const active = useGameStateStore((s) => s.status === 'active');

  useEffect(() => {
    warmUpRadioVoice();
    return useGameStateStore.subscribe((state, previous) => {
      if (state.moves === previous.moves || state.channel !== previous.channel) return;
      if (freshSighting(previous.moves, state.moves) === null) return;
      const theme = getTheme(state.theme);
      const sighting = writeRevealReport(state.moves, state.players, theme);
      if (sighting) setReport({ sighting, theme });
    });
  }, []);
  const close = useCallback(() => setReport(null), []);

  if (!report || !active) return null;
  return <Sighting key={report.sighting.round} report={report.sighting} theme={report.theme} onDone={close} />;
}

interface SightingProps {
  report: RevealReport;
  theme: Theme;
  onDone: () => void;
}

function Sighting({ report, theme, onDone }: SightingProps) {
  const screenRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const bracketRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>('dark');
  const hunted = useRunnerStore((s) => s.myRole === 'culprit');

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const steady = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { setRevealing, pairingRole } = useRunnerStore.getState();
    // A paired phone sits beside the desktop, so only one of them should make the noise.
    const score = pairingRole === 'controller' ? null : createRevealScore();
    const timers: number[] = [];
    const after = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    const start = performance.now();
    let hush: () => void = () => undefined;
    let settled = false;
    setRevealing(true);
    score?.cut();

    const strike = (next: 'frozen' | 'lost') => {
      camera?.freeze();
      score?.strike();
      setPhase(next);
      after(HOLD_MS, onDone);
    };
    const settle = (found: boolean) => {
      if (settled) return;
      settled = true;
      if (!found) return strike('lost');
      setPhase('live');
      score?.signal();
      after(LIVE_MS, () => strike('frozen'));
    };
    after(DARK_MS, () => {
      setPhase((current) => (current === 'dark' ? 'searching' : current));
      score?.radio();
      if (score) hush = speakOnRadio(report.dispatch.join(' '));
    });
    after(MAX_SEARCH_MS, () => settle(false));

    let camera: ReturnType<typeof createCctv> | null = null;
    // Building the set stalls a frame or two; let the blackout paint first so it hides that.
    after(60, () => {
      try {
        camera = createCctv({
          screen,
          node: report.node,
          landmark: landmarkScene(report.node, theme.id),
          themeId: theme.id,
          vehicle: report.transport === 'taxi' || report.transport === 'bus' ? report.transport : null,
          steady,
          onReady: () => after(Math.max(0, MIN_SEARCH_MS - (performance.now() - start)), () => settle(true)),
          onSuspect: ({ x, y }) => {
            const bracket = bracketRef.current;
            if (bracket) bracket.style.transform = `translate(${x * 100}vw, ${y * 100}vh) translate(-50%, -40%)`;
          },
        });
      } catch (error) {
        console.error('Reveal: no camera', error);
      }
    });

    return () => {
      for (const timer of timers) window.clearTimeout(timer);
      hush();
      camera?.dispose();
      score?.stop();
      setRevealing(false);
    };
  }, [report, theme, onDone]);

  const tracking = phase !== 'dark';
  useEffect(() => {
    const canvas = mapRef.current;
    if (!canvas || !tracking) return;
    return runTrackingMap({
      canvas,
      suspect: report.node,
      color: '#ff4a38',
      units: useGameStateStore
        .getState()
        .players.filter((p) => p.role !== 'culprit')
        .map((p) => ({ role: p.role, node: p.position, color: PLAYER_COLOR[p.role] ?? '#8db8e8' })),
      steady: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }, [report, tracking]);

  // While the mouse is locked to the street, clicks land on the canvas and would board a taxi.
  useEffect(() => {
    const swallow = (event: Event) => {
      event.stopPropagation();
      if (event.type === 'click') onDone();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!SKIP_KEYS.has(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      onDone();
    };
    window.addEventListener('click', swallow, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('click', swallow, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [onDone]);

  const { place, nearest, nextIn } = report;
  const verdict = phase === 'frozen' || phase === 'lost';
  return (
    <section className="reveal" data-phase={phase} aria-label="Sighting">
      <canvas ref={screenRef} className="reveal-screen" />
      <div className="reveal-lines" aria-hidden="true" />
      <div ref={bracketRef} className="reveal-bracket" aria-hidden="true">
        <span>Suspect</span>
      </div>

      <div className="reveal-camera" aria-hidden="true">
        <span className="reveal-rec">{phase === 'frozen' ? 'Still' : 'Live'}</span>
        <span>Cam {String(report.node).padStart(3, '0')}</span>
        <span>{phase === 'live' || phase === 'frozen' ? report.stop : 'Searching…'}</span>
      </div>
      <p className="reveal-round" aria-hidden="true">
        Round {report.round}
      </p>

      <div className="reveal-radio" role="status">
        <p className="reveal-band">{hunted ? 'Police band, intercepted' : 'Police band'}</p>
        {tracking &&
          report.dispatch.map((line, i) => (
            <p key={line} className="reveal-line" style={{ animationDelay: `${i * LINE_MS}ms` }}>
              {line}
            </p>
          ))}
      </div>

      {verdict && (
        <div className="reveal-verdict">
          <p>{hunted ? 'They’ve seen you' : `${report.suspect} sighted`}</p>
          <h2>{place.exact ? place.name : `Near ${place.name}`}</h2>
          <ul>
            {!place.exact && <li>{report.stop}</li>}
            <li>{report.transport ? `Arrived by ${report.arrival}` : 'Arrived on a hidden ticket'}</li>
            {nearest && (
              <li>
                {nearest.name} is {nearest.stops <= 1 ? 'one stop' : `${nearest.stops} stops`} away
              </li>
            )}
            {nextIn !== null && <li>Next sighting in {nextIn} rounds</li>}
          </ul>
        </div>
      )}
      <canvas ref={mapRef} className="reveal-map" />
      <button type="button" className="reveal-skip">
        Skip
      </button>
    </section>
  );
}
