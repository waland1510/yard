import './night-map.css';
import type { Player, RoleType } from '@yard/shared-utils';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { CasePins, CaseThread } from '../board/case-string';
import { CityGround, CityLife, CityRoads, CityStops } from '../board/city';
import { at, frameOf } from '../board/geometry';
import { RouteGlow, RouteLights } from '../board/route-lights';
import { nameSpot } from '../board/stop-names';
import { Traffic } from '../board/traffic';
import { useMapView } from '../board/use-map-view';
import { stopLabel } from '../core/chase-story';
import { lastSeen } from '../core/last-seen';
import { isRevealRound, LANDMARK_NAMES, nodeDisplayName } from '../core/map-data';
import { type BlockedStops, type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { sightings } from '../core/sightings';
import { characterFor, getTheme, type ThemeName } from '../core/theme-registry';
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
import { WorldTrail } from './world-trail';

interface NightMapProps {
  currentNodeId: number;
  connections: readonly Connection[];
  interactive: boolean;
  viewerRole: RoleType | null;
  players: readonly Player[];
  culpritMoveCount: number;
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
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
// Wider than this, a phone draws the stop numbers too small to read.
const PHONE_WIDEST = 850;
const MAX_TEXT_SCALE = 1.7;
/** Widest first, so a stop served by several shows them all. */
const ROUTE_ORDER: readonly TransportKind[] = ['underground', 'river', 'bus', 'taxi'];
const NAMED_STOPS = Object.entries(LANDMARK_NAMES).map(([id, name]) => ({ name, spot: nameSpot(Number(id)) }));

const MOTTO: Record<ThemeName, string> = {
  classic: 'by night',
  'harry-potter': 'for wizards only',
  barbie: 'by dreamlight',
};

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
  blocked,
  secretArmed,
  isReplay,
  hidden = false,
  googleFailed,
  onConnectionClick,
}: NightMapProps) {
  const theme = getTheme(useGameStateStore((s) => s.theme));
  const moves = useGameStateStore((s) => s.moves);
  const rules = useGameStateStore(selectRules);
  const playing = useGameStateStore((s) => s.status === 'active');
  const searching = useRunnerStore((s) => s.heatmapEnabled);
  const onPhone = useRunnerStore((s) => s.deviceType === 'phone');
  const closeUp = useNarrowViewport() || onPhone;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const routes = ROUTE_ORDER.flatMap((kind) => connections.filter((conn) => conn.kind === kind)).map((conn) => ({
    conn,
    ticket: moveTicketKind(conn.kind, secretArmed),
    open: interactive && tickets[moveTicketKind(conn.kind, secretArmed)] > 0 && !blocked.has(conn.targetNodeId),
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
  const surfaced = useMemo(() => sightings(moves, culpritMoveCount, rules), [moves, culpritMoveCount, rules]);
  const closing = useNetClosing(lit, moves, rules, hidden);
  const pins = useSquadPins(viewerRole, isReplay);
  const placing = useSquadPinStore((s) => s.placing) && pins !== null;

  const targets = connections.map(({ targetNodeId }) => targetNodeId).join();
  const frame = useMemo(() => {
    // The whole board is unreadable on a phone, so start with the stops in reach.
    if (!closeUp || isReplay) return WHOLE_BOARD;
    const inReach = targets.split(',').filter(Boolean).map(Number);
    const near = [currentNodeId, ...inReach];
    const whole = frameOf([...near, ...(lit ?? []), ...(seen ? [seen.node] : [])], PHONE_CLOSEST);
    return whole.width <= PHONE_WIDEST ? whole : frameOf(near, PHONE_CLOSEST);
  }, [closeUp, isReplay, currentNodeId, targets, lit, seen]);

  const [pointedAt, setPointedAt] = useState<number | null>(null);
  const openRoutes = routes.flatMap(({ conn, open }) => (open ? [{ kind: conn.kind, to: conn.targetNodeId }] : []));
  const aimedAt = placing ? undefined : stops.find(({ node }) => node === pointedAt)?.best?.conn;
  const street = pointedAt !== null && !LANDMARK_NAMES[pointedAt] ? pointedAt : null;
  const pointed = aimedAt ? { kind: aimedAt.kind, to: aimedAt.targetNodeId } : null;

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
        .filter(
          ({ node, best, away }) => (best || (interactive && blocked.has(node))) && away < TAP_REACH_PX * unitsPerPixel
        )
        .sort((a, b) => a.away - b.away)[0];
      const taken = near?.best ?? near?.ways[0];
      if (taken) onConnectionClick(taken.conn);
    };
  });
  useMapView(svgRef, frame, tapRef, surfaceRef, stageRef);

  const shown = visiblePlayers(players, viewerRole, culpritMoveCount, rules);
  const culprit = shown.find(({ role }) => role === 'culprit');
  return (
    <>
      <div
        ref={surfaceRef}
        className="night-map"
        data-theme={theme.id}
        data-searching={lit !== null}
        data-placing={placing}
        data-asleep={hidden}
      >
        <div className="night-frame">
          <div ref={stageRef} className="map-stage">
            <svg className="lamp-map" aria-hidden="true">
              <CityGround motto={MOTTO[theme.id]} wheelTurns />
              <SuspectLamps possible={lit} dying={closing?.over ? undefined : closing?.dying} />
              <CityRoads numbered />
              {!isReplay && <WorldTrail moves={moves} theme={theme.id} />}
              <RouteGlow from={currentNodeId} pointed={pointed} />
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
              <CaseThread seen={surfaced} />
            </svg>
            <div className="map-overlay">
              <CityLife />
              <Traffic view={frame} small={closeUp} />
              <RouteLights from={currentNodeId} open={openRoutes} pointed={pointed} />
            </div>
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
              <CityStops numbered />
              {lit && <EscapeTrails moves={moves} players={players} />}
              <NetRing closing={closing} />
              {NAMED_STOPS.map(({ name, spot: [x, y] }) => (
                <text key={name} className="night-name" x={x} y={y}>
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
                <g
                  key={node}
                  className="night-stop"
                  data-open={best !== undefined}
                  data-blocked={blocked.has(node)}
                  style={place(node)}
                  onPointerEnter={() => setPointedAt(node)}
                  onPointerLeave={() => setPointedAt((now) => (now === node ? null : now))}
                >
                  <title>
                    {[
                      stopLabel(node, theme.id),
                      ...ways.map(({ conn, ticket }) =>
                        blocked.has(node)
                          ? `${theme.transportation[conn.kind]}, blocked`
                          : tickets[ticket] > 0
                            ? `${theme.transportation[conn.kind]}, ${tickets[ticket] - 1} left after`
                            : `${theme.transportation[conn.kind]}, no ticket`
                      ),
                    ].join('\n')}
                  </title>
                  {best && <circle className="lamp-glow" r={40} fill="url(#night-glow)" />}
                  <circle className="night-disc" r={14} />
                  <text className="city-number">{node}</text>
                  {blocked.has(node) && (
                    <g className="night-no-entry" transform="translate(-13 12)">
                      <circle r={8} />
                      <rect x={-5} y={-1.6} width={10} height={3.2} rx={0.8} />
                    </g>
                  )}
                </g>
              ))}
              {street !== null && (
                <text className="night-name" x={nameSpot(street)[0]} y={nameSpot(street)[1]}>
                  {nodeDisplayName(street, theme.id)}
                </text>
              )}
              <g className="night-here" style={place(currentNodeId)}>
                <circle className="night-here-ring" r={19} />
                <circle className="night-disc" r={14} />
                <text className="city-number">{currentNodeId}</text>
              </g>
              <CasePins seen={surfaced} untagged={seen ? (surfaced.at(-1)?.round ?? null) : null} />
              {culprit && isRevealRound(culpritMoveCount, rules) && (
                <circle key={culpritMoveCount} className="night-ping" r={18} style={place(culprit.position)} />
              )}
              {shown.map(({ role, position }) => (
                <g key={role} className="night-player" style={place(position)}>
                  <title>{`${characterFor(theme, role).name}, ${stopLabel(position, theme.id)}`}</title>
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
      </div>
      <NetCaption closing={closing} lit={lit} />
      <MapCorner>
        {possible && possible.size > 0 && (
          <SuspectSearch name={characterFor(theme, 'culprit').name} possible={possible} />
        )}
        {pins && <PinButton />}
      </MapCorner>
      <MapLegend note={googleFailed ? 'Google Maps isn’t loading, so this is the night map' : undefined} />
    </>
  );
}
