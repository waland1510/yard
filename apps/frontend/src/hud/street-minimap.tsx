import './street-minimap.css';
import { GAME_GRAPH, type Player, type RoleType } from '@yard/shared-utils';
import { memo, type Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { at } from '../board/geometry';
import { lastSeen } from '../core/last-seen';
import { type BlockedStops, type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { characterFor, getTheme } from '../core/theme-registry';
import { whereabouts } from '../core/whereabouts';
import type { Connection } from '../game/connections';
import { ALL_NODE_IDS } from '../game/london-coords';
import { wording } from '../i18n/wording';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPins } from './squad-pins';
import { PLAYER_COLOR, TRANSPORT_CHIP } from './tokens';

export interface MinimapHandle {
  footstep(): void;
}

interface StreetMinimapProps {
  ref?: Ref<MinimapHandle>;
  currentNodeId: number;
  viewerRole: RoleType;
  players: readonly Player[];
  connections: readonly Connection[];
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
  secretArmed: boolean;
}

// North stays up. Compress long rides onto the rim without shrinking the neighbouring streets.
function neighbourhood(here: number) {
  const origin = at(here);
  const point = (node: number) => {
    const dx = at(node).x - origin.x;
    const dy = at(node).y - origin.y;
    const distance = Math.hypot(dx, dy);
    const scale = Math.min(0.68, 79 / Math.max(1, distance));
    const x = Math.round(dx * scale);
    const y = Math.round(dy * scale);
    return { x, y, local: distance <= 125, transform: `translate(${x} ${y})` };
  };
  const nearby = ALL_NODE_IDS.filter((node) => point(node).local);
  const local = new Set(nearby);
  const streets = nearby
    .flatMap((from) =>
      (GAME_GRAPH.get(from)?.taxi ?? []).flatMap((to) => {
        if (to < from && local.has(to)) return [];
        const start = point(from);
        const dx = at(to).x - origin.x;
        const dy = at(to).y - origin.y;
        return [`M${start.x} ${start.y}L${Math.round(dx * 0.68)} ${Math.round(dy * 0.68)}`];
      })
    )
    .join('');
  return { point, nearby, streets };
}

export const StreetMinimap = memo(function StreetMinimap({
  ref,
  currentNodeId,
  viewerRole,
  players,
  connections,
  tickets,
  blocked,
  secretArmed,
}: StreetMinimapProps) {
  const [walking, setWalking] = useState(false);
  const rest = useRef<number | undefined>(undefined);
  useImperativeHandle(
    ref,
    () => ({
      footstep() {
        setWalking(true);
        window.clearTimeout(rest.current);
        rest.current = window.setTimeout(() => setWalking(false), 850);
      },
    }),
    []
  );
  useEffect(() => () => window.clearTimeout(rest.current), []);
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const moves = useGameStateStore((s) => s.moves);
  const rules = useGameStateStore(selectRules);
  const searching = useRunnerStore((s) => s.heatmapEnabled);
  const toggle = useRunnerStore((s) => s.toggleSurface);
  const pins = useSquadPins(viewerRole, false);
  const { point, nearby, streets } = useMemo(() => neighbourhood(currentNodeId), [currentNodeId]);
  // No live fugitive coordinates in projections, labels, or distance tests.
  const sighting = useMemo(
    () => (viewerRole === 'culprit' ? null : lastSeen(moves, rules)),
    [moves, rules, viewerRole]
  );
  const possible = useMemo(
    () => (searching ? whereabouts(moves, players, rules) : null),
    [searching, moves, players, rules]
  );
  const detectives = players.filter((p) => p.role !== 'culprit' && p.role !== viewerRole && point(p.position).local);
  const routes = connections.filter(
    (c) => tickets[moveTicketKind(c.kind, secretArmed)] > 0 && !blocked.has(c.targetNodeId)
  );
  const { map, pills, briefing } = wording().table;
  const description = [
    map.youAreHere({ node: currentNodeId, theme: theme.id }),
    sighting && map.lastSeenAt(sighting.roundsAgo, { node: sighting.node, theme: theme.id }),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <button
      type="button"
      className="street-minimap"
      data-theme={theme.id}
      data-walking={walking}
      aria-label={pills.toMap}
      aria-description={description}
      title={description}
      onClick={() => {
        if (document.pointerLockElement) document.exitPointerLock();
        toggle();
      }}
    >
      <svg viewBox="-100 -100 200 200" aria-hidden="true">
        <circle r="94" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="1 8.84" />
        {theme.id === 'barbie' && (
          <path
            d="M-60 -66l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3Z M52 42l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z"
            fill="white"
          />
        )}
        <circle r="87" className="mini-ring" />
        <circle r="52" className="mini-ring" strokeDasharray="3 5" />
        <path className="mini-ring" d="M-87 0H87 M0 -87V87" />
        <path d={streets} className="mini-streets" />
        {nearby.map((node) => (
          <circle key={node} transform={point(node).transform} r="2.6" fill="currentColor" opacity=".48" />
        ))}
        {possible &&
          nearby
            .filter((node) => possible.has(node))
            .map((node) => <circle className="mini-possible" key={node} transform={point(node).transform} r="8" />)}
        {routes.map(({ kind, targetNodeId }, i) => {
          const { x, y } = point(targetNodeId);
          const parallel = routes.slice(0, i).some((c) => c.targetNodeId === targetNodeId);
          return (
            <g key={`${kind}-${targetNodeId}`} className="mini-route" stroke={TRANSPORT_CHIP[kind].color}>
              <path d={`M0 0L${x} ${y}`} strokeWidth="4" strokeDasharray={parallel ? '5 5' : undefined} />
              <circle
                cx={x}
                cy={y}
                r={parallel ? 8 : 5}
                strokeWidth="3"
                fill={parallel ? 'none' : 'var(--mini-road)'}
              />
            </g>
          );
        })}
        {detectives.map(({ role, position }) => (
          <g key={role} transform={point(position).transform}>
            <circle r="15" fill={PLAYER_COLOR[role]} stroke="white" strokeWidth="1.5" />
            <image
              x="-12"
              y="-12"
              width="24"
              height="24"
              href={characterFor(theme, role).image}
              preserveAspectRatio="xMidYMid slice"
              style={{ clipPath: 'circle(50%)', transformBox: 'fill-box' }}
            />
          </g>
        ))}
        {pins?.map(({ role, node }) => (
          <g key={role} transform={point(node).transform}>
            <path
              className="mini-pin"
              d="M0 0l-7 -12a8 8 0 1 1 14 0Z"
              fill={PLAYER_COLOR[role]}
              stroke="white"
              strokeWidth="2"
            />
          </g>
        ))}
        <circle r="23" className="mini-beacon" fill="currentColor" opacity=".24" />
        <circle r="17" fill="var(--mini-road)" stroke="currentColor" strokeWidth="3" />
        <text y="5" textAnchor="middle" fill="white" fontSize="16" fontWeight="800">
          {currentNodeId}
        </text>
        {sighting && (
          <g className="mini-sighting" transform={point(sighting.node).transform}>
            <circle
              r={sighting.node === currentNodeId ? 23 : 14}
              strokeDasharray={sighting.roundsAgo ? '5 3' : undefined}
              fill="none"
              stroke="#ff7167"
              strokeWidth="4"
            />
          </g>
        )}
        <path d="M0 -99l7 15 -7 -4 -7 4Z" fill="currentColor" />
      </svg>
      {sighting && (
        <span className="mini-report">
          {briefing.lastSeen} <b>#{sighting.node}</b>
        </span>
      )}
      <svg className="mini-expand" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 10V5h5m4 0h5v5m0 4v5h-5m-4 0H5v-5" stroke="currentColor" strokeWidth="2" fill="none" />
      </svg>
    </button>
  );
});
