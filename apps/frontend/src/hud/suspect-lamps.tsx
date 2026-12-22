import { type CSSProperties, memo } from 'react';
import { at } from '../board/geometry';
import { nodeDisplayName } from '../core/map-data';
import { ALL_NODE_IDS } from '../game/london-coords';
import { useRunnerStore } from '../stores/runner-store';
import { mapPill } from './map-switch';

/** A red lamp at every stop the suspect could be at. Drawn dark elsewhere, so lamps fade as they go out. */
export const SuspectLamps = memo(function SuspectLamps({ possible }: { possible: ReadonlySet<number> | null }) {
  return (
    <g className="suspect-lamps">
      <defs>
        <radialGradient id="suspect-glow">
          <stop offset="0" stopColor="#ff5a6e" stopOpacity="1" />
          <stop offset="0.45" stopColor="#ff2e55" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff2e55" stopOpacity="0" />
        </radialGradient>
      </defs>
      {ALL_NODE_IDS.map((node) => (
        <circle
          key={node}
          className="suspect-lamp"
          data-lit={possible?.has(node) ?? false}
          cx={at(node).x}
          cy={at(node).y}
          r={36}
          fill="url(#suspect-glow)"
        />
      ))}
    </g>
  );
});

export function SuspectSearch({ name, possible }: { name: string; possible: ReadonlySet<number> }) {
  const on = useRunnerStore((s) => s.heatmapEnabled);
  const setOn = useRunnerStore((s) => s.setHeatmapEnabled);
  const [only] = possible;
  const found = possible.size === 1 ? nodeDisplayName(only) : `${possible.size} stops`;
  return (
    <button
      type="button"
      style={on ? searchOn : mapPill}
      aria-pressed={on}
      title={`Light every stop ${name} could be at`}
      onClick={() => setOn(!on)}
    >
      🔦 Where is {name}?{on && <span style={answer}>{found}</span>}
    </button>
  );
}

const searchOn: CSSProperties = {
  ...mapPill,
  background: '#c22a45',
};

const answer: CSSProperties = {
  marginLeft: 8,
  paddingLeft: 8,
  borderLeft: '1px solid rgba(255,255,255,0.35)',
};
