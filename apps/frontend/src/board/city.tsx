import './city.css';
import { memo } from 'react';
import { RIVER_PATH } from '../core/daily-case';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { at, has, smooth } from './geometry';

const THAMES = smooth(RIVER_PATH);
const ROADS = ['underground', 'bus', 'taxi'] as const;

/** London at night in board units. `numbered` draws it for play: ferries, and a number on every stop. */
export const City = memo(function City({ numbered = false }: { numbered?: boolean }) {
  return (
    <g className="city" data-numbered={numbered}>
      <path className="lamp-river" d={THAMES} />
      <path className="lamp-river-light" d={THAMES} />
      <path id="thames" d={THAMES} fill="none" />
      <text className="lamp-river-name">
        <textPath href="#thames" startOffset="21%">
          River Thames
        </textPath>
      </text>
      {(numbered ? (['river', ...ROADS] as const) : ROADS).map((kind) => (
        <path
          key={kind}
          className={`lamp-road lamp-road--${kind}`}
          d={ALL_EDGES.filter((edge) => edge.kind === kind)
            .map(({ a, b }) => `M${at(a).x} ${at(a).y}L${at(b).x} ${at(b).y}`)
            .join('')}
        />
      ))}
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
