import './lamp-map.css';
import { type CSSProperties, useEffect, useMemo, useRef } from 'react';
import { CityGround, CityRoads, CityStops } from '../board/city';
import { at, frameOf } from '../board/geometry';
import { useMapView } from '../board/use-map-view';
import { LANDMARKS, stopsBetween, type Ticket } from '../core/daily-case';
import { nodeDisplayName } from '../core/map-data';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { wording } from '../i18n/wording';

export interface LampMapProps {
  start: number;
  /** Places he could still be. */
  lit: ReadonlySet<number>;
  /** The step of the trail being shown: roads used from the last area into this one. */
  leg: { from: ReadonlySet<number>; ticket: Ticket } | null;
  raids: readonly number[];
  hideout: number;
  selected: number | null;
  /** His true route, once the case is closed. */
  route: readonly number[] | null;
  onPick: ((node: number) => void) | null;
}

const { map } = wording().casePage;

const LAMP_REACH_PX = 30;
const CLOSEST_VIEW = 480;
function Trail({ from, to, ticket }: { from: ReadonlySet<number>; to: ReadonlySet<number>; ticket: Ticket }) {
  const roads = ALL_EDGES.flatMap(({ a, b, kind }) => {
    if (ticket !== 'secret' && kind !== ticket) return [];
    return [
      ...(from.has(a) && to.has(b) ? [{ a, b, kind }] : []),
      ...(from.has(b) && to.has(a) ? [{ a: b, b: a, kind }] : []),
    ];
  });
  return (
    <g>
      {roads.map(({ a, b, kind }) => (
        <line
          key={`${a}-${b}-${kind}`}
          className={`lamp-trail lamp-trail--${kind}`}
          pathLength={1}
          x1={at(a).x}
          y1={at(a).y}
          x2={at(b).x}
          y2={at(b).y}
        />
      ))}
    </g>
  );
}

export function LampMap({ start, lit, leg, raids, hideout, selected, route, onPick }: LampMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const frame = useMemo(
    () => frameOf(route ? [...route, ...raids] : [start, ...lit, ...raids], CLOSEST_VIEW),
    [route, start, lit, raids]
  );
  const pickRef = useRef<(x: number, y: number, unitsPerPixel: number) => void>(() => undefined);
  useEffect(() => {
    pickRef.current = (x, y, unitsPerPixel) => {
      if (!onPick) return;
      let nearest: number | null = null;
      let reach = LAMP_REACH_PX * unitsPerPixel;
      for (const node of lit) {
        const away = Math.hypot(at(node).x - x, at(node).y - y);
        if (away >= reach) continue;
        reach = away;
        nearest = node;
      }
      if (nearest !== null) onPick(nearest);
    };
  }, [lit, onPick]);
  useMapView(svgRef, frame, pickRef);

  return (
    <svg ref={svgRef} className="lamp-map" data-lamplit role="img" aria-label={map.label(lit.size)}>
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffd894" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#ffb85c" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <CityGround />
      <CityRoads />
      <CityStops />
      {leg && <Trail from={leg.from} to={lit} ticket={leg.ticket} />}
      {ALL_NODE_IDS.map((node) => (
        <g key={node} className="lamp" data-lit={lit.has(node)} transform={`translate(${at(node).x} ${at(node).y})`}>
          <circle
            className="lamp-glow"
            r={30}
            fill="url(#lamp-glow)"
            style={{ '--flicker': `${(node * 37) % 50}` } as CSSProperties}
          />
          <circle className="lamp-flame" r={5.6} />
        </g>
      ))}
      {route && (
        <polyline
          className="lamp-route"
          pathLength={1}
          points={route.map((node) => `${at(node).x},${at(node).y}`).join(' ')}
        />
      )}
      {LANDMARKS.map((id) => {
        const { x, y } = at(id);
        const last = id === start;
        return (
          <text key={id} className="lamp-name" data-start={last} x={x} y={y - 15}>
            {nodeDisplayName(id, 'classic')}
          </text>
        );
      })}
      <g className="lamp-start" transform={`translate(${at(start).x} ${at(start).y})`}>
        <circle r={12} />
        <text y={27}>{map.lastSeen}</text>
      </g>
      {raids.map((node) => {
        const stops = stopsBetween(node, hideout);
        if (stops === 0) return null;
        return (
          <g
            key={node}
            className="lamp-raid"
            data-heat={Math.min(4, stops)}
            transform={`translate(${at(node).x} ${at(node).y})`}
          >
            <circle className="lamp-ping" r={14} />
            <circle r={14} />
            <text>{stops}</text>
          </g>
        );
      })}
      {selected !== null && (
        <g className="lamp-selected" transform={`translate(${at(selected).x} ${at(selected).y})`}>
          <circle r={17} />
          <path d="M-25 0H-12M12 0H25M0 -25V-12M0 12V25" />
          {!LANDMARKS.includes(selected) && <text y={-29}>{nodeDisplayName(selected, 'classic')}</text>}
        </g>
      )}
      {route && (
        <g className="lamp-found" transform={`translate(${at(hideout).x} ${at(hideout).y})`}>
          <circle r={13} />
          <path d="M-5 -5L5 5M5 -5L-5 5" />
        </g>
      )}
    </svg>
  );
}
