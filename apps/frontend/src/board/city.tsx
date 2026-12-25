import './city.css';
import { type ComponentType, lazy, memo, Suspense } from 'react';
import type { ThemeName } from '../core/theme-registry';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { wording } from '../i18n/wording';
import { at, has } from './geometry';
import { BareRiver } from './river';

const { mottoes } = wording().table.map;

const ROADS = ['underground', 'bus', 'taxi'] as const;
const FERRIES_TOO = ['river', ...ROADS] as const;
const Scenery = lazy<ComponentType<GroundProps>>(() => import('./scenery').catch(() => ({ default: BareRiver })));
const Life = lazy<ComponentType>(() =>
  import('./scenery').then(({ CityLife }) => ({ default: CityLife })).catch(() => ({ default: () => null }))
);

interface GroundProps {
  theme: ThemeName;
  motto: string;
  wheelTurns?: boolean;
}

/** The drawn sheet everything else lies on. Lamps belong between this and the roads. */
export const CityGround = memo(function CityGround({
  theme = 'classic',
  motto = mottoes[theme],
  wheelTurns,
}: Partial<GroundProps>) {
  return (
    <Suspense fallback={<BareRiver theme={theme} />}>
      <Scenery theme={theme} motto={motto} wheelTurns={wheelTurns} />
    </Suspense>
  );
});

export const CityLife = memo(function CityLife() {
  return (
    <Suspense fallback={null}>
      <Life />
    </Suspense>
  );
});

export const CityRoads = memo(function CityRoads({ numbered = false }: { numbered?: boolean }) {
  return (
    <g className="city" data-numbered={numbered}>
      {(numbered ? FERRIES_TOO : ROADS).map((kind) => (
        <path
          key={kind}
          className={`lamp-road lamp-road--${kind}`}
          d={ALL_EDGES.filter((edge) => edge.kind === kind)
            .map(({ a, b }) => `M${at(a).x} ${at(a).y}L${at(b).x} ${at(b).y}`)
            .join('')}
        />
      ))}
    </g>
  );
});

export const CityStops = memo(function CityStops({ numbered = false }: { numbered?: boolean }) {
  return (
    <g className="city-stops">
      {ALL_NODE_IDS.map((node) =>
        numbered ? <NumberedStop key={node} node={node} /> : <Stop key={node} node={node} />
      )}
    </g>
  );
});

function Stop({ node }: { node: number }) {
  const { x, y } = at(node);
  return (
    <g transform={`translate(${x} ${y})`}>
      {has(node, 'underground') && <circle className="lamp-station" r={9.5} />}
      {has(node, 'bus') && <circle className="lamp-busstop" r={6.4} />}
      <circle className="lamp-stop" r={3.6} />
    </g>
  );
}

function NumberedStop({ node }: { node: number }) {
  const { x, y } = at(node);
  return (
    <g transform={`translate(${x} ${y})`}>
      {has(node, 'underground') && <circle className="lamp-station" r={16.5} />}
      {has(node, 'bus') && <circle className="lamp-busstop" r={13.6} />}
      <circle className="city-stop" data-pier={has(node, 'river')} r={11} />
      <text className="city-number">{node}</text>
    </g>
  );
}
