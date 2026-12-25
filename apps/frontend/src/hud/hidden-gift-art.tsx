import type { ReactNode } from 'react';
import type { ThemeName } from '../core/theme-registry';

const SCALLOPS = 'C44 -39 34 -39 26 -30C18 -39 8 -39 0 -30C-8 -39 -18 -39 -26 -30C-34 -39 -44 -39 -52 -30Z';
const HEART = 'M0 10C-17 -2 -15 -16 -6.5 -16C-3 -16 -0.5 -14 0 -10.5C0.5 -14 3 -16 6.5 -16C15 -16 17 -2 0 10Z';
const WING = 'M-11 -52C-30 -78 -54 -66 -58 -36C-49 -44 -41 -42 -37 -31C-31 -40 -22 -39 -14 -28Z';

const BALLOONS = [
  { x: -25, y: -52, fill: '#5ec8f2' },
  { x: 25, y: -50, fill: '#ffe066' },
  { x: 0, y: -68, fill: '#ff3fa4' },
];

/** Each is drawn from -60 to 60 across and from -92 down to 42, with what it carries hanging at the bottom. */
export const GIFT_ART: Record<ThemeName, ReactNode> = {
  classic: (
    <>
      <path d="M0 -84V-91" stroke="#b98a3a" strokeWidth={3} strokeLinecap="round" />
      <path d={`M-52 -30C-50 -66 -28 -84 0 -84S50 -66 52 -30${SCALLOPS}`} fill="#23262d" />
      <path
        d="M0 -84C-11 -70 -11 -46 0 -30M0 -84C11 -70 11 -46 0 -30M0 -84C-27 -74 -29 -46 -26 -30M0 -84C27 -74 29 -46 26 -30"
        fill="none"
        stroke="#4a505d"
        strokeWidth={1.2}
      />
      <path d="M0 -30V4C0 15 14 15 14 5" fill="none" stroke="#8a5a2b" strokeWidth={4} strokeLinecap="round" />
      <path d="M7 12V18" stroke="#f1e6c8" strokeWidth={1.4} />
      <rect x={-10} y={17} width={34} height={22} rx={2} fill="#c79a62" />
      <path d="M-10 27H24M7 17V39" stroke="#f1e6c8" strokeWidth={1.6} />
      <path d="M7 27l-5 -4M7 27l5 -4" stroke="#f1e6c8" strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
  'harry-potter': (
    <>
      <path d={WING} fill="#7a5327" />
      <path d={WING} fill="#7a5327" transform="scale(-1 1)" />
      <path d="M-14 -62L-17 -76L-6 -67ZM14 -62L17 -76L6 -67Z" fill="#7a5327" />
      <ellipse cx={0} cy={-40} rx={17} ry={24} fill="#b98a4e" />
      <path
        d="M-9 -30l4 5 5 -5 5 5 4 -5M-7 -21l3.5 4 3.5 -4 3.5 4 3.5 -4"
        fill="none"
        stroke="#7a5327"
        strokeWidth={1.4}
      />
      <circle cx={-7} cy={-50} r={7.5} fill="#f0dfb8" />
      <circle cx={7} cy={-50} r={7.5} fill="#f0dfb8" />
      <circle cx={-7} cy={-50} r={3.6} fill="#f2b632" />
      <circle cx={7} cy={-50} r={3.6} fill="#f2b632" />
      <circle cx={-7} cy={-50} r={1.7} fill="#1d140c" />
      <circle cx={7} cy={-50} r={1.7} fill="#1d140c" />
      <path d="M-2.5 -45H2.5L0 -40Z" fill="#e0a12b" />
      <path d="M-7 -17V3M7 -17V3M-10 3H-4M4 3H10" fill="none" stroke="#e0a12b" strokeWidth={2} strokeLinecap="round" />
      <rect x={-23} y={3} width={46} height={30} rx={2} fill="#f3e9cf" />
      <path d="M-23 4L0 21L23 4" fill="none" stroke="#b9a476" strokeWidth={1.4} />
      <circle cx={0} cy={21} r={5.5} fill="#9e1b1b" />
    </>
  ),
  barbie: (
    <>
      <g fill="none" stroke="#ffffff" strokeOpacity={0.8} strokeWidth={1.1}>
        {BALLOONS.map(({ x, y }) => (
          <path key={x} d={`M${x} ${y + 10}Q${x * 0.4} ${y / 2} 0 9`} />
        ))}
      </g>
      {BALLOONS.map(({ x, y, fill }) => (
        <g key={x} transform={`translate(${x} ${y}) scale(1.45)`}>
          <path d={HEART} fill={fill} />
          <path
            d="M-9 -9C-9 -12 -7 -13.5 -5 -13.5"
            fill="none"
            stroke="#fff"
            strokeOpacity={0.7}
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        </g>
      ))}
      <rect x={-17} y={13} width={34} height={23} rx={4} fill="#ff3fa4" />
      <rect x={-20} y={9} width={40} height={9} rx={3.5} fill="#ffd1e8" />
      <path d="M0 9V36" stroke="#ffe066" strokeWidth={4} />
      <path d="M0 9C-5 0 -15 1 -11 7C-9 10 -4 10 0 9C4 10 9 10 11 7C15 1 5 0 0 9Z" fill="#ffe066" />
    </>
  ),
  'hunger-games': (
    <>
      <defs>
        <linearGradient id="gift-silk" x2="1" y2="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#c9d3da" />
          <stop offset="1" stopColor="#7f8d98" />
        </linearGradient>
      </defs>
      <g stroke="#dfe7ec" strokeWidth={1.2}>
        {[-54, -27, 0, 27, 54].map((x) => (
          <path key={x} d={`M${x} -38L0 12`} />
        ))}
      </g>
      <path
        fill="url(#gift-silk)"
        d="M-56 -38C-54 -72 -30 -90 0 -90S54 -72 56 -38C50 -46 38 -46 33.5 -38C28 -46 16 -46 11 -38C6 -46 -6 -46 -11 -38C-16 -46 -28 -46 -33.5 -38C-38 -46 -50 -46 -56 -38Z"
      />
      <path
        fill="none"
        stroke="#66737d"
        strokeOpacity={0.6}
        d="M0 -90C-14 -76 -12 -52 -11 -38M0 -90C14 -76 12 -52 11 -38M0 -90C-30 -80 -35 -54 -33.5 -38M0 -90C30 -80 35 -54 33.5 -38"
      />
      <rect x={-15} y={10} width={30} height={26} rx={5} fill="url(#gift-silk)" />
      <path d="M-15 20H15M0 10V36" stroke="#d2a03c" strokeWidth={3} />
    </>
  ),
  toronto: (
    <>
      <path d="M-8 -56C-26 -92 -50 -88 -56 -66C-46 -70 -40 -66 -38 -58C-32 -62 -24 -58 -20 -46Z" fill="#7b8794" />
      <path d="M8 -56C26 -92 50 -88 56 -66C46 -70 40 -66 38 -58C32 -62 24 -58 20 -46Z" fill="#7b8794" />
      <path
        d="M-56 -66C-46 -70 -40 -66 -38 -58M56 -66C46 -70 40 -66 38 -58"
        stroke="#2f3843"
        strokeWidth={3}
        fill="none"
      />
      <ellipse cx={0} cy={-40} rx={19} ry={22} fill="#97a3b0" />
      <path d="M-14 -56C-8 -48 8 -48 14 -56L11 -66H-11Z" fill="#4e8f7a" />
      <path d="M-12 -52C-6 -46 6 -46 12 -52L13 -48C6 -42 -6 -42 -13 -48Z" fill="#7d5a97" />
      <circle cx={0} cy={-69} r={11.5} fill="#5f6b78" />
      <circle cx={-4.6} cy={-71} r={2.9} fill="#f08a3c" />
      <circle cx={4.6} cy={-71} r={2.9} fill="#f08a3c" />
      <circle cx={-4.6} cy={-71} r={1.3} fill="#15181c" />
      <circle cx={4.6} cy={-71} r={1.3} fill="#15181c" />
      <path d="M-3 -67H3L0 -60Z" fill="#e9dcc0" />
      <path d="M-7 -20V-8M7 -20V-8" stroke="#d96f5a" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M-13 4C-13 -12 13 -12 13 4" stroke="#c9a06a" strokeWidth={2.6} fill="none" />
      <path d="M-22 4H22L19 37H-19Z" fill="#f3e3c3" />
      <path d="M-22 4H22L21.4 11H-21.4Z" fill="#d8322a" />
      <circle cx={0} cy={23} r={9.5} fill="#c98a4b" />
      <path d="M-9.3 21C-9 13 9 13 9.3 21C6 25 4 20 0 24C-4 20 -6 25 -9.3 21Z" fill="#e87a9b" />
      <circle cx={0} cy={23} r={3} fill="#f3e3c3" />
    </>
  ),
};
