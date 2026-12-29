import './reveal-sequence.css';
import type { MoveType, RoleType } from '@yard/shared-utils';
import { useEffect, useRef, useState } from 'react';
import { detectDeviceProfile, deviceTypeFromProfile, resolveQualityTier } from '../core/device-surface';
import { landmarkScene, nodeDisplayName } from '../core/map-data';
import { speakOnRadio } from '../core/radio-voice';
import { createRevealScore } from '../core/reveal-score';
import type { ThemeName } from '../core/theme-registry';
import type { Look } from '../core/wardrobe';
import { wording } from '../i18n/wording';
import { useRunnerStore } from '../stores/runner-store';
import { createCctv } from '../three/cctv';
import { hasWorld, loadWorld } from '../three/worlds';
import { SkyPortrait } from './sky-portrait';
import { PLAYER_COLOR } from './tokens';
import { runTrackingMap } from './tracking-map';
import { isTypingTarget } from './typing-target';

type Phase = 'dark' | 'searching' | 'live' | 'frozen' | 'lost';

const t = wording().table.sighting;

const DARK_MS = 650;
const LINE_MS = 1050;
const MIN_SEARCH_MS = 1500;
const MAX_SEARCH_MS = 7000;
const LIVE_MS = 2300;
const HOLD_MS = 3700;
const SKIP_KEYS = new Set(['Enter', ' ', 'Escape']);

export interface SightingFilmProps {
  /** Where the camera finds him. */
  node: number;
  themeId: ThemeName;
  transport: MoveType | null;
  /** Left out when the viewer is hunting him: he looks ordinary. */
  look?: Look;
  /** Read out over the radio, one breath per line. */
  dispatch: readonly string[];
  /** Which drum pattern strikes when the picture freezes. */
  drums?: number;
  band: string;
  corner: string;
  kicker: string;
  headline: string;
  facts: readonly string[];
  units: readonly { role: RoleType; node: number }[];
  onDone: () => void;
}

/** Silence, the radio, then a camera finding Mr. X and freezing on him. Keep the props stable: new ones restart it. */
export function SightingFilm({
  node,
  themeId,
  transport,
  look,
  dispatch,
  drums = 0,
  band,
  corner,
  kicker,
  headline,
  facts,
  units,
  onDone,
}: SightingFilmProps) {
  const screenRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const bracketRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>('dark');

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const steady = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { setRevealing, pairingRole } = useRunnerStore.getState();
    // A paired phone sits beside the desktop, so only one of them should make the noise.
    const score = pairingRole === 'controller' ? null : createRevealScore(themeId, drums);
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
      if (score) hush = speakOnRadio(dispatch.join(' '));
    });
    after(MAX_SEARCH_MS, () => settle(false));

    let camera: ReturnType<typeof createCctv> | null = null;
    let left = false;
    const openCamera = () => {
      if (left) return;
      try {
        camera = createCctv({
          screen,
          node,
          landmark: landmarkScene(node),
          themeId,
          vehicle: transport === 'taxi' || transport === 'bus' ? transport : null,
          look,
          quality: resolveQualityTier(
            useRunnerStore.getState().graphicsQuality,
            deviceTypeFromProfile(detectDeviceProfile())
          ),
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
    };
    // Building the set stalls a frame or two; let the blackout paint first so it hides that.
    after(60, () => {
      if (hasWorld(themeId)) openCamera();
      else void loadWorld(themeId).then(openCamera);
    });

    return () => {
      left = true;
      for (const timer of timers) window.clearTimeout(timer);
      hush();
      camera?.dispose();
      score?.stop();
      setRevealing(false);
    };
  }, [node, themeId, transport, look, dispatch, drums, onDone]);

  const tracking = phase !== 'dark';
  useEffect(() => {
    const canvas = mapRef.current;
    if (!canvas || !tracking) return;
    return runTrackingMap({
      canvas,
      suspect: node,
      color: '#ff4a38',
      units: units.map((unit) => ({ ...unit, color: PLAYER_COLOR[unit.role] ?? '#8db8e8' })),
      steady: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }, [node, units, tracking]);

  // While the mouse is locked to the street, clicks land on the canvas and would board a taxi.
  useEffect(() => {
    const swallow = (event: Event) => {
      event.stopPropagation();
      // Enter in a field clicks its form's button.
      const byKeyboard = event instanceof MouseEvent && event.detail === 0;
      if (event.type === 'click' && !(byKeyboard && isTypingTarget(document.activeElement))) onDone();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!SKIP_KEYS.has(event.key) || isTypingTarget(event.target)) return;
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

  const verdict = phase === 'frozen' || phase === 'lost';
  return (
    <section className="reveal" data-phase={phase} aria-label={t.label}>
      <canvas ref={screenRef} className="reveal-screen" />
      <div className="reveal-lines" aria-hidden="true" />
      <div ref={bracketRef} className="reveal-bracket" aria-hidden="true">
        <span>{t.suspect}</span>
      </div>

      <div className="reveal-camera" aria-hidden="true">
        <span className="reveal-rec">{phase === 'frozen' ? t.still : t.live}</span>
        <span>{t.camera(String(node).padStart(3, '0'))}</span>
        <span>{phase === 'live' || phase === 'frozen' ? nodeDisplayName(node, themeId) : t.searching}</span>
      </div>
      <p className="reveal-round" aria-hidden="true">
        {corner}
      </p>

      <div className="reveal-radio" role="status">
        <p className="reveal-band">{band}</p>
        {tracking &&
          dispatch.map((line, i) => (
            <p key={line} className="reveal-line" style={{ animationDelay: `${i * LINE_MS}ms` }}>
              {line}
            </p>
          ))}
      </div>

      {verdict && <SkyPortrait themeId={themeId} />}
      {verdict && (
        <div className="reveal-verdict">
          <p>{kicker}</p>
          <h2>{headline}</h2>
          <ul>
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      )}
      <canvas ref={mapRef} className="reveal-map" />
      <button type="button" className="reveal-skip">
        {t.skip}
      </button>
    </section>
  );
}
