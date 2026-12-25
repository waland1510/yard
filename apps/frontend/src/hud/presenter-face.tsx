import type { ReactNode } from 'react';
import type { ThemeName } from '../core/theme-registry';

type Pair = Record<'host' | 'foil', ReactNode>;

const CAPITOL: Pair = {
  host: (
    <>
      <rect width={40} height={40} fill="#17414f" />
      <path d="M6 40c1-8 6.5-11 14-11s13 3 14 11z" fill="#2b3fa6" />
      <path d="M16 29.5l4 5 4-5z" fill="#f6f1e4" />
      <path d="M11 33l1 .6M28.5 34.5l.8-.5M13.5 37l.8.3" stroke="#ffe58a" strokeWidth={1.3} strokeLinecap="round" />
      <ellipse cx={20} cy={21.5} rx={7.3} ry={8.4} fill="#e3a574" />
      <path
        d="M11.3 19.5C8 9.5 12.5 1.5 21 1.5c7.5 0 11 6 8 17.5-1.2-4.2-3.8-6.5-8.8-6.5-4.7 0-7.4 2.2-8.9 7z"
        fill="#3cb9ea"
      />
      <path d="M14.5 5.5c2-1.6 4.5-2.3 7-2" stroke="#b4ecff" strokeWidth={1.2} strokeLinecap="round" fill="none" />
      <path d="M15 25c1.5 3.2 8.5 3.2 10 0-2 .7-8 .7-10 0z" fill="#fff" />
      <path d="M14.7 18l3.7-.8M25.3 18l-3.7-.8" stroke="#1c7fb0" strokeWidth={1.2} strokeLinecap="round" />
      <circle cx={16.8} cy={20.4} r={1} fill="#2a1a14" />
      <circle cx={23.2} cy={20.4} r={1} fill="#2a1a14" />
    </>
  ),
  foil: (
    <>
      <rect width={40} height={40} fill="#4a3b2c" />
      <path d="M6 40c1-8 6.5-11 14-11s13 3 14 11z" fill="#6c6156" />
      <path d="M16 29.5l4 4 4-4z" fill="#f6f1e4" />
      <path d="M15.5 31.2l4.5 1.8 4.5-1.8v4.2l-4.5-1.8-4.5 1.8z" fill="#b2382c" />
      <ellipse cx={20} cy={20.5} rx={7.2} ry={8.6} fill="#dab592" />
      <path
        d="M12.7 20.5c-2-5-.3-9.2 2.6-11-.9 3.6.2 6.8-2.6 11zM27.3 20.5c2-5 .3-9.2-2.6-11 .9 3.6-.2 6.8 2.6 11z"
        fill="#c5beb1"
      />
      <path d="M14.3 16.7h4.4M21.3 16.7h4.4" stroke="#8d8578" strokeWidth={1.2} strokeLinecap="round" />
      <g stroke="#1d1a17" strokeWidth={1} fill="#fff" fillOpacity={0.2}>
        <circle cx={16.5} cy={20.2} r={2.7} />
        <circle cx={23.5} cy={20.2} r={2.7} />
        <path d="M19.2 20.2h1.6" fill="none" />
      </g>
      <circle cx={16.5} cy={20.3} r={0.8} fill="#2a1a14" />
      <circle cx={23.5} cy={20.3} r={0.8} fill="#2a1a14" />
      <path d="M17.3 25.8h5.4" stroke="#6b3a2c" strokeWidth={1.2} strokeLinecap="round" />
    </>
  ),
};

const TORONTO: Pair = {
  host: (
    <>
      <rect width={40} height={40} fill="#14181d" />
      <path d="M20 5v5" stroke="#5a646e" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M13 12h14v9H13z" fill="#7d8892" />
      <path d="M13 21h14l5 10H8z" fill="#c9d1d8" />
      <path d="M8 31h24v3.4H8z" fill="#eef2f5" />
      <path d="M16 13.5v6M20 13.5v6M24 13.5v6" stroke="#4b545d" strokeWidth={1.3} strokeLinecap="round" />
      <g fill="none" stroke="#ffb81c" strokeWidth={1.7} strokeLinecap="round">
        <path d="M5.5 25c-1.4 2.6-1.4 6 0 9M34.5 25c1.4 2.6 1.4 6 0 9" />
        <path d="M2.4 23c-1.9 4-1.9 9 0 13M37.6 23c1.9 4 1.9 9 0 13" strokeOpacity={0.5} />
      </g>
    </>
  ),
  foil: (
    <>
      <rect width={40} height={40} fill="#35566b" />
      <path d="M5 40c1-8 6.5-11 15-11s14 3 15 11z" fill="#8c2f2a" />
      <path d="M9 33h22M7 37h26M15 29.6v10.4M25 29.6v10.4" stroke="#1d1a1c" strokeOpacity={0.55} strokeWidth={1.6} />
      <ellipse cx={20} cy={21} rx={7.4} ry={8.6} fill="#e2b18d" />
      <path d="M11.8 16.4C11.6 9 15 5.4 20 5.4S28.4 9 28.2 16.4z" fill="#2c6e8f" />
      <path d="M11.2 14.2h17.6v4H11.2z" fill="#f4efe2" />
      <circle cx={20} cy={4.4} r={2.6} fill="#f4efe2" />
      <path d="M14.4 20.2l4-.2M21.6 20l4 .2" stroke="#6f4a34" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M15.2 22.2h2.9M21.9 22.2h2.9" stroke="#2a1a14" strokeWidth={1.4} strokeLinecap="round" />
      <path
        d="M13.4 26.6c1.8-2.4 4.6-2.6 6.6-1.2 2-1.4 4.8-1.2 6.6 1.2-2.4 1.2-4.8.8-6.6-.4-1.8 1.2-4.2 1.6-6.6.4z"
        fill="#7b5a42"
      />
      <path d="M27.6 32.6h7l-.8 7.4h-5.4z" fill="#f4efe2" />
      <path d="M27.2 31h7.8v2.2h-7.8zM28 35.4h6.2v2h-6z" fill="#8c2f2a" />
    </>
  ),
};

const FACES: Partial<Record<ThemeName, Pair>> = { 'hunger-games': CAPITOL, toronto: TORONTO };

interface PresenterFaceProps {
  theme: ThemeName;
  who: keyof Pair;
  className?: string;
}

/** The two presenters, drawn here because they have no seat and so no portrait among the cast's. */
export function PresenterFace({ theme, who, className }: PresenterFaceProps) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      {FACES[theme]?.[who]}
    </svg>
  );
}
