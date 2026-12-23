import type { RoleType } from '@yard/shared-utils';
import { type CSSProperties, useState } from 'react';
import { characterFor, type Theme } from '../core/theme-registry';
import './no-entry.css';
import { PLAYER_COLOR } from './tokens';

/** The detective standing in the way, with a no-entry sign. */
export function GuardBadge({ role, theme }: { role: RoleType; theme: Theme }) {
  const { name, image } = characterFor(theme, role);
  const [faceless, setFaceless] = useState(false);
  return (
    <span className="hud-guard" style={{ '--guard': PLAYER_COLOR[role] } as CSSProperties} aria-hidden="true">
      {faceless ? name.charAt(0) : <img src={image} alt="" onError={() => setFaceless(true)} />}
      <span className="no-entry" />
    </span>
  );
}
