import { getTheme } from '../core/theme-registry';
import type { TransportKind } from '../game/connections';
import { useGameStateStore } from '../stores/game-state-store';
import { boardDash, KIND_COLOR } from './map-edges';
import { useNarrowViewport } from './use-viewport';

const KIND_ICON: Record<TransportKind, string> = {
  taxi: '🚖',
  bus: '🚌',
  underground: 'Ⓤ',
  river: '⛴️',
};

const LEGEND_KINDS: readonly TransportKind[] = ['taxi', 'bus', 'underground', 'river'];

interface MapLegendProps {
  note?: string;
  /** Start folded away behind this label, for a map whose stops run beneath the legend. */
  foldedAs?: string;
}

export function MapLegend({ note, foldedAs }: MapLegendProps) {
  const narrow = useNarrowViewport();
  const transportLabels = getTheme(useGameStateStore((s) => s.theme)).transportation;
  const box = narrow ? legendBoxNarrow : legendBox;
  const key = (
    <>
      {LEGEND_KINDS.map((k) => (
        <div key={k} style={legendRow}>
          <span
            style={{
              ...legendSwatch,
              background: boardDash(k) ? 'transparent' : KIND_COLOR[k],
              borderTop: boardDash(k) ? `3px dashed ${KIND_COLOR[k]}` : 'none',
            }}
          />
          <span style={{ fontSize: 12 }}>{KIND_ICON[k]}</span>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>{transportLabels[k]}</span>
        </div>
      ))}
      {note && <div style={legendHint}>{note}</div>}
    </>
  );
  if (foldedAs) {
    return (
      <details style={narrow ? legendFoldNarrow : legendFold}>
        <summary style={legendSummary}>{foldedAs}</summary>
        <div style={legendFolded}>{key}</div>
      </details>
    );
  }
  return (
    <div style={box}>
      <div style={legendTitle}>Transport</div>
      {key}
    </div>
  );
}

const legendBox: React.CSSProperties = {
  position: 'fixed',
  right: 16,
  bottom: 64,
  zIndex: 5,
  padding: '10px 12px',
  background: '#17191e',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
  color: '#fff',
  fontFamily: 'var(--font-ui)',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
  pointerEvents: 'none',
};

// Phone: clears the Secret / Double pills, which share the bottom row at this width.
const legendBoxNarrow: React.CSSProperties = {
  ...legendBox,
  bottom: 116,
};

const legendTitle: React.CSSProperties = {
  fontSize: 9,
  letterSpacing: 1.5,
  color: 'rgba(255,255,255,0.5)',
  textTransform: 'uppercase',
  fontWeight: 700,
};

const legendRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

const legendSwatch: React.CSSProperties = {
  width: 18,
  height: 4,
  borderRadius: 2,
};

const legendHint: React.CSSProperties = {
  marginTop: 6,
  paddingTop: 6,
  borderTop: '1px solid rgba(255,255,255,0.12)',
  fontSize: 9,
  letterSpacing: 0.4,
  color: 'rgba(255,255,255,0.5)',
  fontStyle: 'italic',
  maxWidth: 160,
  lineHeight: 1.4,
};

const legendSummary: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
};

const legendFolded: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  marginTop: 10,
};

const legendFold: React.CSSProperties = {
  ...legendBox,
  display: 'block',
  pointerEvents: 'auto',
};

/** Clears both rows of Mr. X's special-move buttons. */
const legendFoldNarrow: React.CSSProperties = {
  ...legendBoxNarrow,
  display: 'block',
  pointerEvents: 'auto',
  bottom: 170,
};
