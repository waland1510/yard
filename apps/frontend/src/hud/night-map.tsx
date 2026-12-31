import './night-map.css';
import type { Player, RoleType } from '@yard/shared-utils';
import { type CSSProperties, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CasePins, CaseThread } from '../board/case-string';
import { CityGround, CityLife, CityRoads, CityStops } from '../board/city';
import { at, frameOf } from '../board/geometry';
import { RouteGlow, RouteLights } from '../board/route-lights';
import { nameSpot } from '../board/stop-names';
import { Traffic } from '../board/traffic';
import { useMapView } from '../board/use-map-view';
import { personOnBoard, typedNames } from '../core/cast';
import { lastSeen, type Sighting } from '../core/last-seen';
import { isRevealRound, LANDMARK_NAMES, landmarkNames, nodeDisplayName } from '../core/map-data';
import { type BlockedStops, type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { rideOf } from '../core/ride';
import { sightings } from '../core/sightings';
import { characterFor, getTheme, type ThemeName } from '../core/theme-registry';
import { whereabouts } from '../core/whereabouts';
import { type Connection, getConnections, type TransportKind } from '../game/connections';
import { ALL_NODE_IDS } from '../game/london-coords';
import { wording } from '../i18n/wording';
import { selectPlaying, selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { MapLegend } from './map-legend';
import { MapCorner } from './map-switch';
import { EscapeTrails, LastSeenMarker, NetCaption, NetRing, useNetClosing } from './net-closing';
import { NightRoad, OnwardRoads, OnwardStops, SPOT_RADIUS, StopSpots } from './onward-roads';
import { usePlayerCard } from './player-card';
import { SearchForecast } from './search-forecast';
import { NightPins, PinButton, pinStop, useSquadPins } from './squad-pins';
import { SuspectLamps, SuspectSearch } from './suspect-lamps';
import { PLAYER_COLOR } from './tokens';
import { useNarrowViewport, useTouchPrimary } from './use-viewport';
import { visiblePlayers } from './visible-players';
import { WorldTrail } from './world-trail';

interface NightMapProps {
  currentNodeId: number;
  connections: readonly Connection[];
  interactive: boolean;
  touchTour?: boolean;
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

const { map: t, rides } = wording().table;

const widestFirst = (roads: readonly Connection[]) =>
  ROUTE_ORDER.flatMap((kind) => roads.filter((road) => road.kind === kind));

function stopNear(x: number, y: number, reach: number): number | null {
  const away = (node: number) => Math.hypot(at(node).x - x, at(node).y - y);
  const nearest = ALL_NODE_IDS.reduce((a, b) => (away(b) < away(a) ? b : a));
  return away(nearest) < reach ? nearest : null;
}

const place = (node: number): CSSProperties => ({ transform: `translate(${at(node).x}px, ${at(node).y}px)` });

const LandmarkNames = memo(function LandmarkNames({ theme }: { theme: ThemeName }) {
  return Object.entries(landmarkNames(theme)).map(([id, name]) => {
    const [x, y] = nameSpot(Number(id), theme);
    return (
      <text key={id} className="night-name" x={x} y={y}>
        {name}
      </text>
    );
  });
});

/** During the tour the camera follows the clues. In play it stays close to the available routes. */
function useNightFrame(
  currentNodeId: number,
  connections: readonly Connection[],
  mode: 'tour' | 'near' | 'whole',
  lit: ReadonlySet<number> | null,
  seen: Sighting | null
) {
  const targets = connections.map(({ targetNodeId }) => targetNodeId).join();
  return useMemo(() => {
    // Glide from Piccadilly to the public clues, including the outermost lamps.
    if (mode === 'tour') return frameOf(lit ?? [currentNodeId], PHONE_CLOSEST);
    // The whole board is unreadable on a phone, so start with the stops in reach.
    if (mode === 'whole') return WHOLE_BOARD;
    const inReach = targets.split(',').filter(Boolean).map(Number);
    const near = [currentNodeId, ...inReach];
    const whole = frameOf([...near, ...(lit ?? []), ...(seen ? [seen.node] : [])], PHONE_CLOSEST);
    return whole.width <= PHONE_WIDEST ? whole : frameOf(near, PHONE_CLOSEST);
  }, [mode, currentNodeId, targets, lit, seen]);
}

/** The strategic map without Google, by choice or because it can't be had: the daily case's London, drawn for play. */
export function NightMap({
  currentNodeId,
  connections,
  interactive,
  touchTour = false,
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
  const playing = useGameStateStore(selectPlaying);
  const over = useGameStateStore((s) => s.status === 'finished') && !isReplay;
  const searching = useRunnerStore((s) => s.heatmapEnabled);
  const onPhone = useRunnerStore((s) => s.deviceType === 'phone');
  const closeUp = useNarrowViewport() || onPhone;
  const touch = useTouchPrimary();
  const names = typedNames(players);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const routes = widestFirst(connections).map((conn) => ({
    conn,
    open: interactive && tickets[moveTicketKind(conn.kind, secretArmed)] > 0 && !blocked.has(conn.targetNodeId),
  }));
  const stops = [...new Set(routes.map(({ conn }) => conn.targetNodeId))].map((node) => {
    const ways = routes.filter(({ conn }) => conn.targetNodeId === node);
    return { node, ways, best: ways.filter(({ open }) => open).at(-1) };
  });

  const inTheChase = playing && !isReplay && viewerRole !== null;
  const reader = viewerRole === 'culprit' ? 'fugitive' : 'squad';
  const possible = useMemo(
    () => (inTheChase ? whereabouts(moves, players, rules) : null),
    [inTheChase, moves, players, rules]
  );
  const lit = searching && possible?.size ? possible : null;
  const seen = useMemo(() => (lit ? lastSeen(moves, rules) : null), [lit, moves, rules]);
  const surfaced = useMemo(() => sightings(moves, culpritMoveCount, rules), [moves, culpritMoveCount, rules]);
  const closing = useNetClosing(lit, moves, rules, hidden);
  const pins = useSquadPins(viewerRole, isReplay);
  const placing = useSquadPinStore((s) => s.placing) && pins !== null;

  const framing = touchTour ? 'tour' : closeUp && !isReplay ? 'near' : 'whole';
  const frame = useNightFrame(currentNodeId, connections, framing, lit, seen);

  const [pointedAt, setPointedAt] = useState<number | null>(null);
  const [kept, setKept] = useState<number | null>(null);
  const [stoodAt, setStoodAt] = useState(currentNodeId);
  if (stoodAt !== currentNodeId) {
    setStoodAt(currentNodeId);
    setPointedAt(null);
    setKept(null);
  }
  const point = useCallback(
    (node: number, over: boolean) => setPointedAt((now) => (over ? node : now === node ? null : now)),
    []
  );
  const lookingAt = placing ? null : (pointedAt ?? kept);
  const ferries = viewerRole === 'culprit';
  const onward = useMemo(
    () => (lookingAt === null ? null : { from: lookingAt, roads: widestFirst(getConnections(lookingAt, ferries)) }),
    [lookingAt, ferries]
  );
  const openRoutes = routes.flatMap(({ conn, open }) => (open ? [{ kind: conn.kind, to: conn.targetNodeId }] : []));
  const aimedAt = stops.find(({ node }) => node === lookingAt)?.best?.conn;
  const named = pointedAt ?? lookingAt;
  const street = named !== null && !LANDMARK_NAMES[named] ? named : null;
  const pointed = aimedAt ? { kind: aimedAt.kind, to: aimedAt.targetNodeId } : null;

  const shown = visiblePlayers(players, viewerRole, moves, rules, over);
  const { preview, pin, leave, card } = usePlayerCard(shown, !placing && !isReplay && !hidden);
  // The panning surface captures the pointer. Wait for its tap verdict so drags still pan.
  const portrait = useRef<{ role: RoleType; clientX: number; clientY: number } | null>(null);
  const tapRef = useRef<(x: number, y: number, unitsPerPixel: number) => void>(() => undefined);
  const holdRef = useRef<(x: number, y: number, unitsPerPixel: number) => boolean>(() => false);
  useEffect(() => {
    tapRef.current = (x, y, unitsPerPixel) => {
      if (portrait.current && !placing) {
        pin(portrait.current.role, portrait.current);
        return;
      }
      const node = stopNear(x, y, TAP_REACH_PX * unitsPerPixel);
      if (placing) {
        if (node !== null) pinStop(node);
        return;
      }
      const stop = stops.find((other) => other.node === node);
      const taken = stop?.best ?? (interactive && stop && blocked.has(stop.node) ? stop.ways[0] : undefined);
      if (taken) onConnectionClick(taken.conn);
      else setKept((now) => (now === node ? null : node));
    };
    holdRef.current = (x, y, unitsPerPixel) => {
      const node = placing || portrait.current ? null : stopNear(x, y, TAP_REACH_PX * unitsPerPixel);
      if (node !== null) setKept(node);
      return node !== null;
    };
  });
  useMapView(svgRef, frame, tapRef, surfaceRef, stageRef, holdRef);

  const culprit = shown.find(({ role }) => role === 'culprit');
  return (
    <>
      <div
        ref={surfaceRef}
        onPointerDownCapture={() => {
          portrait.current = null;
        }}
        className="night-map"
        data-theme={theme.id}
        data-searching={lit !== null}
        data-placing={placing}
        data-onward={onward !== null}
        data-asleep={hidden}
      >
        <div className="night-frame">
          <div ref={stageRef} className="map-stage">
            <svg className="lamp-map" aria-hidden="true">
              <CityGround theme={theme.id} wheelTurns />
              <SuspectLamps possible={lit} dying={closing?.over ? undefined : closing?.dying} />
              <CityRoads numbered />
              {!isReplay && <WorldTrail moves={moves} theme={theme.id} />}
              <RouteGlow from={currentNodeId} pointed={pointed} />
              {routes.map(({ conn, open }) => (
                <NightRoad
                  key={`${conn.kind}-${conn.targetNodeId}`}
                  kind={conn.kind}
                  from={currentNodeId}
                  to={conn.targetNodeId}
                  open={open}
                  pointed={conn === aimedAt}
                />
              ))}
              {onward && <OnwardRoads key={onward.from} {...onward} />}
              <CaseThread seen={surfaced} theme={theme.id} />
            </svg>
            <div className="map-overlay">
              <CityLife />
              <Traffic view={frame} small={closeUp} />
              <RouteLights from={currentNodeId} open={openRoutes} pointed={pointed} />
            </div>
            <svg ref={svgRef} className="lamp-map" aria-label={t.label(theme.id)}>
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
              <LandmarkNames theme={theme.id} />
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
              <StopSpots onPoint={point} />
              {stops.map(({ node, ways, best }) => (
                <g
                  key={node}
                  className="night-stop"
                  data-open={best !== undefined}
                  data-blocked={blocked.has(node)}
                  style={place(node)}
                  onPointerEnter={() => point(node, true)}
                  onPointerLeave={() => point(node, false)}
                >
                  <title>
                    {rides.tooltip(
                      { node, theme: theme.id },
                      ways.map(({ conn }) => rideOf(conn, { tickets, blocked, names, secretArmed }, theme))
                    )}
                  </title>
                  {best && <circle className="lamp-glow" r={40} fill="url(#night-glow)" />}
                  <circle className="stop-spot" r={SPOT_RADIUS} />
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
              {onward && <OnwardStops key={onward.from} {...onward} />}
              {street !== null && (
                <text className="night-name" x={at(street).x} y={at(street).y + 29}>
                  {nodeDisplayName(street, theme.id)}
                </text>
              )}
              <g className="night-here" style={place(currentNodeId)}>
                <circle className="night-here-ring" r={19} />
                <circle className="night-disc" r={14} />
                <text className="city-number">{currentNodeId}</text>
              </g>
              <CasePins seen={surfaced} theme={theme.id} untagged={seen ? (surfaced.at(-1)?.round ?? null) : null} />
              {culprit && isRevealRound(culpritMoveCount, rules) && (
                <circle key={culpritMoveCount} className="night-ping" r={18} style={place(culprit.position)} />
              )}
              {shown.map(({ role, position }) => (
                <g key={role} className="night-player" style={place(position)}>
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
                    {!isReplay && !placing && (
                      <foreignObject x={-16} y={-16} width={32} height={32}>
                        <button
                          type="button"
                          onPointerDownCapture={({ clientX, clientY }) => {
                            portrait.current = { role, clientX, clientY };
                          }}
                          onPointerEnter={(event) => {
                            if (event.pointerType !== 'touch' && !event.buttons) preview(role, event);
                          }}
                          onPointerLeave={leave}
                          onBlur={leave}
                          onClick={(event) => {
                            const box = event.currentTarget.getBoundingClientRect();
                            pin(role, { clientX: box.right, clientY: box.top });
                          }}
                        >
                          <span className="visually-hidden">
                            {t.piece(personOnBoard(role, shown, theme), { node: position, theme: theme.id })}
                          </span>
                        </button>
                      </foreignObject>
                    )}
                  </g>
                </g>
              ))}
              <NightPins pins={pins} players={players} />
            </svg>
          </div>
        </div>
      </div>
      {card}
      {touchTour ? (
        <div className="tour-search">
          {possible && possible.size > 0 && <SuspectSearch possible={possible} reader={reader} />}
        </div>
      ) : (
        <>
          <NetCaption closing={closing} lit={lit} reader={reader} />
          <MapCorner>
            {possible && possible.size > 0 && <SuspectSearch possible={possible} reader={reader} />}
            {lit && reader === 'fugitive' && interactive && (
              <SearchForecast
                possible={lit}
                players={players}
                connections={connections}
                tickets={tickets}
                blocked={blocked}
              />
            )}
            {pins && <PinButton />}
          </MapCorner>
          <MapLegend tip={touch ? t.roadsOnTouch : t.roadsOn} note={googleFailed ? t.googleFailed : undefined} />
        </>
      )}
    </>
  );
}
