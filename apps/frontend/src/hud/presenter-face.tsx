import type { ReactNode } from 'react';

export type Presenter = 'caesar' | 'claudius';

const FACES: Record<Presenter, ReactNode> = {
  caesar: (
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
  claudius: (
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

/** The two presenters, drawn here because they have no seat and so no portrait among the cast's. */
export function PresenterFace({ who, className }: { who: Presenter; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      {FACES[who]}
    </svg>
  );
}
