// Every move available from the current stop as a list of native buttons — the keyboard
// path to the same moves the 3D vehicles and map markers offer. `M` opens it and focuses
// the first playable move; arrows walk the list, Enter plays, Escape leaves.

import { useEffect, useId, useMemo, useRef } from 'react';
import { nodeDisplayName } from '../core/map-data';
import { type BlockedStops, type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { characterFor, getTheme } from '../core/theme-registry';
import type { Connection, TransportKind } from '../game/connections';
import { useGameStateStore } from '../stores/game-state-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { GuardBadge } from './guard-badge';
import { Icon, ticketIcon } from './icons';
import { COLOR, FONT, RADIUS, SHADOW, TAP, TRANSPORT_CHIP } from './tokens';
import { isNarrowViewport, useNarrowViewport } from './use-viewport';
import './destination-list.css';

interface DestinationListProps {
  connections: readonly Connection[];
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
  secretArmed?: boolean;
  /** False while it is someone else's turn; moves stay listed but cannot be played. */
  canMove: boolean;
  surface: 'fpv' | 'map';
  touch: boolean;
  onPick: (connection: Connection) => void;
  onHighlight?: (connection: Connection | null) => void;
}

const KIND_ORDER: readonly TransportKind[] = ['taxi', 'bus', 'underground', 'river'];

const MOVE_SELECTOR = 'button[data-move]:not(:disabled)';

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable="true"]');
}

/** Called after validation for every way to board, including vehicles and map markers. */
export function foldMobileMoves() {
  const runner = useRunnerStore.getState();
  const surface = selectActiveSurface(runner);
  if (runner.movesPanel[surface] && (runner.deviceType === 'phone' || isNarrowViewport())) {
    runner.setMovesPanel(surface, false);
  }
}

export function DestinationList({
  connections,
  tickets,
  blocked,
  secretArmed = false,
  canMove,
  surface,
  touch,
  onPick,
  onHighlight,
}: DestinationListProps) {
  const narrow = useNarrowViewport();
  const themeId = useGameStateStore((s) => s.theme);
  const theme = getTheme(themeId);
  const chosenOpen = useRunnerStore((s) => s.movesPanel[surface]);
  const setMovesPanel = useRunnerStore((s) => s.setMovesPanel);
  const onPhone = useRunnerStore((s) => s.deviceType === 'phone');
  const open = chosenOpen ?? (surface === 'map' && !narrow && !onPhone);
  const onStreet = surface === 'fpv';
  const iconOnly = narrow && !open;
  const listId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const focusFirstOnOpen = useRef(false);

  const sorted = useMemo(
    () =>
      [...connections].sort(
        (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.targetNodeId - b.targetNodeId
      ),
    [connections]
  );

  useEffect(() => {
    if (sorted.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'm' || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target) || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      if (open) {
        const first = listRef.current?.querySelector<HTMLButtonElement>(MOVE_SELECTOR);
        (first ?? toggleRef.current)?.focus();
      } else {
        focusFirstOnOpen.current = true;
        setMovesPanel(surface, true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setMovesPanel, sorted.length, surface]);

  useEffect(() => {
    if (!open || !focusFirstOnOpen.current) return;
    focusFirstOnOpen.current = false;
    const first = listRef.current?.querySelector<HTMLButtonElement>(MOVE_SELECTOR);
    (first ?? toggleRef.current)?.focus();
  }, [open]);

  useEffect(() => () => onHighlight?.(null), [onHighlight, connections, open, canMove, tickets, secretArmed]);

  const onListKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(MOVE_SELECTOR));
    if (items.length === 0) return;
    e.preventDefault();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    items[(at + step + items.length) % items.length].focus();
  };

  if (sorted.length === 0) return null;

  const playable = sorted.filter(
    ({ kind, targetNodeId }) => tickets[moveTicketKind(kind, secretArmed)] > 0 && !blocked.has(targetNodeId)
  ).length;

  return (
    <nav
      className={onStreet && !open ? 'hud-destinations hud-quiet' : 'hud-destinations'}
      aria-label="Available moves"
      data-surface={surface}
      data-open={open}
      style={onStreet ? undefined : panel}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.preventDefault();
        setMovesPanel(surface, false);
        toggleRef.current?.focus();
      }}
    >
      <button
        ref={toggleRef}
        type="button"
        style={iconOnly ? { ...header, padding: '0 10px', gap: 6 } : header}
        aria-label={iconOnly ? `Moves: ${playable}` : undefined}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setMovesPanel(surface, !open)}
      >
        {iconOnly ? <Icon name="stops" size={18} /> : <span>Moves</span>}
        <span style={headerCount}>{playable}</span>
        {!touch && !iconOnly && <kbd style={kbd}>M</kbd>}
        {!iconOnly && (
          <span style={{ ...chevron, marginLeft: touch || narrow ? 'auto' : undefined }}>
            <Icon name={open ? 'chevronDown' : 'chevronRight'} size={12} />
          </span>
        )}
      </button>
      {open && (
        <>
          {!canMove && <div style={waiting}>Not your turn — moves unlock when it is.</div>}
          <ul id={listId} ref={listRef} className="hud-scroll" style={list} onKeyDown={onListKeyDown}>
            {sorted.map((c) => {
              const ticketKind = moveTicketKind(c.kind, secretArmed);
              const remaining = tickets[ticketKind];
              const noTicket = remaining <= 0;
              const guard = blocked.get(c.targetNodeId);
              const guardName = guard && characterFor(theme, guard).name;
              const tone = TRANSPORT_CHIP[c.kind];
              const transport = theme.transportation[c.kind];
              const ticketName = theme.transportation[ticketKind];
              const name = nodeDisplayName(c.targetNodeId, themeId);
              return (
                <li key={`${c.kind}-${c.targetNodeId}`}>
                  <button
                    type="button"
                    data-move
                    className="hud-move"
                    style={{ ...item, opacity: noTicket && !guard ? 0.6 : 1 }}
                    disabled={!canMove || noTicket || guard !== undefined}
                    onClick={() => onPick(c)}
                    onFocus={() => onHighlight?.(c)}
                    onBlur={() => onHighlight?.(null)}
                    onMouseEnter={() => onHighlight?.(c)}
                    onMouseLeave={(event) => {
                      if (event.currentTarget !== document.activeElement) onHighlight?.(null);
                    }}
                    aria-label={
                      guardName
                        ? `${transport} to ${name}, stop ${c.targetNodeId} — blocked, ${guardName} is standing there`
                        : noTicket
                          ? `${transport} to ${name}, stop ${c.targetNodeId} — no ${ticketName} ticket`
                          : `${transport} to ${name}, stop ${c.targetNodeId} — ${remaining} ${ticketName} ticket${remaining === 1 ? '' : 's'} left`
                    }
                  >
                    <span style={{ color: tone.color, opacity: guard && 0.5 }}>
                      <Icon name={ticketIcon(c.kind, themeId)} size={24} />
                    </span>
                    <span style={itemBody}>
                      <span style={{ ...itemName, opacity: guard && 0.5 }}>
                        <span style={itemTitle}>{name}</span>
                        <span style={itemId}>#{c.targetNodeId}</span>
                      </span>
                      {guardName ? (
                        <span style={itemGuard}>{guardName} is there</span>
                      ) : (
                        <span style={{ ...itemMeta, color: tone.color }}>{theme.transportationShort[c.kind]}</span>
                      )}
                    </span>
                    {guard ? (
                      <GuardBadge role={guard} theme={theme} />
                    ) : (
                      <span style={{ ...itemCount, color: noTicket ? COLOR.redTint : COLOR.fg2 }}>
                        {noTicket ? 'no ticket' : `×${remaining}`}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </nav>
  );
}

const panel: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  background: COLOR.panel,
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.card,
  boxShadow: SHADOW.dock,
  color: COLOR.fg,
  fontFamily: FONT.ui,
  overflow: 'hidden',
};

const header: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  minHeight: TAP,
  padding: '0 12px',
  background: 'transparent',
  border: 0,
  color: COLOR.fg,
  cursor: 'pointer',
  font: `700 12.5px ${FONT.ui}`,
  letterSpacing: '.06em',
  textTransform: 'uppercase',
  transform: 'none',
  flexShrink: 0,
};

const headerCount: React.CSSProperties = {
  font: `600 11px ${FONT.mono}`,
  color: COLOR.gold,
  background: 'rgba(232,182,76,.14)',
  borderRadius: RADIUS.pill,
  padding: '1px 7px',
  letterSpacing: 0,
};

const kbd: React.CSSProperties = {
  marginLeft: 'auto',
  font: `600 10px ${FONT.mono}`,
  color: COLOR.fg2,
  border: `1px solid ${COLOR.hairline}`,
  borderRadius: RADIUS.tag,
  padding: '1px 6px',
  letterSpacing: 0,
};

const chevron: React.CSSProperties = {
  color: COLOR.fg2,
};

const waiting: React.CSSProperties = {
  padding: '0 12px 8px',
  font: `500 11.5px ${FONT.ui}`,
  color: COLOR.fg2,
};

const list: React.CSSProperties = {
  listStyle: 'none',
  overflowY: 'auto',
  padding: '0 6px 6px',
  borderTop: `1px solid ${COLOR.hairline}`,
};

const item: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  width: '100%',
  minHeight: TAP,
  padding: '6px 8px',
  marginTop: 4,
  background: 'transparent',
  border: 0,
  borderRadius: RADIUS.control,
  color: COLOR.fg,
  cursor: 'pointer',
  textAlign: 'left',
  fontFamily: FONT.ui,
  transform: 'none',
};

const itemBody: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  flex: 1,
  lineHeight: 1.25,
};

const itemName: React.CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  font: `600 13px ${FONT.ui}`,
  whiteSpace: 'nowrap',
};

const itemTitle: React.CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

const itemId: React.CSSProperties = {
  flexShrink: 0,
  marginLeft: 6,
  font: `500 11px ${FONT.mono}`,
  color: COLOR.fg2,
};

const itemMeta: React.CSSProperties = {
  font: `600 10px ${FONT.mono}`,
  letterSpacing: '.06em',
  textTransform: 'uppercase',
};

const itemGuard: React.CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  font: `500 11.5px ${FONT.ui}`,
  color: COLOR.redTint,
};

const itemCount: React.CSSProperties = {
  font: `600 11px ${FONT.mono}`,
  flexShrink: 0,
};
