import { getTheme } from '../core/theme-registry';
import type { TransportKind } from '../game/connections';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { Icon, ticketIcon } from './icons';
import { boardDash, KIND_COLOR } from './map-edges';
import { useNarrowViewport } from './use-viewport';

const t = wording().table.map;
const LEGEND_KINDS: readonly TransportKind[] = ['taxi', 'bus', 'underground', 'river'];

/** What each line on the map means. It starts folded, because the stops run beneath it. */
export function MapLegend({ tip, note }: { tip?: string; note?: string }) {
  const narrow = useNarrowViewport();
  const themeId = useGameStateStore((s) => s.theme);
  const transportLabels = getTheme(themeId).transportation;
  return (
    <details style={narrow ? legendBoxNarrow : legendBox}>
      <summary style={legendSummary}>{t.key}</summary>
      <div style={legendRows}>
        {LEGEND_KINDS.map((k) => (
          <div key={k} style={legendRow}>
            <span
              style={{
                ...legendSwatch,
                background: boardDash(k) ? 'transparent' : KIND_COLOR[k],
                borderTop: boardDash(k) ? `3px dashed ${KIND_COLOR[k]}` : 'none',
              }}
            />
            <Icon name={ticketIcon(k, themeId)} size={18} />
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>{transportLabels[k]}</span>
          </div>
        ))}
        {tip && <div style={legendTip}>{tip}</div>}
        {note && <div style={legendHint}>{note}</div>}
      </div>
    </details>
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
  boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
};

/** Clears both rows of Mr. X's special-move buttons. */
const legendBoxNarrow: React.CSSProperties = {
  ...legendBox,
  bottom: 170,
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

const legendTip: React.CSSProperties = {
  maxWidth: 170,
  fontSize: 11,
  lineHeight: 1.4,
  color: 'rgba(255,255,255,0.85)',
};

const legendSummary: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
};

const legendRows: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  marginTop: 10,
};
