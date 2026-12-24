import './hud.css';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { Icon, ticketIcon } from './icons';
import { useCornerWidth } from './system-bar';
import { TRANSPORT_CHIP } from './tokens';

interface HudProps {
  nodeId: number;
  nodeName: string;
  tickets: { taxi: number; bus: number; underground: number };
  /** The mouse is free, so say how to look around again. */
  showLookHint: boolean;
}

const t = wording().table.street;
const TICKET_KINDS = ['taxi', 'bus', 'underground'] as const;

/** Where you stand in the street and what you can still spend. */
export function Hud({ nodeId, nodeName, tickets, showLookHint }: HudProps) {
  const themeId = useGameStateStore((s) => s.theme);
  const cornerWidth = useCornerWidth();
  const theme = getTheme(themeId);

  return (
    <>
      <div
        className="street-strip hud-glass hud-quiet"
        style={{ '--corner': `calc${cornerWidth}` } as React.CSSProperties}
      >
        <p className="street-place" title={t.here}>
          <Icon name="place" size={17} />
          <strong>{nodeName}</strong>
          <small>{wording().places.number(nodeId)}</small>
        </p>
        <ul aria-label={t.tickets}>
          {TICKET_KINDS.map((kind) => (
            <li
              key={kind}
              data-empty={tickets[kind] <= 0}
              style={{ color: TRANSPORT_CHIP[kind].color }}
              title={theme.transportation[kind]}
            >
              <Icon name={ticketIcon(kind, themeId)} size={26} />
              <span className="visually-hidden">{theme.transportation[kind]}: </span>
              <b>{tickets[kind]}</b>
            </li>
          ))}
        </ul>
      </div>
      {showLookHint && <p className="street-hint hud-glass">{t.lookHint}</p>}
    </>
  );
}
