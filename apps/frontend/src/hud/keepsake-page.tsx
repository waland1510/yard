import type { Player } from '@yard/shared-utils';
import type { ReactNode, Ref } from 'react';
import type { ChaseStory } from '../core/chase-story';
import { castName } from '../core/front-page-copy';
import { drawStarChart, fillAlbum, type KeepsakeKind, type Sticker, type StickerArt } from '../core/keepsake';
import { seededRandom } from '../core/street-ambience';
import { characterFor, type Theme } from '../core/theme-registry';
import { Icon, type IconName, ticketIcon } from './icons';
import { fitInCircle, placeLabels } from './keepsake-layout';
import { PLAYER_COLOR } from './tokens';
import { sparkle } from './world-trail';

export const PAGE = { width: 800, height: 1000 };
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Inter Tight', Inter, -apple-system, 'Segoe UI', sans-serif";
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// Everything is styled on the element itself: the page is also saved as a picture, which leaves the stylesheets behind.
export interface KeepsakePageProps {
  kind: KeepsakeKind;
  story: ChaseStory;
  players: readonly Player[];
  theme: Theme;
  date: Date;
  ref?: Ref<SVGSVGElement>;
}

const plural = (count: number, thing: string) => `${count} ${thing}${count === 1 ? '' : 's'}`;

function Page({ label, ref, children }: { label: string; ref?: Ref<SVGSVGElement>; children: ReactNode }) {
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      role="img"
      aria-label={label}
    >
      {children}
    </svg>
  );
}

const SKY = { x: 400, y: 505, radius: 330 };
/** Leaves the rim free for labels. */
const ROUTE_RADIUS = 262;
const FAINT_STARS = 190;
/** No stray star may pass for a full stop. */
const WRITING = [
  [70, 165],
  [870, 935],
] as const;
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

const backdrop = (() => {
  const random = seededRandom(1888);
  return Array.from({ length: FAINT_STARS }, (_, id) => ({
    id,
    cx: Math.round(random() * PAGE.width),
    cy: Math.round(random() * PAGE.height),
    r: 0.6 + random() * 1.5,
    opacity: 0.2 + random() * 0.6,
  })).filter(({ cy }) => WRITING.every(([top, bottom]) => cy < top || cy > bottom));
})();

function StarChartPage({ story, players, theme, date, ref }: Omit<KeepsakePageProps, 'kind'>) {
  const { name, route, stars } = drawStarChart(story);
  const { spot } = fitInCircle(route, SKY, ROUTE_RADIUS);
  const line = route.map((node) => `${spot(node).x.toFixed(1)} ${spot(node).y.toFixed(1)}`).join('L');
  const last = route[route.length - 1];
  const fugitive = characterFor(theme, 'culprit').name;
  const ending = story.captor ? (story.cornered ? 'Cornered' : 'Caught') : 'Gone';
  const drawn = stars.map(({ node, rounds, seen }) => ({
    node,
    ...spot(node),
    final: node === last,
    bright: seen.length > 0 || node === last,
    reach: seen.length > 0 || node === last ? 21 : 9 + Math.min(4, rounds.length) * 1.5,
    text: [...(seen.length ? [`round ${seen.join(', ')}`] : []), ...(node === last ? [ending] : [])].join(' · '),
  }));
  const named = drawn.filter(({ text }) => text !== '');
  const beside = placeLabels(named, drawn);
  const sightings = story.legs.filter(({ revealed }) => revealed).length;
  const facts = [
    plural(story.legs.length, 'round'),
    `${story.miles.toFixed(1)} miles`,
    plural(sightings, 'sighting'),
    story.captor ? `${ending.toLowerCase()} by ${castName(story.captor, players, theme)}` : 'never caught',
  ];
  return (
    <Page ref={ref} label={`${name}: the constellation ${fugitive} drew over London. ${facts.join(', ')}.`}>
      <defs>
        <radialGradient id="keepsake-night" cy="0.48" r="0.75">
          <stop offset="0" stopColor="#2b3566" />
          <stop offset="0.55" stopColor="#161c42" />
          <stop offset="1" stopColor="#0a0d24" />
        </radialGradient>
        <radialGradient id="keepsake-glow">
          <stop offset="0" stopColor="#fff0bd" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd66b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={PAGE.width} height={PAGE.height} fill="url(#keepsake-night)" />
      {backdrop.map(({ id, ...star }) => (
        <circle key={id} {...star} fill="#dfe6ff" />
      ))}
      <rect x={24} y={24} width={752} height={952} rx={6} fill="none" stroke="#c9a861" strokeWidth={2} />
      <rect x={32} y={32} width={736} height={936} rx={3} fill="none" stroke="#c9a861" strokeOpacity={0.5} />
      <g fill="none" stroke="#c9a861">
        <circle cx={SKY.x} cy={SKY.y} r={SKY.radius} strokeOpacity={0.75} strokeWidth={1.5} />
        <circle cx={SKY.x} cy={SKY.y} r={SKY.radius - 16} strokeOpacity={0.35} />
        <circle cx={SKY.x} cy={SKY.y} r={SKY.radius * 0.55} strokeOpacity={0.18} strokeDasharray="2 7" />
        {TICKS.map((turn) => (
          <line
            key={turn}
            x1={SKY.x}
            x2={SKY.x}
            y1={SKY.y - SKY.radius}
            y2={SKY.y - SKY.radius + (turn % 30 ? 8 : 16)}
            strokeOpacity={0.7}
            transform={`rotate(${turn} ${SKY.x} ${SKY.y})`}
          />
        ))}
      </g>
      <text x={400} y={92} textAnchor="middle" fontFamily={SERIF} fontSize={18} letterSpacing={5} fill="#c9a861">
        A NEW CONSTELLATION
      </text>
      <text x={400} y={146} textAnchor="middle" fontFamily={SERIF} fontSize={46} fontStyle="italic" fill="#fff3d0">
        {name}
      </text>
      <path d={`M${line}`} fill="none" stroke="#8fa4ff" strokeOpacity={0.3} strokeWidth={9} strokeLinejoin="round" />
      <path d={`M${line}`} fill="none" stroke="#eef1ff" strokeWidth={1.8} strokeLinejoin="round" />
      {drawn.map(({ node, x, y, bright, final, reach }) => (
        <g key={node} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          {bright && <circle r={34} fill="url(#keepsake-glow)" />}
          <path d={sparkle(reach)} fill={final ? '#ff9a76' : bright ? '#ffe28a' : '#fff'} />
        </g>
      ))}
      {named.map(({ node, x, y, text }, i) => (
        <text
          key={node}
          x={(x + beside[i].x).toFixed(1)}
          y={(y + beside[i].y).toFixed(1)}
          textAnchor="middle"
          fontFamily={SERIF}
          fontSize={16}
          fontStyle="italic"
          fill="#ffe9b0"
          stroke="#141a3d"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {text}
        </text>
      ))}
      <text x={400} y={895} textAnchor="middle" fontFamily={SERIF} fontSize={22} fill="#fff3d0">
        {`Drawn over London by ${fugitive}`}
      </text>
      <text x={400} y={927} textAnchor="middle" fontFamily={SERIF} fontSize={17} fill="#c9b98c">
        {[...facts, DATE.format(date)].join('  ·  ')}
      </text>
    </Page>
  );
}

const GRID = { left: 50, top: 190, across: 3, width: 233, height: 188 };
const TILTS = [-4, 3, -2, 5, -3, 2, 4, -5, 3, -2, 4, -3];
const ART: Record<Exclude<StickerArt, 'taxi' | 'bus' | 'underground' | 'river' | 'secret'>, IconName> = {
  sighting: 'eye',
  closeCall: 'alert',
  caught: 'handcuffs',
  escaped: 'door',
};
/** Sightings come in a set, so each gets a colour of its own. */
const SIGHTING_INKS = ['#ef7a2f', '#e0457f', '#2f9fc4', '#8a5bd8', '#4aa35c'];
const INKS: Record<Exclude<StickerArt, 'sighting'>, string> = {
  taxi: '#f0559b',
  bus: '#2ba39b',
  underground: '#7b56d6',
  river: '#2f8fd0',
  secret: '#4a3a63',
  closeCall: '#d8425b',
  caught: '#3e9e5f',
  escaped: '#d18a00',
};

function StickerFrame({ sticker, index, theme }: { sticker: Sticker; index: number; theme: Theme }) {
  const { art, title, note, earned, face } = sticker;
  const x = GRID.left + (index % GRID.across) * GRID.width + GRID.width / 2;
  const y = GRID.top + Math.floor(index / GRID.across) * GRID.height + 70;
  const ink = art === 'sighting' ? SIGHTING_INKS[index % SIGHTING_INKS.length] : INKS[art];
  const icon =
    art in ART ? ART[art as keyof typeof ART] : ticketIcon(art as Parameters<typeof ticketIcon>[0], theme.id);
  return (
    <g transform={`translate(${x} ${y})`}>
      {earned ? (
        <g transform={`rotate(${TILTS[index % TILTS.length]})`}>
          <rect x={-53} y={-52} width={110} height={110} rx={28} fill="#7a2a5a" fillOpacity={0.18} />
          <rect x={-56} y={-57} width={112} height={112} rx={29} fill="#fff" />
          <rect x={-48} y={-49} width={96} height={96} rx={23} fill={face ? PLAYER_COLOR[face] : ink} />
          {face ? (
            <>
              <clipPath id="keepsake-face">
                <rect x={-48} y={-49} width={96} height={96} rx={23} />
              </clipPath>
              <image
                href={characterFor(theme, face).image}
                x={-48}
                y={-49}
                width={96}
                height={96}
                clipPath="url(#keepsake-face)"
                preserveAspectRatio="xMidYMid slice"
              />
            </>
          ) : (
            <g transform="translate(-32 -33)" color="#fff">
              <Icon name={icon} size={64} />
            </g>
          )}
          <path
            d="M-40 -28Q-38 -42 -22 -42"
            fill="none"
            stroke="#fff"
            strokeOpacity={0.6}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </g>
      ) : (
        <rect
          x={-52}
          y={-53}
          width={104}
          height={104}
          rx={27}
          fill="#fff"
          fillOpacity={0.3}
          stroke="#c77fa6"
          strokeWidth={2.5}
          strokeDasharray="9 8"
        />
      )}
      <text
        y={80}
        textAnchor="middle"
        fontFamily={SANS}
        fontSize={17}
        fontWeight={700}
        fill={earned ? '#6b1748' : '#a0557c'}
      >
        {title}
      </text>
      <text y={100} textAnchor="middle" fontFamily={SANS} fontSize={14} fill={earned ? '#8a4a6c' : '#a0557c'}>
        {note}
      </text>
    </g>
  );
}

function StickerAlbumPage({ story, players, theme, date, ref }: Omit<KeepsakePageProps, 'kind'>) {
  const stickers = fillAlbum(story, players, theme);
  const earned = stickers.filter((sticker) => sticker.earned);
  const fugitive = characterFor(theme, 'culprit').name;
  return (
    <Page
      ref={ref}
      label={`${fugitive}’s sticker album, ${earned.length} of ${stickers.length}: ${earned.map(({ title, note }) => `${title}, ${note}`).join('; ')}.`}
    >
      <defs>
        <linearGradient id="keepsake-paper" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffeef6" />
          <stop offset="1" stopColor="#ffd3e6" />
        </linearGradient>
        <pattern id="keepsake-dots" width={28} height={28} patternUnits="userSpaceOnUse">
          <circle cx={7} cy={7} r={2.2} fill="#ff8fc0" fillOpacity={0.35} />
          <circle cx={21} cy={21} r={2.2} fill="#7cc9e8" fillOpacity={0.35} />
        </pattern>
      </defs>
      <rect width={PAGE.width} height={PAGE.height} fill="#8f3a74" />
      <rect x={18} y={18} width={764} height={964} rx={22} fill="url(#keepsake-paper)" />
      <rect x={18} y={18} width={764} height={964} rx={22} fill="url(#keepsake-dots)" />
      <g transform="rotate(-2 400 88)">
        <rect x={130} y={42} width={540} height={86} rx={10} fill="#fff" />
        <text x={400} y={99} textAnchor="middle" fontFamily={SERIF} fontSize={42} fontWeight={700} fill="#c22a78">
          {`${fugitive}’s Big Getaway`}
        </text>
      </g>
      <rect x={96} y={34} width={92} height={28} fill="#7cd3cb" fillOpacity={0.8} transform="rotate(-24 142 48)" />
      <rect x={612} y={34} width={92} height={28} fill="#ffd257" fillOpacity={0.8} transform="rotate(20 658 48)" />
      <text x={400} y={162} textAnchor="middle" fontFamily={SANS} fontSize={17} fontWeight={600} fill="#8a3564">
        {`${earned.length} of ${stickers.length} stickers  ·  ${plural(story.legs.length, 'round')}  ·  ${DATE.format(date)}`}
      </text>
      {stickers.map((sticker, index) => (
        <StickerFrame key={sticker.id} sticker={sticker} index={index} theme={theme} />
      ))}
    </Page>
  );
}

/** Shows Mr. X's whole route, so it belongs after the end of a game. */
export function KeepsakePage({ kind, ...page }: KeepsakePageProps) {
  return kind === 'chart' ? <StarChartPage {...page} /> : <StickerAlbumPage {...page} />;
}
