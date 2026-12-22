import type { ReactNode } from 'react';
import { useNarrowViewport } from './use-viewport';

/** The map's own controls, top right beneath the turn pills. */
export function MapCorner({ children }: { children: ReactNode }) {
  return <div style={useNarrowViewport() ? mapCornerNarrow : mapCorner}>{children}</div>;
}

const mapCorner: React.CSSProperties = {
  position: 'fixed',
  top: 62,
  right: 16,
  zIndex: 5,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: 8,
};

// Phone: the centred turn/reveal pills span the top row, so this column starts beneath them.
const mapCornerNarrow: React.CSSProperties = {
  ...mapCorner,
  top: 124,
  gap: 14,
};

export const mapPill: React.CSSProperties = {
  padding: '8px 14px',
  background: '#2b2e36',
  border: 0,
  borderRadius: 999,
  color: '#fff',
  fontFamily: 'var(--font-ui)',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.3px',
  cursor: 'pointer',
  boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
};
