import { type CSSProperties, memo } from 'react';
import { at } from '../board/geometry';
import { characterPerson } from '../core/cast';
import { stopLabel } from '../core/chase-story';
import { getTheme } from '../core/theme-registry';
import { ALL_NODE_IDS } from '../game/london-coords';
import type { Reader } from '../i18n/facts';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { IconLabel } from './icons';
import { mapPill } from './map-switch';
import { useNarrowViewport } from './use-viewport';

const {
  places,
  table: { map: t },
} = wording();

const GUTTER_SPREAD_S = 1.1;

interface SuspectLampsProps {
  possible: ReadonlySet<number> | null;
  /** Lamps to gutter out rather than fade, with their place in the order from 0 to 1. */
  dying?: ReadonlyMap<number, number>;
}

/** A red lamp at every stop the suspect could be at. Drawn dark elsewhere, so lamps fade as they go out. */
export const SuspectLamps = memo(function SuspectLamps({ possible, dying }: SuspectLampsProps) {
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
          data-guttering={dying?.has(node) && !possible?.has(node)}
          style={dying?.has(node) ? { animationDelay: `${(dying.get(node) ?? 0) * GUTTER_SPREAD_S}s` } : undefined}
          cx={at(node).x}
          cy={at(node).y}
          r={36}
          fill="url(#suspect-glow)"
        />
      ))}
    </g>
  );
});

export function SuspectSearch({ possible, reader }: { possible: ReadonlySet<number>; reader: Reader }) {
  const on = useRunnerStore((s) => s.heatmapEnabled);
  const setOn = useRunnerStore((s) => s.setHeatmapEnabled);
  const themeId = useGameStateStore((s) => s.theme);
  // On a phone a stop's whole name would push the pill under the moves button.
  const narrow = useNarrowViewport();
  const [only] = possible;
  const suspect = characterPerson(getTheme(themeId), 'culprit');
  const place = narrow ? places.number(only) : stopLabel(only, themeId);
  const found = possible.size === 1 ? place : t.couldBeAt(possible.size);
  return (
    <button
      type="button"
      className="suspect-search"
      style={on ? searchOn : mapPill}
      aria-pressed={on}
      title={t.whereIsHint(suspect, reader)}
      onClick={() => setOn(!on)}
    >
      <IconLabel icon="torch">{t.whereIs(suspect, reader)}</IconLabel>
      {on && <span style={answer}>{found}</span>}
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
