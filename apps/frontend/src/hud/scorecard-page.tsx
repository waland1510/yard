import { characterPerson } from '../core/cast';
import { endingOf } from '../core/chase-ending';
import { judge, TOP_SCORE } from '../core/scorecard';
import { wording } from '../i18n/wording';
import { fitInCircle, placeLabels } from './keepsake-layout';
import { PAGE, Page, SANS, type SheetProps } from './keepsake-sheet';
import { hexagon } from './world-trail';

const t = wording().endgame.keepsake.scorecard;

const DOME = { x: 400, y: 512, radius: 284 };
const ROUTE_RADIUS = 200;
const DIAL = { x: 664, y: 134, radius: 72 };
const [LIGHT, GOLD, EMBER, CREAM] = ['#6ff0e6', '#f0c667', '#ff6a4d', '#fdf4e0'];
const FLAME =
  'M0 -34C5 -22 17 -17 15 -1C14 11 7 17 0 17C-8 17 -15 11 -15 0C-15 -8 -9 -12 -8 -20C-3 -17 -1 -12 -1 -7C3 -13 3 -24 0 -34Z';

/** One twelfth of the dial. */
function wedge(index: number) {
  const [from, to] = [index, index + 1].map((step) => (step / TOP_SCORE) * Math.PI * 2 - Math.PI / 2);
  const point = (turn: number, reach: number) =>
    `${(Math.cos(turn) * reach).toFixed(1)} ${(Math.sin(turn) * reach).toFixed(1)}`;
  const [inner, outer] = [DIAL.radius - 15, DIAL.radius];
  const gap = 0.045;
  return `M${point(from + gap, inner)}L${point(from + gap, outer)}A${outer} ${outer} 0 0 1 ${point(to - gap, outer)}L${point(to - gap, inner)}A${inner} ${inner} 0 0 0 ${point(from + gap, inner)}Z`;
}

const WEDGES = Array.from({ length: TOP_SCORE }, (_, id) => ({ id, d: wedge(id) }));

export function ScorecardPage({ story, players, theme, date, ref }: SheetProps) {
  const { score, judgements } = judge(story);
  const fugitive = characterPerson(theme, 'culprit');
  const ending = endingOf(story, players, theme);
  const route = story.legs.map(({ to }) => to);
  const { spot } = fitInCircle(route, DOME, ROUTE_RADIUS);
  const line = route.map((node) => `${spot(node).x.toFixed(1)} ${spot(node).y.toFixed(1)}`).join('L');
  const last = route[route.length - 1];
  const stops = [...new Set(route)].map((node) => {
    const seen = story.legs.filter(({ to, revealed }) => to === node && revealed).map(({ round }) => round);
    return { node, ...spot(node), seen, final: node === last, text: t.spot(seen, node === last ? ending.kind : null) };
  });
  const named = stops.filter(({ text }) => text !== '');
  const beside = placeLabels(named, stops);
  const sightings = story.legs.filter(({ revealed }) => revealed).length;
  const facts = t.facts({ rounds: story.legs.length, miles: story.miles, sightings, ending }, date);

  return (
    <Page ref={ref} label={t.label(fugitive, score, TOP_SCORE, facts)}>
      <defs>
        <linearGradient id="score-night" x2="0.3" y2="1">
          <stop offset="0" stopColor="#12303a" />
          <stop offset="0.6" stopColor="#0a1a22" />
          <stop offset="1" stopColor="#1c1012" />
        </linearGradient>
        <radialGradient id="score-dome" cx="0.42" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#1d6a70" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#0f3a44" stopOpacity="0.6" />
          <stop offset="1" stopColor="#6ff0e6" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id="score-fire">
          <stop offset="0" stopColor="#ffb02e" stopOpacity="0.75" />
          <stop offset="1" stopColor="#f04e45" stopOpacity="0" />
        </radialGradient>
        <pattern id="score-cells" width={48} height={83.14} patternUnits="userSpaceOnUse">
          <path
            d="M24 0L48 13.86V41.57L24 55.43L0 41.57V13.86ZM24 55.43V83.14M0 41.57M48 41.57"
            fill="none"
            stroke={LIGHT}
            strokeOpacity={0.3}
            strokeWidth={1.2}
          />
        </pattern>
        <clipPath id="score-inside">
          <circle cx={DOME.x} cy={DOME.y} r={DOME.radius} />
        </clipPath>
      </defs>
      <rect width={PAGE.width} height={PAGE.height} fill="url(#score-night)" />
      <rect x={24} y={24} width={752} height={952} fill="none" stroke={GOLD} strokeWidth={2} />
      <path d="M24 60V24H60M740 24H776V60M776 940V976H740M60 976H24V940" fill="none" stroke={GOLD} strokeWidth={8} />

      <text x={62} y={88} fontFamily={SANS} fontSize={16} fontWeight={700} letterSpacing={3.5} fill={GOLD}>
        {t.kicker}
      </text>
      <text x={60} y={146} fontFamily={SANS} fontSize={50} fontWeight={800} fill={CREAM}>
        {fugitive.name}
      </text>
      <text x={62} y={180} fontFamily={SANS} fontSize={18} fontWeight={600} fill="#9fd8d4">
        {t.title}
      </text>

      <g transform={`translate(${DIAL.x} ${DIAL.y})`}>
        {WEDGES.map(({ id, d }) => (
          <path key={id} d={d} fill={id < score ? GOLD : LIGHT} fillOpacity={id < score ? 1 : 0.16} />
        ))}
        <text y={20} textAnchor="middle" fontFamily={SANS} fontSize={62} fontWeight={800} fill={CREAM}>
          {score}
        </text>
        <text y={40} textAnchor="middle" fontFamily={SANS} fontSize={13} fontWeight={600} fill="#9fd8d4">
          {t.outOf(TOP_SCORE)}
        </text>
      </g>

      <circle cx={DOME.x} cy={DOME.y} r={DOME.radius} fill="url(#score-dome)" />
      <g clipPath="url(#score-inside)">
        <rect x={100} y={220} width={600} height={600} fill="url(#score-cells)" />
      </g>
      <circle cx={DOME.x} cy={DOME.y} r={DOME.radius} fill="none" stroke={LIGHT} strokeWidth={2.5} />
      <circle cx={DOME.x} cy={DOME.y} r={DOME.radius + 9} fill="none" stroke={LIGHT} strokeOpacity={0.3} />

      <path d={`M${line}`} fill="none" stroke={EMBER} strokeOpacity={0.35} strokeWidth={13} strokeLinejoin="round" />
      <path d={`M${line}`} fill="none" stroke="#ffd9a0" strokeWidth={2.6} strokeLinejoin="round" />
      {stops.map(({ node, x, y, seen, final }) => (
        <g key={node} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          {(seen.length > 0 || final) && <circle r={38} fill="url(#score-fire)" />}
          {final ? (
            <path d={FLAME} fill={EMBER} stroke={CREAM} strokeWidth={2} />
          ) : (
            <path d={hexagon(seen.length > 0 ? 13 : 8)} fill={seen.length > 0 ? GOLD : '#0f3a44'} stroke={CREAM} />
          )}
        </g>
      ))}
      {named.map(({ node, x, y, text }, i) => (
        <text
          key={node}
          x={(x + beside[i].x).toFixed(1)}
          y={(y + beside[i].y).toFixed(1)}
          textAnchor="middle"
          fontFamily={SANS}
          fontSize={15}
          fontWeight={700}
          fill={CREAM}
          stroke="#0a1a22"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {text}
        </text>
      ))}

      {judgements.map(({ judge: name, remark }, i) => (
        <text key={name} x={62} y={846 + i * 29} fontFamily={SANS} fontSize={18} fill={CREAM}>
          <tspan fontWeight={800} fill={GOLD}>
            {t.judge(name)}
          </tspan>{' '}
          {remark}
        </text>
      ))}
      <text x={62} y={950} fontFamily={SANS} fontSize={15} fontWeight={600} fill="#9fd8d4">
        {facts}
      </text>
    </Page>
  );
}
