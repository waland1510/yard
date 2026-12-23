import './night-map.css';
import type { Player, RoleType } from '@yard/shared-utils';
import { type CSSProperties, useEffect, useMemo, useRef } from 'react';
import { City } from '../board/city';
import { at, frameOf } from '../board/geometry';
import { useMapView } from '../board/use-map-view';
import { lastSeen } from '../core/last-seen';
import {
  BUCKINGHAM_PALACE,
  CHINATOWN,
  COVENT_GARDEN,
  isRevealRound,
  LANDMARK_NAMES,
  nodeDisplayName,
} from '../core/map-data';
import { type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { characterFor, getTheme } from '../core/theme-registry';
import { whereabouts } from '../core/whereabouts';
import type { Connection, TransportKind } from '../game/connections';
import { ALL_NODE_IDS } from '../game/london-coords';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { MapLegend } from './map-legend';
import { MapCorner } from './map-switch';
import { EscapeTrails, LastSeenMarker, NetCaption, NetRing, useNetClosing } from './net-closing';
import { NightPins, PinButton, pinStop, useSquadPins } from './squad-pins';
import { SuspectLamps, SuspectSearch } from './suspect-lamps';
import { PLAYER_COLOR } from './tokens';
import { useNarrowViewport } from './use-viewport';
import { visiblePlayers } from './visible-players';

interface NightMapProps {
  currentNodeId: number;
  connections: readonly Connection[];
  interactive: boolean;
  viewerRole: RoleType | null;
  players: readonly Player[];
  culpritMoveCount: number;
  tickets: MoveTicketInventory;
  secretArmed: boolean;
  isReplay: boolean;
  hidden?: boolean;
  /** Here because there was no choice, rather than by the player's own. */
  googleFailed: boolean;
  onConnectionClick: (conn: Connection) => void;
}

const TAP_REACH_PX = 30;
const WHOLE_BOARD = frameOf(ALL_NODE_IDS, 0);
const PHONE_CLOSEST = 330;
const PROPOSAL_CLOSEST = 480;
const MAX_TEXT_SCALE = 1.7;
/** Widest first, so a stop served by several shows them all. */
const ROUTE_ORDER: readonly TransportKind[] = ['underground', 'river', 'bus', 'taxi'];
const NAMED_STOPS = Object.entries(LANDMARK_NAMES).map(([id, name]) => ({ id: Number(id), name }));

/** Stops whose neighbour, or whoever stands there, would run into their name. */
const NAMED_ABOVE: ReadonlySet<number> = new Set([COVENT_GARDEN, BUCKINGHAM_PALACE]);

const place = (node: number): CSSProperties => ({ transform: `translate(${at(node).x}px, ${at(node).y}px)` });

/** The strategic map without Google, by choice or because it can't be had: the daily case's London, drawn for play. */
export function NightMap({
  currentNodeId,
  connections,
  interactive,
  viewerRole,
  players,
  culpritMoveCount,
  tickets,
  secretArmed,
  isReplay,
  hidden = false,
  googleFailed,
  onConnectionClick,
}: NightMapProps) {
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const aiProposal = useGameStateStore((s) => s.aiProposal);
  const moves = useGameStateStore((s) => s.moves);
  const rules = useGameStateStore(selectRules);
  const playing = useGameStateStore((s) => s.status === 'active');
  const searching = useRunnerStore((s) => s.heatmapEnabled);
  const onPhone = useRunnerStore((s) => s.deviceType === 'phone');
  const closeUp = useNarrowViewport() || onPhone;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const routes = ROUTE_ORDER.flatMap((kind) => connections.filter((conn) => conn.kind === kind)).map((conn) => ({
    conn,
    ticket: moveTicketKind(conn.kind, secretArmed),
    open: interactive && tickets[moveTicketKind(conn.kind, secretArmed)] > 0,
  }));
  const stops = [...new Set(routes.map(({ conn }) => conn.targetNodeId))].map((node) => {
    const ways = routes.filter(({ conn }) => conn.targetNodeId === node);
    return { node, ways, best: ways.filter(({ open }) => open).at(-1) };
  });

  const hunting = playing && !isReplay && viewerRole !== null && viewerRole !== 'culprit';
  const possible = useMemo(
    () => (hunting ? whereabouts(moves, players, rules) : null),
    [hunting, moves, players, rules]
  );
  const lit = searching && possible?.size ? possible : null;
  const seen = useMemo(() => (lit ? lastSeen(moves, rules) : null), [lit, moves, rules]);
  const closing = useNetClosing(lit, moves, rules, hidden);
  const pins = useSquadPins(viewerRole, isReplay);
  const placing = useSquadPinStore((s) => s.placing) && pins !== null;

  const targets = connections.map(({ targetNodeId }) => targetNodeId).join();
  const proposer = players.find(({ role }) => role === aiProposal?.role)?.position;
  const frame = useMemo(() => {
    if (aiProposal && proposer) {
      return frameOf([proposer, ...aiProposal.options.map(({ move }) => move.position)], PROPOSAL_CLOSEST);
    }
    // The whole board is unreadable on a phone, so start with the stops in reach.
    if (!closeUp || isReplay) return WHOLE_BOARD;
    const inReach = targets.split(',').filter(Boolean).map(Number);
    return frameOf([currentNodeId, ...inReach, ...(lit ?? []), ...(seen ? [seen.node] : [])], PHONE_CLOSEST);
  }, [aiProposal, proposer, closeUp, isReplay, currentNodeId, targets, lit, seen]);

  const tapRef = useRef<(x: number, y: number, unitsPerPixel: number) => void>(() => undefined);
  useEffect(() => {
    tapRef.current = (x, y, unitsPerPixel) => {
      if (placing) {
        const away = (node: number) => Math.hypot(at(node).x - x, at(node).y - y);
        const nearest = ALL_NODE_IDS.reduce((a, b) => (away(b) < away(a) ? b : a));
        if (away(nearest) < TAP_REACH_PX * unitsPerPixel) pinStop(nearest);
        return;
      }
      const near = stops
        .map((stop) => ({ ...stop, away: Math.hypot(at(stop.node).x - x, at(stop.node).y - y) }))
        .filter(({ best, away }) => best && away < TAP_REACH_PX * unitsPerPixel)
        .sort((a, b) => a.away - b.away)[0];
      if (near?.best) onConnectionClick(near.best.conn);
    };
  });
  useMapView(svgRef, frame, tapRef, surfaceRef);

  const shown = visiblePlayers(players, viewerRole, culpritMoveCount, rules);
  const culprit = shown.find(({ role }) => role === 'culprit');
  return (
    <>
      <div ref={surfaceRef} className="night-map" data-searching={lit !== null} data-placing={placing}>
        <div className="night-frame">
          <svg ref={svgRef} className="lamp-map" role="img" aria-label="Map of London at night">
            <defs>
              <radialGradient id="night-glow">
                <stop offset="0" stopColor="#ffd894" stopOpacity="0.95" />
                <stop offset="0.4" stopColor="#ffb85c" stopOpacity="0.4" />
                <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="last-seen-glow">
                <stop offset="0.16" stopColor="#fff3d6" stopOpacity="0.05" />
                <stop offset="0.36" stopColor="#fff3d6" stopOpacity="0.75" />
                <stop offset="0.6" stopColor="#ffe2a8" stopOpacity="0.25" />
                <stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
              </radialGradient>
              <clipPath id="night-face">
                <circle r={13} />
              </clipPath>
            </defs>
            <SuspectLamps possible={lit} dying={closing?.over ? undefined : closing?.dying} />
            <City numbered />
            {lit && <EscapeTrails moves={moves} players={players} />}
            <NetRing closing={closing} />
            {routes.map(({ conn, open }) => (
              <line
                key={`${conn.kind}-${conn.targetNodeId}`}
                className={`night-route night-route--${conn.kind}`}
                data-open={open}
                x1={at(currentNodeId).x}
                y1={at(currentNodeId).y}
                x2={at(conn.targetNodeId).x}
                y2={at(conn.targetNodeId).y}
              />
            ))}
            {NAMED_STOPS.map(({ id, name }) => (
              <text
                key={id}
                className="night-name"
                x={at(id).x - (id === CHINATOWN ? 28 : 0)}
                y={at(id).y + (NAMED_ABOVE.has(id) ? -20 : 29)}
              >
                {name}
              </text>
            ))}
            {seen && (
              <LastSeenMarker
                sighting={seen}
                room={{
                  inReach: new Set([currentNodeId, ...stops.map(({ node }) => node)]),
                  standing: shown.map(({ position }) => position),
                  view: frame,
                }}
                textScale={closeUp ? Math.min(MAX_TEXT_SCALE, frame.width / PHONE_CLOSEST) : 1}
              />
            )}
            {stops.map(({ node, ways, best }) => (
              <g key={node} className="night-stop" data-open={best !== undefined} style={place(node)}>
                <title>
                  {[
                    nodeDisplayName(node),
                    ...ways.map(({ conn, ticket }) =>
                      tickets[ticket] > 0
                        ? `${theme.transportation[conn.kind]}, ${tickets[ticket] - 1} left after`
                        : `${theme.transportation[conn.kind]}, no ticket`
                    ),
                  ].join('\n')}
                </title>
                {best && <circle className="lamp-glow" r={40} fill="url(#night-glow)" />}
                <circle className="night-disc" r={14} />
                <text className="city-number">{node}</text>
              </g>
            ))}
            <g className="night-here" style={place(currentNodeId)}>
              <circle className="night-here-ring" r={19} />
              <circle className="night-disc" r={14} />
              <text className="city-number">{currentNodeId}</text>
            </g>
            {aiProposal?.options.map(({ source, move }) => (
              <g key={source} className="night-proposal" data-source={source} style={place(move.position)}>
                <circle r={24} />
              </g>
            ))}
            {culprit && isRevealRound(culpritMoveCount, rules) && (
              <circle key={culpritMoveCount} className="night-ping" r={18} style={place(culprit.position)} />
            )}
            {shown.map(({ role, position }) => (
              <g key={role} className="night-player" style={place(position)}>
                <title>{`${characterFor(theme, role).name}, ${nodeDisplayName(position)}`}</title>
                <g transform="translate(15 -17)">
                  <circle r={16} fill={PLAYER_COLOR[role]} />
                  <image
                    href={characterFor(theme, role).image}
                    x={-13}
                    y={-13}
                    width={26}
                    height={26}
                    clipPath="url(#night-face)"
                    preserveAspectRatio="xMidYMid slice"
                  />
                </g>
              </g>
            ))}
            <NightPins pins={pins} players={players} />
          </svg>
        </div>
      </div>
      <NetCaption closing={closing} lit={lit} name={characterFor(theme, 'culprit').name} />
      <MapCorner>
        {possible && possible.size > 0 && (
          <SuspectSearch name={characterFor(theme, 'culprit').name} possible={possible} />
        )}
        {pins && <PinButton />}
      </MapCorner>
      <MapLegend
        foldedAs="Map key"
        note={googleFailed ? 'Google Maps isn’t loading, so this is the night map' : undefined}
      />
    </>
  );
}
