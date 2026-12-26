import './wax-seal.css';
import { type CSSProperties, type ReactNode, useId, useMemo } from 'react';
import { type Emblem, sealFor } from '../core/weekly-seals';

type Wax = readonly [lit: string, main: string, shade: string];

export const LINE = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const RIM_POINTS = 26;
const RIM = 43.5;

const EMBLEMS: Record<Emblem, ReactNode> = {
  umbrella: (
    <>
      <path d="M30 49a20 20 0 0 1 40 0c-2.6-3-7.2-3-10 0-2.8-3-7.2-3-10 0-2.8-3-7.2-3-10 0-2.8-3-7.4-3-10 0z" />
      <path {...LINE} strokeWidth="3" d="M50 47v17a4.6 4.6 0 0 0 9.2 0M50 28v-2.5" />
    </>
  ),
  bowler: (
    <>
      <path d="M36.5 50c-.5-11 3-18.5 13.5-18.5S64 39 63.5 50c-8 2.2-19 2.2-27 0z" />
      <path d="M36.5 52.7c8 2.2 19 2.2 27 0v3c4-.4 6.5-1.5 8-3.2 1.5 6.5-7 11-21.5 11s-23-4.5-21.5-11c1.5 1.7 4 2.8 8 3.2z" />
    </>
  ),
  teapot: (
    <>
      <circle cx="49" cy="34.5" r="2.8" />
      <path d="M38.5 44c1-4.8 5-6.5 10.5-6.5S58.5 39.2 59.5 44z" />
      <path d="M36.5 46.2h25c3 9-1 18.3-12.5 18.3-7.5 0-12-3.8-13.3-9-4.7-1.5-6-8-10.2-9.3 3.5-1.5 8.5-.5 11 0z" />
      <path {...LINE} strokeWidth="3" d="M63 49c9.5-3.5 9.5 9-1.5 10" />
    </>
  ),
  magnifier: (
    <>
      <circle {...LINE} strokeWidth="4" cx="45.5" cy="45" r="13" />
      <path {...LINE} strokeWidth="6.5" d="M58 57.5l10 10" />
      <path {...LINE} strokeWidth="2.2" d="M38.5 44a7.5 7.5 0 0 1 6-6" />
    </>
  ),
  pigeon: (
    <>
      <path d="M29.5 41.5l5.5-2.3c1.3-3.7 4.3-5.2 7.2-4.6 4 .8 5 4.3 5.3 7.4 5 1.2 11.5 3.5 15.5 7.5l8.5 1.5-5.5 4.5c-3.5 5-9 7.5-15 7.5-9.5 0-15.5-6.5-14.5-15.5.2-2 .2-3.7-1-4.8z" />
      <path {...LINE} strokeWidth="2.2" d="M47.5 62v6h-4M54 62v6h-4" />
    </>
  ),
  whistle: (
    <>
      <path d="M43.5 40.5H71v9.5H57.3A13.5 13.5 0 1 1 43.5 40.5zm0 9a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" />
      <path {...LINE} strokeWidth="2.6" d="M34 36.5l-3-4M41 34.5v-5M48 36.5l2.5-4" />
    </>
  ),
  key: (
    <>
      <path
        fillRule="evenodd"
        d="M50 28a9.5 9.5 0 0 1 2.3 18.7V72h-4.6V46.7A9.5 9.5 0 0 1 50 28zm0 5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"
      />
      <path d="M52 57.5h8v4.5h-2.5v2.5H60V69h-8z" />
    </>
  ),
  helmet: (
    <>
      <circle cx="50" cy="28.5" r="2.8" />
      <path
        fillRule="evenodd"
        d="M36 57.5c0-15.5 3.5-26 14-26s14 10.5 14 26zM50 39l2 4.3 4.7.5-3.5 3.2 1 4.7L50 49.3l-4.2 2.4 1-4.7-3.5-3.2 4.7-.5z"
      />
      <path d="M31.5 60h37c.8 3.8-2.7 6-6 6h-25c-3.3 0-6.8-2.2-6-6z" />
    </>
  ),
};

/** Wax never spreads evenly, and every week's drop spreads its own way. */
function rimOf(week: number): string {
  const points = Array.from({ length: RIM_POINTS }, (_, i) => {
    const angle = (i / RIM_POINTS) * Math.PI * 2;
    const reach =
      RIM +
      2.1 * Math.sin(angle * 3 + week * 1.7) +
      1.5 * Math.sin(angle * 5 + week * 2.9) +
      Math.sin(angle * 8 + week);
    return [50 + reach * Math.cos(angle), 50 + reach * Math.sin(angle)] as const;
  });
  const middle = (i: number) => {
    const [a, b] = [points[i % RIM_POINTS], points[(i + 1) % RIM_POINTS]];
    return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  };
  const curves = points.map(([x, y], i) => `Q${x.toFixed(1)} ${y.toFixed(1)} ${middle(i)}`);
  return `M${middle(RIM_POINTS - 1)}${curves.join('')}Z`;
}

export function WaxSeal({ week, className }: { week: number; className?: string }) {
  const { emblem, wax } = sealFor(week);
  return (
    <WaxDrop wax={wax} drip={week} className={className}>
      {EMBLEMS[emblem]}
    </WaxDrop>
  );
}

interface WaxDropProps {
  wax: Wax;
  /** Gives the drop its own edge. */
  drip: number;
  className?: string;
  /** Pressed into the wax: shapes in a box of 100 by 100. */
  children: ReactNode;
}

export function WaxDrop({ wax, drip, className = '', children }: WaxDropProps) {
  const id = useId();
  const rim = useMemo(() => rimOf(drip), [drip]);
  const [lit, main, shade] = wax;
  return (
    <svg
      className={`wax-seal ${className}`}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ '--wax-lit': lit, '--wax': main, '--wax-shade': shade } as CSSProperties}
    >
      <defs>
        <radialGradient id={`${id}rim`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor={lit} />
          <stop offset="0.5" stopColor={main} />
          <stop offset="1" stopColor={shade} />
        </radialGradient>
        <linearGradient id={`${id}well`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={shade} />
          <stop offset="0.45" stopColor={main} />
          <stop offset="1" stopColor={main} />
        </linearGradient>
      </defs>
      <path d={rim} fill={`url(#${id}rim)`} />
      <circle cx="50" cy="50" r="32.5" fill={`url(#${id}well)`} stroke={shade} strokeOpacity="0.55" strokeWidth="1.4" />
      <path
        d="M27 73.5a33.2 33.2 0 0 0 46-47"
        fill="none"
        stroke={lit}
        strokeOpacity="0.75"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <g fill="currentColor">
        <g className="wax-seal-shadow">{children}</g>
        <g className="wax-seal-light">{children}</g>
        <g className="wax-seal-figure">{children}</g>
      </g>
      <path
        d="M15 38c3-10 10-18 20-22"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.5"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
