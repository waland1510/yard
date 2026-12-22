import type { CSSProperties } from 'react';

const BROW = '#f3efe6';
const COAT = '#1d2742';
const SYLLABLE_LETTERS = 9;
const MOST_SYLLABLES = 14;

/** Remount it with a new `key` for each line and the moustache does the talking. */
export function ChiefPortrait({ line }: { line: string }) {
  const syllables = Math.min(MOST_SYLLABLES, Math.ceil(line.length / SYLLABLE_LETTERS));
  return (
    <svg
      className="chief"
      viewBox="0 0 120 120"
      aria-hidden="true"
      style={{ '--syllables': syllables } as CSSProperties}
    >
      <rect width="120" height="120" fill="#d9a441" />
      <path d="M60 0H120V120H60z" fill="#c48d2f" />
      <path d="M8 120c2-22 18-31 52-31s50 9 52 31z" fill={COAT} />
      <path d="M60 89c34 0 50 9 52 31H60z" fill="#131a30" />
      <path d="M43 86l17 24 17-24z" fill="#f3efe6" />
      <path d="M55 98h10l-2 22h-6z" fill="#8e2b22" />
      <ellipse cx="28" cy="61" rx="6" ry="9" fill="#d98a68" />
      <ellipse cx="92" cy="61" rx="6" ry="9" fill="#a95f49" />
      <path d="M30 45h60v22c0 20-14 31-30 31S30 87 30 67z" fill="#eaa27d" />
      <path d="M60 45h30v22c0 20-14 31-30 31z" fill="#c1735a" />
      <circle cx="47" cy="60" r="3.2" fill="#161a2c" />
      <circle cx="73" cy="60" r="3.2" fill="#161a2c" />
      <g className="chief-brows" fill={BROW}>
        <path d="M36 50l19 5-1 5-19-3z" />
        <path d="M84 50l-19 5 1 5 19-3z" />
      </g>
      <path d="M54 58h12l5 14c0 5-22 5-22 0z" fill="#d4775c" />
      <g className="chief-moustache">
        <path
          d="M60 72c-7-3-20-1-26 6-4 5-9 6-14 4 5 11 28 13 40 2 12 11 35 9 40-2-5 2-10 1-14-4-6-7-19-9-26-6z"
          fill={BROW}
        />
        <path d="M60 72c7-3 20-1 26 6 4 5 9 6 14 4-5 11-28 13-40 2z" fill="#cfc8b8" />
      </g>
      <path d="M27 43c0-24 13-35 33-35s33 11 33 35z" fill="#232838" />
      <path d="M60 8c20 0 33 11 33 35H60z" fill="#12151f" />
      <path d="M27 35h66v8H27z" fill="#8e2b22" />
      <path d="M13 41c10 7 84 7 94 0 4 7-6 12-47 12S9 48 13 41z" fill="#1a1e2c" />
    </svg>
  );
}
