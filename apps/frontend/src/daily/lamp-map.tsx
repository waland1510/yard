import './lamp-map.css';
import { GAME_GRAPH } from '@yard/shared-utils';
import { type CSSProperties, memo, useEffect, useMemo, useRef } from 'react';
import { LANDMARKS, RIVER_PATH, stopsBetween, type Ticket } from '../core/daily-case';
import { getNode, nodeDisplayName } from '../core/map-data';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { type MapView, useMapView } from './use-map-view';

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

const LAMP_REACH_PX = 30;
const CLOSEST_VIEW = 480;
const at = (node: number) => getNode(node) ?? { x: 0, y: 0 };
const has = (node: number, kind: 'bus' | 'underground') => (GAME_GRAPH.get(node)?.[kind]?.length ?? 0) > 0;

/** A smooth line through points: Catmull-Rom, written as the cubic curves SVG understands. */
function smooth(points: readonly (readonly [number, number])[]): string {
  const p = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  return points.slice(1).reduce((path, end, i) => {
    const [before, from, after] = [p(i - 1), p(i), p(i + 2)];
    const c1 = [from[0] + (end[0] - before[0]) / 6, from[1] + (end[1] - before[1]) / 6];
    const c2 = [end[0] - (after[0] - from[0]) / 6, end[1] - (after[1] - from[1]) / 6];
    return `${path} C ${c1} ${c2} ${end}`;
  }, `M ${points[0]}`);
}

const THAMES = smooth(RIVER_PATH);

const City = memo(function City() {
  return (
    <g>
      <path className="lamp-river" d={THAMES} />
      <path className="lamp-river-light" d={THAMES} />
      <path id="thames" d={THAMES} fill="none" />
      <text className="lamp-river-name">
        <textPath href="#thames" startOffset="21%">
          River Thames
        </textPath>
      </text>
      {(['underground', 'bus', 'taxi'] as const).map((kind) => (
        <path
          key={kind}
          className={`lamp-road lamp-road--${kind}`}
          d={ALL_EDGES.filter((edge) => edge.kind === kind)
            .map(({ a, b }) => `M${at(a).x} ${at(a).y}L${at(b).x} ${at(b).y}`)
            .join('')}
        />
      ))}
      {ALL_NODE_IDS.map((node) => {
        const { x, y } = at(node);
        return (
          <g key={node} transform={`translate(${x} ${y})`}>
            {has(node, 'underground') && <circle className="lamp-station" r={9.5} />}
            {has(node, 'bus') && <circle className="lamp-busstop" r={6.4} />}
            <circle className="lamp-stop" r={3.6} />
          </g>
        );
      })}
    </g>
  );
});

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

function frameOf(nodes: Iterable<number>): MapView {
  const points = [...nodes].map(at);
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    width: Math.max(CLOSEST_VIEW, right - left + 130),
    height: Math.max(CLOSEST_VIEW, bottom - top + 130),
  };
}

export function LampMap({ start, lit, leg, raids, hideout, selected, route, onPick }: LampMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const frame = useMemo(
    () => frameOf(route ? [...route, ...raids] : [start, ...lit, ...raids]),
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
    <svg ref={svgRef} className="lamp-map" role="img" aria-label={`Map of London with ${lit.size} lamps lit`}>
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffd894" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#ffb85c" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <City />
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
            {nodeDisplayName(id)}
          </text>
        );
      })}
      <g className="lamp-start" transform={`translate(${at(start).x} ${at(start).y})`}>
        <circle r={12} />
        <text y={27}>Last seen</text>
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
          {!LANDMARKS.includes(selected) && <text y={-29}>{nodeDisplayName(selected)}</text>}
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
