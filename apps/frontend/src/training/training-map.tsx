import { type CSSProperties, type KeyboardEvent, type RefObject, useEffect, useMemo, useRef } from 'react';
import { CityGround, CityRoads, CityStops } from '../board/city';
import { at, frameOf, has } from '../board/geometry';
import { useMapView } from '../board/use-map-view';
import { stopLabel } from '../core/chase-story';
import { BUCKINGHAM_PALACE, CAMDEN_MARKET, CHINATOWN, COVENT_GARDEN, LANDMARK_NAMES } from '../core/map-data';
import { ALL_NODE_IDS } from '../game/london-coords';
import { PLAYER_COLOR } from '../hud/tokens';
import { COLLEAGUES } from './chief-lines';
import { type FirstCase, type Ride, ROOKIE, standing } from './first-case';

export interface Destination {
  node: number;
  rides: readonly Ride[];
}

interface TrainingMapProps {
  svgRef: RefObject<SVGSVGElement | null>;
  file: FirstCase;
  destinations: readonly Destination[];
  /** The tickets this lesson is about; the rest step back. */
  taught: readonly Ride[];
  lit: ReadonlySet<number>;
  tips: readonly number[];
  /** Keep these stops in view. */
  focus: readonly number[];
  closest: number;
  culpritShown: boolean;
  hint: number | null;
  onPick: ((node: number, byKeyboard: boolean) => void) | null;
}

const TAP_REACH_PX = 32;
const RIDE_NAME: Record<Ride, string> = { taxi: 'Taxi', bus: 'Bus', underground: 'Underground' };
const WIDEST_FIRST: readonly Ride[] = ['underground', 'bus', 'taxi'];
const PIECES = [
  { role: 'detective3', name: COLLEAGUES.detective3 },
  { role: 'detective2', name: COLLEAGUES.detective2 },
  { role: ROOKIE, name: 'You' },
] as const;

/** Stops whose neighbour would run into their name. */
const NAMED_ABOVE: ReadonlySet<number> = new Set([CAMDEN_MARKET, COVENT_GARDEN, BUCKINGHAM_PALACE]);

const place = (node: number): CSSProperties => ({ transform: `translate(${at(node).x}px, ${at(node).y}px)` });

export function TrainingMap({
  svgRef,
  file,
  destinations,
  taught,
  lit,
  tips,
  focus,
  closest,
  culpritShown,
  hint,
  onPick,
}: TrainingMapProps) {
  const stops = focus.join();
  const frame = useMemo(() => frameOf(stops.split(',').map(Number), closest), [stops, closest]);
  const tapRef = useRef<(x: number, y: number, unitsPerPixel: number) => void>(() => undefined);
  useEffect(() => {
    tapRef.current = (x, y, unitsPerPixel) => {
      if (!onPick) return;
      const away = (node: number) => Math.hypot(at(node).x - x, at(node).y - y);
      const nearest = (tips.length > 0 ? tips : ALL_NODE_IDS).reduce((a, b) => (away(b) < away(a) ? b : a));
      if (away(nearest) < TAP_REACH_PX * unitsPerPixel) onPick(nearest, false);
    };
  });
  useMapView(svgRef, frame, tapRef);

  const here = standing(file);
  const isTaught = (rides: readonly Ride[]) => rides.some((ride) => taught.includes(ride));
  const open = destinations.filter(({ rides }) => isTaught(rides)).map(({ node }) => node);
  const named = new Set([here, ...open, ...lit, ...tips]);
  const label = (node: number, rides: readonly Ride[]) =>
    `${rides.map((ride) => RIDE_NAME[ride]).join(' or ')} to ${stopLabel(node, 'classic')}${lit.has(node) ? ', lamp lit' : ''}`;
  return (
    // biome-ignore lint/a11y/useSemanticElements: an SVG drawing cannot be a fieldset
    <svg
      ref={svgRef}
      className="lamp-map training-map"
      role="group"
      tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()}
      aria-label={`Map of London at night, ${lit.size} lamps lit. You are at ${stopLabel(here, 'classic')}`}
      data-lamps={lit.size > 0}
    >
      <defs>
        <radialGradient id="training-lamp">
          <stop offset="0" stopColor="#ff5a6e" />
          <stop offset="0.45" stopColor="#ff2e55" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff2e55" stopOpacity="0" />
        </radialGradient>
        <clipPath id="training-face">
          <circle r={14} />
        </clipPath>
      </defs>
      <CityGround />
      {ALL_NODE_IDS.map((node) => (
        <circle
          key={node}
          className="training-lamp"
          data-lit={lit.has(node)}
          cx={at(node).x}
          cy={at(node).y}
          r={38}
          fill="url(#training-lamp)"
        />
      ))}
      <CityRoads numbered />
      <CityStops numbered />
      {WIDEST_FIRST.map((ride) =>
        destinations
          .filter(({ rides }) => rides.includes(ride))
          .map(({ node }) => (
            <line
              key={`${ride}-${node}`}
              className={`training-road training-road--${ride}`}
              data-taught={taught.includes(ride)}
              x1={at(here).x}
              y1={at(here).y}
              x2={at(node).x}
              y2={at(node).y}
            />
          ))
      )}
      {Object.entries(LANDMARK_NAMES).map(([id, name]) => (
        <text
          key={id}
          className="training-name"
          data-near={named.has(Number(id))}
          x={at(+id).x - (+id === CHINATOWN ? 28 : 0)}
          y={at(+id).y + (NAMED_ABOVE.has(+id) && !tips.includes(+id) ? -23 : 34)}
        >
          {name}
        </text>
      ))}
      {destinations.map(({ node, rides }) => (
        // biome-ignore lint/a11y/useSemanticElements: SVG has no button element
        <g
          key={node}
          className="training-stop"
          data-taught={isTaught(rides)}
          role="button"
          tabIndex={0}
          aria-label={label(node, rides)}
          style={place(node)}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onPick?.(node, true);
          }}
          onClick={(event) => {
            // Pointer taps are read by the map itself; only assistive technology clicks with no detail.
            if (event.detail === 0) onPick?.(node, true);
          }}
        >
          <circle className="training-focus" r={26} />
          {has(node, 'underground') && <circle className="training-ring training-ring--underground" r={20} />}
          {has(node, 'bus') && <circle className="training-ring training-ring--bus" r={15.5} />}
          <circle className="training-disc" r={12.5} />
          <text className="city-number">{node}</text>
        </g>
      ))}
      {tips.map((node) => (
        <g key={node} className="training-tip" style={place(node)}>
          <path d="M0 -18C-9 -29 -13 -35 -13 -42a13 13 0 0 1 26 0c0 7-4 13-13 24z" />
          <text y={-41}>?</text>
        </g>
      ))}
      {hint !== null && (
        <g className="training-hint" style={place(hint)}>
          <circle r={30} />
        </g>
      )}
      {culpritShown && (
        <g className="training-culprit" style={place(standing(file, 'culprit'))}>
          <circle className="training-ping" r={18} />
          <g transform="translate(-17 -19)">
            <circle r={17} fill={PLAYER_COLOR.culprit} />
            <image
              href="/images/culprit.png"
              x={-14}
              y={-14}
              width={28}
              height={28}
              clipPath="url(#training-face)"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
        </g>
      )}
      {PIECES.map(({ role, name }) => (
        <g key={role} className="training-piece" style={place(standing(file, role))}>
          {role === ROOKIE && <circle className="training-here" r={19} />}
          <g transform="translate(17 -19)">
            <circle r={17} fill={PLAYER_COLOR[role]} />
            <image
              href={`/images/${role}.png`}
              x={-14}
              y={-14}
              width={28}
              height={28}
              clipPath="url(#training-face)"
              preserveAspectRatio="xMidYMid slice"
            />
            <text y={-22}>{name}</text>
          </g>
        </g>
      ))}
    </svg>
  );
}
