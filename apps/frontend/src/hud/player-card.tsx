import './player-card.css';
import type { Player, RoleType } from '@yard/shared-utils';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { personOnBoard } from '../core/cast';
import { nodeDisplayName } from '../core/map-data';
import { moveTicketKind } from '../core/move-validator';
import { characterFor, getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { Icon, type TicketIconKind, ticketIcon } from './icons';
import { PLAYER_COLOR, TRANSPORT_CHIP } from './tokens';

interface Selection {
  role: RoleType;
  x: number;
  y: number;
  pinned: boolean;
}

type Point = { clientX: number; clientY: number };

function anchor(role: RoleType, point: Point, pinned: boolean): Selection {
  return {
    role,
    x: point.clientX > window.innerWidth - 332 ? point.clientX - 320 : point.clientX + 24,
    y: point.clientY,
    pinned,
  };
}

/** Keep only the role. Re-check visibility on every render, including while a card is pinned. */
export function usePlayerCard(shown: readonly Player[], enabled: boolean) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const player = enabled && selection ? shown.find((p) => p.role === selection.role) : undefined;
  const ref = useRef<HTMLDivElement>(null);
  const preview = useCallback((role: RoleType, point: Point) => {
    const next = anchor(role, point, false);
    setSelection((previous) => (previous?.pinned ? previous : next));
  }, []);
  const pin = useCallback((role: RoleType, point: Point) => setSelection(anchor(role, point, true)), []);
  const leave = useCallback(() => setSelection((previous) => (previous?.pinned ? previous : null)), []);
  const close = useCallback(() => setSelection(null), []);
  if (selection && !player) setSelection(null);

  useEffect(() => {
    if (!selection) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) close();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', key);
    };
  }, [selection, close]);

  const card =
    selection &&
    player &&
    createPortal(
      <div
        ref={ref}
        className="player-card"
        data-pinned={selection.pinned}
        style={
          { '--seat': PLAYER_COLOR[player.role], '--x': `${selection.x}px`, '--y': `${selection.y}px` } as CSSProperties
        }
      >
        <PlayerDetails player={player} shown={shown} />
        {selection.pinned && (
          <button type="button" aria-label={wording().table.map.close} onClick={close}>
            <Icon name="close" size={18} />
          </button>
        )}
      </div>,
      document.body
    );
  return { preview, pin, leave, card };
}

function PlayerDetails({ player, shown }: { player: Player; shown: readonly Player[] }) {
  const { role, position } = player;
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const mine = useRunnerStore((s) => s.myRole === role);
  const turn = useGameStateStore((s) => s.status === 'active' && s.currentTurn === role);
  const last = useGameStateStore((s) => s.moves.filter((move) => move.role === role).at(-1));
  const { seats, trail } = wording().table;
  const fares: [TicketIconKind, number][] = [
    ['taxi', player.taxiTickets],
    ['bus', player.busTickets],
    ['underground', player.undergroundTickets],
  ];
  if (role === 'culprit') fares.push(['secret', player.secretTickets ?? 0], ['double', player.doubleTickets ?? 0]);
  return (
    <>
      <header>
        <img src={characterFor(theme, role).image} alt="" />
        <div>
          <strong>{personOnBoard(role, shown, theme).name}</strong>
          <span>
            {nodeDisplayName(position, theme.id)} #{position}
          </span>
          <div className="player-flags">
            {mine && <b>{seats.you}</b>}
            {player.isAI && <b>{seats.ai}</b>}
            {turn && <b>{seats.turn}</b>}
          </div>
        </div>
      </header>
      <div className="player-fares">
        {fares.map(([kind, count]) => {
          const label = seats.tickets(theme.id, kind, count);
          return (
            <span
              key={kind}
              role="img"
              title={label}
              aria-label={label}
              data-low={count > 0 && count <= 2}
              data-empty={count <= 0}
              style={{ color: TRANSPORT_CHIP[kind].color }}
            >
              <Icon name={ticketIcon(kind, theme.id)} size={17} />
              {count}
            </span>
          );
        })}
      </div>
      {last && (
        <footer>
          {seats.lastTicket}
          <strong>{trail.paid(theme.id, moveTicketKind(last.type, last.secret), !!last.double)}</strong>
        </footer>
      )}
    </>
  );
}
