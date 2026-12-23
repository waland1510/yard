import './traffic.css';
import { type CSSProperties, memo, type ReactNode, useState } from 'react';
import { makeRng } from '../three/rng';
import { at } from './geometry';
import { carryOn, type RideKind, secondsFor, setOff } from './traffic-routes';
import type { MapView } from './use-map-view';

const MOST_LEAN_DEG = 24;
const SERVICE: readonly RideKind[] = ['river', 'underground', 'bus', 'taxi', 'bus', 'taxi'];
const SMALL_SERVICE: readonly RideKind[] = ['river', 'underground', 'bus', 'taxi'];

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** In board units; the overlay's own `--u` turns them into pixels, so nothing is ever scaled up and blurred. */
export const between = (from: number, to: number) =>
  ({ '--x1': at(from).x, '--y1': at(from).y, '--x2': at(to).x, '--y2': at(to).y }) as CSSProperties;

export function Vehicle({ kind, from, to }: { kind: RideKind; from: number; to: number }) {
  const [dx, dy] = [at(to).x - at(from).x, at(to).y - at(from).y];
  const lean = Math.max(-MOST_LEAN_DEG, Math.min(MOST_LEAN_DEG, (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI));
  return (
    <svg className="ride-window" viewBox="-40 -20 80 40" aria-hidden="true">
      <g transform={`scale(${dx < 0 ? -1 : 1} 1) rotate(${lean.toFixed(1)})`}>{BODY[kind]}</g>
    </svg>
  );
}

const BODY: Record<RideKind, ReactNode> = {
  taxi: (
    <g className="ride ride--taxi">
      <g className="ride-broom">
        <path d="M-8 1.4L15 -1.6" />
        <path className="ride-bristles" d="M-7 1.2L-17 -2.4Q-15.4 2.6 -17.4 6.4Z" />
        <path className="ride-cloak" d="M-3 0.6Q-6 -7 0.6 -11.4Q4.4 -8 4.2 -0.4ZM-1.6 -11Q1 -19 3 -12.4L5.4 -11Z" />
      </g>
      <path className="ride-beam" d="M8 0L25 -4V6Z" />
      <path
        className="ride-body"
        d="M-9.5 3V-1.5Q-9 -3 -6 -3L-4.6 -7Q-4 -8 -2.6 -8H2.4Q3.8 -8 4.4 -7L6 -3Q9.5 -2.8 9.5 0V3Z"
      />
      <path className="ride-glass" d="M-4.4 -3L-3.3 -6.4H-0.4V-3ZM0.6 -3V-6.4H2.6L4 -3Z" />
      <path className="ride-sign" d="M-2 -10.2H2V-8H-2Z" />
      <path
        className="ride-wheels"
        d="M-7.6 3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0ZM3.2 3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z"
      />
    </g>
  ),
  bus: (
    <g className="ride ride--bus">
      <path className="ride-beam" d="M10 0L27 -4V6Z" />
      <path className="ride-body" d="M-11 4V-11Q-11 -13 -9 -13H8.4Q10 -13 10.4 -11L11 4Z" />
      <path
        className="ride-glass"
        d="M-9 -11H-5.6V-7.4H-9ZM-4.4 -11H-1V-7.4H-4.4ZM0.2 -11H3.6V-7.4H0.2ZM4.8 -11H8.8V-7.4H4.8ZM-4.4 -3.6H-1V0H-4.4ZM0.2 -3.6H3.6V0H0.2ZM5.6 -3.6H9.4V0H5.6Z"
      />
      <path className="ride-trim" d="M-11 -5.4H10.7" />
      <path
        className="ride-wheels"
        d="M-8.4 4a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0ZM3.4 4a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0Z"
      />
    </g>
  ),
  underground: (
    <g className="ride ride--underground">
      <path className="ride-beam" d="M18 0L37 -4V6Z" />
      <path className="ride-body" d="M-18 4V-3Q-18 -5.6 -15.4 -5.6H-1V4ZM1 4V-5.6H13Q17 -5.6 18.4 -1L19 4Z" />
      <path
        className="ride-glass"
        d="M-15.6 -3.4H-11.6V-0.2H-15.6ZM-9.8 -3.4H-7.4V-0.2H-9.8ZM-5.8 -3.4H-2.8V-0.2H-5.8ZM3 -3.4H6V-0.2H3ZM7.8 -3.4H10.4V-0.2H7.8ZM12.4 -3.4H14.6L15.8 -0.2H12.4Z"
      />
      <path className="ride-trim" d="M-18 1.6H-1M1 1.6H18.6" />
    </g>
  ),
  river: (
    <g className="ride ride--river">
      <path className="ride-wake" d="M-30 5q4 -2.4 8 0t8 0" />
      <path className="ride-body" d="M-14 -1H12L16.5 -3L12.6 4.6H-11.6Z" />
      <path className="ride-cabin" d="M-9 -1V-6H5.6L8 -1ZM-5.6 -6V-9.4H1V-6Z" />
      <path className="ride-glass" d="M-7.4 -4.6H-5V-2.4H-7.4ZM-3.6 -4.6H-1.2V-2.4H-3.6ZM0.2 -4.6H2.6V-2.4H0.2Z" />
    </g>
  ),
};

function Service({ kind, seed, view }: { kind: RideKind; seed: number; view: MapView }) {
  const [random] = useState(() => makeRng(seed));
  const [run, setRun] = useState(() => ({ trip: setOff(kind, view, random), leg: 0, joined: true, view }));
  if (run.trip === null && run.view !== view) {
    setRun({ trip: setOff(kind, view, random), leg: run.leg + 1, joined: true, view });
  }
  if (!run.trip) return null;
  const { from, to } = run.trip;
  return (
    <div
      key={run.leg}
      className="traffic-ride"
      data-joined={run.joined}
      style={{ ...between(from, to), '--ride-s': `${secondsFor(kind, run.trip).toFixed(1)}s` } as CSSProperties}
      onAnimationEnd={(event) => {
        if (event.animationName !== 'traffic-ride' || !run.trip) return;
        const trip = carryOn(kind, run.trip, view, random);
        setRun({ trip, leg: run.leg + 1, joined: trip?.from !== to, view });
      }}
    >
      <Vehicle kind={kind} from={from} to={to} />
    </div>
  );
}

/** A little traffic, from stop to stop on the board's own lines. Knows only which part of town is on screen. */
export const Traffic = memo(function Traffic({ view, small }: { view: MapView; small: boolean }) {
  const [still] = useState(reducedMotion);
  if (still) return null;
  return (small ? SMALL_SERVICE : SERVICE).map((kind, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: each place in the service is one vehicle for the whole game
    <Service key={i} kind={kind} seed={i * 97 + 11} view={view} />
  ));
});
