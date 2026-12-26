import { at } from '../board/geometry';
import { nodeDisplayName } from '../core/map-data';
import { characterFor, THEMES } from '../core/theme-registry';
import { ALL_EDGES } from '../game/london-coords';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { ARREST, CHASE, ROOKIE, remaining, SIGHTING, SQUAD, TRAIL } from './first-case';

const t = wording().training;
const palace = nodeDisplayName(ARREST, 'classic');
const origin = at(SIGHTING);
const x = (node: number) => 240 + (at(node).x - origin.x) * 1.94;
const y = (node: number) => 217 + (at(node).y - origin.y) * (at(node).y < origin.y ? 1.5 : 1.2);
const point = (node: number) => `${x(node)},${y(node)}`;

function Token({
  role,
  from,
  to,
  move,
}: {
  role: 'detective1' | 'detective2' | 'detective3';
  from: number;
  to: number;
  move: boolean;
}) {
  const node = move ? to : from;
  const portrait = characterFor(THEMES.classic, role);
  return (
    <g className="case-token" style={{ transform: `translate(${x(node)}px,${y(node)}px)` }}>
      <circle r="24" fill="#13243b" stroke={role === ROOKIE ? '#ffce65' : '#70d8ff'} strokeWidth="3" />
      <image href={portrait.image} x="-21" y="-21" width="42" height="42" clipPath="url(#case-portrait)" />
      <text y="42">{role === ROOKIE ? t.you : portrait.name}</text>
    </g>
  );
}

/** A fixed close-up of the real roads. No panning, zooming or tiny tap targets to learn. */
export function TrainingMap({
  checked,
  arrived,
  onArrest,
}: {
  checked: number;
  arrived: boolean;
  onArrest?: () => void;
}) {
  const lit = remaining(checked);
  return (
    <div className="training-board">
      <svg viewBox="0 0 480 450" aria-hidden="true">
        <defs>
          <clipPath id="case-portrait">
            <circle r="21" />
          </clipPath>
          <radialGradient id="case-glow">
            <stop stopColor="#ff284b" stopOpacity=".75" />
            <stop offset="1" stopColor="#fb233f" stopOpacity="0" />
          </radialGradient>
          <pattern id="case-blocks" width="72" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
            <path d="M2 2h39v22H2zM46 2h24v42H46zM2 29h18v29H2zM25 29h16v29H25zM46 49h24v9H46z" fill="#263550" />
          </pattern>
        </defs>
        <rect width="480" height="450" fill="url(#case-blocks)" opacity=".48" />
        <g stroke="#75829c" strokeWidth="2" opacity=".32">
          {ALL_EDGES.filter(({ a, b }) => [a, b].some((n) => x(n) > -50 && x(n) < 530 && y(n) > -40 && y(n) < 490)).map(
            ({ a, b, kind }) => (
              <line key={`${a}-${b}-${kind}`} x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)} />
            )
          )}
        </g>
        <path
          d="M-20 367Q55 313 90 353T220 376T355 395T510 335"
          stroke="#275375"
          strokeWidth="27"
          fill="none"
          opacity=".5"
        />
        <g fill="none" strokeLinecap="round">
          {TRAIL.map((node) => (
            <line
              key={node}
              x1={x(SIGHTING)}
              y1={y(SIGHTING)}
              x2={x(node)}
              y2={y(node)}
              stroke={lit.includes(node) ? '#f7c964' : '#7e91a3'}
              strokeWidth="4"
            />
          ))}
          <path
            d={`M${point(CHASE.from)} L${point(CHASE.to)} L${point(ARREST)}`}
            stroke="#fed475"
            strokeWidth="3"
            strokeDasharray="6 7"
          />
          {SQUAD.map(({ from, to }) => (
            <path key={to} d={`M${point(from)}L${point(to)}`} stroke="#8edbff" strokeWidth="3" strokeDasharray="4 6" />
          ))}
        </g>
        <g transform={`translate(${point(SIGHTING)})`}>
          <circle r="18" stroke="#f0c977" strokeWidth="2" fill="#0e1726" />
          <text y="6">{SIGHTING}</text>
          <text x="96" y="-7">
            {nodeDisplayName(SIGHTING, 'classic')}
          </text>
        </g>
        {lit.map((node) => (
          <g key={node} transform={`translate(${point(node)})`}>
            <circle className="case-glow" r="51" fill="url(#case-glow)" />
            <circle r="19" fill="#ae1d38" stroke="#ffc9a7" strokeWidth="2" />
            <text y="6">{node}</text>
          </g>
        ))}
        <text x={x(ARREST) + 53} y={y(ARREST) - 62}>
          {palace}
        </text>
        <Token role={ROOKIE} from={CHASE.from} to={CHASE.to} move={arrived} />
        {SQUAD.map((officer, i) => (
          <Token key={officer.role} {...officer} move={checked > i} />
        ))}
      </svg>
      <div className="case-ticket" aria-hidden="true">
        <Icon name="cab" size={20} />
        {wording().themes.classic.transportation.taxi}
        <span>
          {SIGHTING} → {onArrest ? ARREST : '?'}
        </span>
      </div>
      {onArrest && (
        <button
          type="button"
          className="training-target"
          style={{ top: `${(y(ARREST) / 450) * 100}%` }}
          aria-label={palace}
          onClick={onArrest}
        >
          {ARREST}
        </button>
      )}
    </div>
  );
}
