import type { ReactNode } from 'react';
import { useRunnerStore } from '../stores/runner-store';
import { Icon, IconLabel } from './icons';
import { useNarrowViewport } from './use-viewport';

const MAPS = {
  night: { icon: 'moon', name: 'Night map' },
  google: { icon: 'map', name: 'Google map' },
} as const;

/** The map's own controls, top right beneath the turn pills. */
export function MapCorner({ children }: { children: ReactNode }) {
  return <div style={useNarrowViewport() ? mapCornerNarrow : mapCorner}>{children}</div>;
}

export function MapSwitch({ to }: { to: keyof typeof MAPS }) {
  const narrow = useNarrowViewport();
  const setMapChoice = useRunnerStore((s) => s.setMapChoice);
  const { icon, name } = MAPS[to];
  return (
    <button
      type="button"
      style={mapPill}
      aria-label={name}
      title={`Switch to the ${name.toLowerCase().replace('google', 'Google')}`}
      onClick={() => setMapChoice(to)}
    >
      {narrow ? <Icon name={icon} /> : <IconLabel icon={icon}>{name}</IconLabel>}
    </button>
  );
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
  top: 112,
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
