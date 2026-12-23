import './medal-art.css';
import { useId } from 'react';
import { designFor, type Metal } from './medal-designs';

const METALS: Record<Metal, readonly [string, string, string, string]> = {
  gold: ['#fff6cf', '#f0c04a', '#a8701a', '#ffe39a'],
  silver: ['#ffffff', '#b9c4d3', '#66728a', '#eef3fa'],
  copper: ['#ffe2c4', '#dd8d55', '#8a4018', '#ffc79a'],
};

const RIBBON = 'M33 -26H67V-9L54 5H46L33 -9Z';

interface MedalArtProps {
  id: string;
  /** Not earned yet: the medal is only pressed into the lining. */
  locked?: boolean;
  /** Names the picture. Leave out where the words beside it already do. */
  label?: string;
}

export function MedalArt({ id, locked = false, label }: MedalArtProps) {
  const key = useId();
  const { metal, ribbon, shape, field, enamel, fittings, rim, scene, over } = designFor(id);
  if (locked) {
    return (
      <svg
        className="medal-art medal-art--locked"
        viewBox="0 -26 100 126"
        data-medal={id}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={!label}
      >
        <path d={RIBBON} />
        {fittings}
        <path d={shape} />
        <path d={field} />
        {over}
      </svg>
    );
  }
  const [glint, main, shade, edge] = METALS[metal];
  const stripe = 34 / ribbon.length;
  return (
    <svg
      className="medal-art"
      viewBox="0 -26 100 126"
      data-medal={id}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
    >
      <defs>
        <linearGradient id={`${key}metal`} gradientUnits="userSpaceOnUse" x1="18" y1="4" x2="80" y2="98">
          <stop offset="0" stopColor={glint} />
          <stop offset="0.3" stopColor={main} />
          <stop offset="0.52" stopColor={edge} />
          <stop offset="0.74" stopColor={main} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={`${key}enamel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={enamel[0]} />
          <stop offset="1" stopColor={enamel[1]} />
        </linearGradient>
        <linearGradient id={`${key}cloth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={`${key}sheen`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${key}ribbon`}>
          <path d={RIBBON} />
        </clipPath>
        <clipPath id={`${key}shape`}>
          <path d={shape} />
        </clipPath>
        <clipPath id={`${key}field`}>
          <path d={field} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${key}ribbon)`}>
        {ribbon.map((color, i) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: stripes repeat their colours and never move
            key={i}
            x={33 + i * stripe}
            y="-26"
            width={stripe + 0.3}
            height="32"
            fill={color}
          />
        ))}
        <path d={RIBBON} fill={`url(#${key}cloth)`} />
      </g>
      <g fill={`url(#${key}metal)`} stroke={shade} strokeWidth="1.2" strokeLinejoin="round">
        <rect x="30" y="-25.4" width="40" height="5" rx="1.6" />
        <circle cx="50" cy="6" r="4.4" fill="none" stroke={shade} strokeWidth="4" />
        <circle cx="50" cy="6" r="4.4" fill="none" stroke={edge} strokeWidth="2.2" />
        {fittings}
        <path d={shape} />
      </g>
      {rim}
      <path d={field} fill={`url(#${key}enamel)`} />
      <g clipPath={`url(#${key}field)`}>
        <g stroke="#f8dc92" strokeWidth="1.1" strokeLinejoin="round">
          {scene}
        </g>
        <path
          d={field}
          fill="none"
          stroke="#120a1e"
          strokeOpacity="0.38"
          strokeWidth="4"
          transform="translate(0.8 1.2)"
        />
      </g>
      <path d={field} fill="none" stroke={shade} strokeWidth="1.8" strokeLinejoin="round" />
      <path
        d={field}
        fill="none"
        stroke={glint}
        strokeWidth="0.8"
        strokeLinejoin="round"
        transform="translate(0.5 0.7)"
      />
      <g stroke={edge} strokeWidth="1.2" strokeLinejoin="round">
        {over}
      </g>
      <g clipPath={`url(#${key}shape)`}>
        <rect className="medal-sheen" x="28" y="-40" width="44" height="190" fill={`url(#${key}sheen)`} />
      </g>
    </svg>
  );
}
