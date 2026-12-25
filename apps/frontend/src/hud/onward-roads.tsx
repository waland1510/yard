import './onward-roads.css';
import { memo } from 'react';
import { at } from '../board/geometry';
import type { Connection, TransportKind } from '../game/connections';
import { ALL_NODE_IDS } from '../game/london-coords';

/** Stops stand 50 board units apart or more, so neighbours never fight over the pointer. */
export const SPOT_RADIUS = 24;

interface RoadProps {
  kind: TransportKind;
  from: number;
  to: number;
  open: boolean;
  pointed?: boolean;
}

export function NightRoad({ kind, from, to, open, pointed = false }: RoadProps) {
  return (
    <line
      className={`night-route night-route--${kind}`}
      data-open={open}
      data-pointed={pointed}
      x1={at(from).x}
      y1={at(from).y}
      x2={at(to).x}
      y2={at(to).y}
    />
  );
}

interface OnwardProps {
  from: number;
  roads: readonly Connection[];
}

/** Every road on from the stop the player is looking at, wherever they stand themselves. */
export function OnwardRoads({ from, roads }: OnwardProps) {
  return (
    <g className="onward onward-roads">
      {roads.map(({ kind, targetNodeId }) => (
        <NightRoad key={`${kind}-${targetNodeId}`} kind={kind} from={from} to={targetNodeId} open />
      ))}
    </g>
  );
}

export function OnwardStops({ from, roads }: OnwardProps) {
  const ends = new Set(roads.map(({ targetNodeId }) => targetNodeId));
  return (
    <g className="onward">
      <circle className="onward-from" cx={at(from).x} cy={at(from).y} r={21} />
      {[...ends].map((node) => (
        <circle key={node} className="onward-end" data-stop={node} cx={at(node).x} cy={at(node).y} r={17} />
      ))}
    </g>
  );
}

/** Something to point at on every stop, in reach or not. */
export const StopSpots = memo(function StopSpots({ onPoint }: { onPoint: (node: number, over: boolean) => void }) {
  return (
    <g>
      {ALL_NODE_IDS.map((node) => (
        <circle
          key={node}
          className="stop-spot"
          data-stop={node}
          cx={at(node).x}
          cy={at(node).y}
          r={SPOT_RADIUS}
          onPointerEnter={() => onPoint(node, true)}
          onPointerLeave={() => onPoint(node, false)}
        />
      ))}
    </g>
  );
});
