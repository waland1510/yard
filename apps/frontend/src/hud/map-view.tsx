// Google Maps 2D top-down view, styled black-and-white, with the entire Scotland
// Yard graph projected onto real London:
//   - All 200+ numbered node circles, always visible
//   - All transport edges drawn board-style (yellow taxi / green bus / red-dashed
//     underground / blue-dashed river), thick and zoom-scaled — see map-edges.ts
//   - Current player position highlighted with a thick orange ring
//   - Reachable destinations highlighted with their transport color, click to ride,
//     right-click for Street View
//   - Every detective and Mr. X (when revealed) shown at their current node with a
//     role-coloured avatar dot
//   - Full Street View overlay reachable via the top-right "Look around" button or
//     right-clicking any node
//
// Uses classic google.maps.Marker (not AdvancedMarkerElement) because inline
// `styles` array doesn't work with a mapId, and we need the desaturated base map.

import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import type { Player, RoleType } from '@yard/shared-utils';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { stopLabel } from '../core/chase-story';
import { lastSeen } from '../core/last-seen';
import { isRevealRound } from '../core/map-data';
import { type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { characterFor, getTheme } from '../core/theme-registry';
import { whereabouts } from '../core/whereabouts';
import type { Connection, TransportKind } from '../game/connections';
import { ALL_NODE_IDS, coordsForNode } from '../game/london-coords';
import { selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { dockWidth, GoogleLamps, GoogleLastSeen, useCoveredByRide } from './google-lamps';
import { useGooglePins } from './google-pins';
import { Icon, IconLabel } from './icons';
import { type BoardEdges, boardDash, drawEdge, KIND_COLOR, mountBoardEdges, stopServices } from './map-edges';
import { type EffectHandle, spawnPulse, spawnSpotlight, spawnTrailDot } from './map-effects';
import { MapLegend } from './map-legend';
import { MapCorner, mapPill } from './map-switch';
import { NetCaption, useNetClosing } from './net-closing';
import { PinButton, useSquadPins } from './squad-pins';
import { SuspectSearch } from './suspect-lamps';
import { SCREEN_MARGIN } from './tokens';
import { useNarrowViewport, useTouchPrimary } from './use-viewport';
import { visiblePlayers } from './visible-players';

export interface MapViewProps {
  currentNodeId: number;
  connections: readonly Connection[];
  interactive: boolean;
  isMyTurn: boolean;
  currentTurnRole: string;
  /** Self perspective — used to decide whether to show Mr. X's true position. */
  viewerRole: RoleType | null;
  /** All players in the game, used to render position dots. */
  players: readonly Player[];
  /** Move count for the culprit so we can reveal Mr. X when he surfaces. */
  culpritMoveCount: number;
  tickets: MoveTicketInventory;
  secretArmed: boolean;
  /** Post-game replay (#11). */
  isReplay?: boolean;
  onConnectionClick: (conn: Connection) => void;
  /** Google Maps is missing, refused us, or never arrived. */
  onUnavailable: () => void;
}

const HIGHLIGHT_WEIGHT: Record<TransportKind, number> = {
  taxi: 7,
  bus: 10,
  underground: 12,
  river: 10,
};

const ROLE_LABEL: Record<string, string> = {
  culprit: 'Mr. X',
  detective1: 'Detective 1',
  detective2: 'Detective 2',
  detective3: 'Detective 3',
  detective4: 'Detective 4',
  detective5: 'Detective 5',
};

const PROPOSAL_COLOR = { heuristic: '#e8b64c', jev: '#9a6fd8' } as const;
const PROPOSAL_LABEL = { heuristic: 'Heuristic', jev: 'Jev' } as const;

const ROLE_COLOR: Record<string, string> = {
  culprit: '#1a1a1a',
  detective1: '#5a8dde',
  detective2: '#f6c945',
  detective3: '#e25555',
  detective4: '#6cb8d6',
  detective5: '#a06bd8',
};

const ROLE_SHORT: Record<string, string> = {
  culprit: 'X',
  detective1: 'D1',
  detective2: 'D2',
  detective3: 'D3',
  detective4: 'D4',
  detective5: 'D5',
};

// Desaturated Google Maps style — gives the muted board-game feel while keeping
// streets, water, parks legible. POI clutter (restaurants, shops) is hidden so
// the eye focuses on the game graph overlay.
const BW_STYLES: google.maps.MapTypeStyle[] = [
  { stylers: [{ saturation: -100 }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.neighborhood', stylers: [{ visibility: 'off' }] },
];

const LOAD_PATIENCE_MS = 8000;
const TOP_HUD_CLEARANCE = 96;
const BOTTOM_HUD_CLEARANCE = 72;

const CLOSEST_SPAN = { lat: 0.02, lng: 0.04 };
const STOP_ROOM_PX = 22;
const CLOSE_UP_TOP_CLEARANCE = 285;

/** Frames these stops, or the whole board, in the viewport area not covered by the dock and HUD pills. */
function fitStops(map: google.maps.Map, stops: readonly number[] | null) {
  const bounds = new google.maps.LatLngBounds();
  for (const id of stops ?? ALL_NODE_IDS) bounds.extend(coordsForNode(id));
  const { clientWidth, clientHeight } = map.getDiv();
  if (stops) {
    const { lat, lng } = bounds.getCenter().toJSON();
    bounds.extend({ lat: lat - CLOSEST_SPAN.lat / 2, lng: lng - CLOSEST_SPAN.lng / 2 });
    bounds.extend({ lat: lat + CLOSEST_SPAN.lat / 2, lng: lng + CLOSEST_SPAN.lng / 2 });
    map.fitBounds(bounds, {
      left: Math.min(dockWidth() + SCREEN_MARGIN, clientWidth / 3) + STOP_ROOM_PX,
      right: STOP_ROOM_PX,
      top: Math.min(CLOSE_UP_TOP_CLEARANCE, clientHeight / 3) + STOP_ROOM_PX,
      bottom: Math.min(BOTTOM_HUD_CLEARANCE, clientHeight / 4) + STOP_ROOM_PX,
    });
    return;
  }
  map.fitBounds(bounds, {
    left: Math.min(dockWidth() + SCREEN_MARGIN * 2, clientWidth / 3),
    right: SCREEN_MARGIN,
    top: Math.min(TOP_HUD_CLEARANCE, clientHeight / 4),
    bottom: Math.min(BOTTOM_HUD_CLEARANCE, clientHeight / 4),
  });
}

/** Beside the stop's disc rather than on top of it. */
const portraitAt = (node: number) => {
  const { lat, lng } = coordsForNode(node);
  return { lat: lat + 0.0003, lng: lng + 0.0003 };
};

let mapsApiPromise: Promise<{
  maps: google.maps.MapsLibrary;
  streetView: google.maps.StreetViewLibrary;
}> | null = null;
function loadMapsApi(apiKey: string) {
  if (!mapsApiPromise) {
    setOptions({ key: apiKey, v: 'weekly' });
    mapsApiPromise = Promise.all([importLibrary('maps'), importLibrary('streetView')]).then(([maps, streetView]) => ({
      maps,
      streetView,
    }));
  }
  return mapsApiPromise;
}

/** Builds an SVG-as-data-URI stop icon for a classic Marker, drawn like the printed
 *  board: a numbered disc (dashed outline at ferry piers) inside a green ring for bus
 *  stops and an outer red ring for tube stations. `size` is the disc diameter; the
 *  rings extend the icon beyond it. */
function makeNodeIcon(
  nodeId: number,
  ringColor: string,
  size: number,
  fontSize: number,
  fillColor = '#fff'
): google.maps.Icon {
  const { bus, underground, river } = stopServices(nodeId);
  const u = size / 32;
  const extent = (underground ? 24 : bus ? 20 : 16) * u;
  const px = Math.ceil(extent * 2);
  const c = px / 2;
  const ring = (r: number, color: string) =>
    `<circle cx="${c}" cy="${c}" r="${r * u}" fill="none" stroke="${color}" stroke-width="${4 * u}"/>`;
  const dash = river ? ` stroke-dasharray="${5 * u} ${5 * u}"` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}">
    ${underground ? ring(22, KIND_COLOR.underground) : ''}
    ${bus ? ring(18, KIND_COLOR.bus) : ''}
    <circle cx="${c}" cy="${c}" r="${14 * u}" fill="${fillColor}" stroke="${ringColor}" stroke-width="${4 * u}"${dash}/>
    <text x="${c}" y="${c + fontSize * 0.36}" text-anchor="middle" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="#111">${nodeId}</text>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(px, px),
    anchor: new google.maps.Point(c, c),
  };
}

/** Fallback avatar icon — colored disc with role abbreviation. Used while the
 *  themed character portrait loads in the background. */
function makePlayerIcon(role: string): google.maps.Icon {
  const color = ROLE_COLOR[role] ?? '#555';
  const label = ROLE_SHORT[role] ?? '?';
  const size = 36;
  const half = size / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <circle cx="${half}" cy="${half}" r="${half - 2}" fill="${color}" stroke="#fff" stroke-width="3"/>
    <text x="${half}" y="${half + 4}" text-anchor="middle" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#fff">${label}</text>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(size, size),
    anchor: new google.maps.Point(half, half),
  };
}

// Per-(theme, role) cached portrait avatar data-URIs. Built on first use by
// loading the character PNG and compositing it onto a canvas with a colored
// ring matching ROLE_COLOR. Cached forever — the same theme will only generate
// each avatar once across the whole session.
const avatarCache = new Map<string, Promise<google.maps.Icon>>();

function loadPlayerAvatar(themeId: string, role: string): Promise<google.maps.Icon> {
  const key = `${themeId}:${role}`;
  const cached = avatarCache.get(key);
  if (cached) return cached;
  const theme = getTheme(themeId);
  const character = characterFor(theme, role as RoleType);
  const promise = new Promise<google.maps.Icon>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = 40;
      const half = size / 2;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('no canvas ctx'));
        return;
      }
      // Outer ring in the role color
      ctx.fillStyle = ROLE_COLOR[role] ?? '#555';
      ctx.beginPath();
      ctx.arc(half, half, half - 1, 0, Math.PI * 2);
      ctx.fill();
      // Clip to the inner circle and draw the portrait. Use cover-style center
      // cropping (equivalent to CSS object-fit: cover) so non-square source
      // images don't get squashed — the smaller dimension fills the avatar,
      // the larger dimension is center-cropped.
      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, half - 4, 0, Math.PI * 2);
      ctx.clip();
      const inset = 4;
      const dest = size - inset * 2;
      const sw = img.naturalWidth;
      const sh = img.naturalHeight;
      const srcSize = Math.min(sw, sh);
      const sx = (sw - srcSize) / 2;
      const sy = (sh - srcSize) / 2;
      ctx.drawImage(img, sx, sy, srcSize, srcSize, inset, inset, dest, dest);
      ctx.restore();
      // White stroke between portrait and ring
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(half, half, half - 3, 0, Math.PI * 2);
      ctx.stroke();
      resolve({
        url: canvas.toDataURL('image/png'),
        scaledSize: new google.maps.Size(size, size),
        anchor: new google.maps.Point(half, half),
      });
    };
    img.onerror = () => reject(new Error(`failed to load avatar ${character.image}`));
    img.src = character.image;
  });
  avatarCache.set(key, promise);
  return promise;
}

export function MapView({
  currentNodeId,
  connections,
  interactive,
  isMyTurn,
  currentTurnRole,
  viewerRole,
  players,
  culpritMoveCount,
  tickets,
  secretArmed,
  isReplay = false,
  onConnectionClick,
  onUnavailable,
}: MapViewProps) {
  const narrow = useNarrowViewport();
  const touch = useTouchPrimary();
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const streetViewContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const streetViewRef = useRef<google.maps.StreetViewPanorama | null>(null);

  const baseNodeMarkersRef = useRef<google.maps.Marker[]>([]);
  const boardEdgesRef = useRef<BoardEdges | null>(null);
  const highlightMarkersRef = useRef<google.maps.Marker[]>([]);
  const highlightEdgesRef = useRef<google.maps.Polyline[]>([]);
  const currentMarkerRef = useRef<google.maps.Marker | null>(null);
  /** Per-role marker state — kept alive across renders so we can animate the
   *  marker smoothly when a player moves rather than tearing it down + recreating. */
  const playerMarkersRef = useRef<
    Map<
      string,
      {
        marker: google.maps.Marker;
        fromLat: number;
        fromLng: number;
        toLat: number;
        toLng: number;
        animStart: number;
        animDuration: number;
      }
    >
  >(new Map());
  const connectionClickListeners = useRef<google.maps.MapsEventListener[]>([]);
  // Legacy-parity effects (#4): looping valid-move pulses (cancelled on rebuild), and refs
  // to avoid re-firing one-shot effects every render.
  const pulseHandlesRef = useRef<EffectHandle[]>([]);
  const zoneCirclesRef = useRef<google.maps.Circle[]>([]);
  const lastSpotlightPosRef = useRef<number | null>(null);
  const lastTurnZoomRef = useRef<string | null>(null);
  const proposalMarkersRef = useRef<google.maps.Marker[]>([]);
  const proposalPulsesRef = useRef<EffectHandle[]>([]);
  const proposalCameraRef = useRef<{ zoom: number; center: google.maps.LatLng | undefined } | null>(null);
  const aiProposal = useGameStateStore((s) => s.aiProposal);
  const themeId = useGameStateStore((s) => s.theme);
  const transportLabels = getTheme(themeId).transportation;
  const status = useGameStateStore((s) => s.status);

  const [mapReady, setMapReady] = useState(false);
  const [streetViewLocation, setStreetViewLocation] = useState<{ lat: number; lng: number; label: string } | null>(
    null
  );
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [pubs, setPubs] = useState<{ name: string; address: string; lat: number; lng: number }[]>([]);
  const [pubIndex, setPubIndex] = useState<number | null>(null);

  const goToTourNode = (idx: number) => {
    const id = ALL_NODE_IDS[idx];
    const coords = coordsForNode(id);
    setTourIndex(idx);
    setPubIndex(null);
    setStreetViewLocation({
      lat: coords.lat,
      lng: coords.lng,
      label: `Node ${id} (${idx + 1}/${ALL_NODE_IDS.length})`,
    });
  };

  const goToPub = (idx: number) => {
    const pub = pubs[idx];
    if (!pub) return;
    setPubIndex(idx);
    setTourIndex(null);
    setStreetViewLocation({ lat: pub.lat, lng: pub.lng, label: `${pub.name} (${idx + 1}/${pubs.length})` });
  };

  const startPubTour = () => {
    if (pubs.length > 0) {
      goToPub(0);
      return;
    }
    fetch('/data/london-pubs.json')
      .then((r) => r.json())
      .then((data: { name: string; address: string; lat: number; lng: number }[]) => {
        setPubs(data);
        if (data.length > 0) {
          setPubIndex(0);
          setTourIndex(null);
          setStreetViewLocation({ lat: data[0].lat, lng: data[0].lng, label: `${data[0].name} (1/${data.length})` });
        }
      })
      .catch(() => console.error('Could not load london-pubs.json'));
  };

  const rules = useGameStateStore(selectRules);
  const isCulpritOnRevealRound = isRevealRound(culpritMoveCount, rules);
  const pins = useSquadPins(viewerRole, isReplay);
  useGooglePins(mapRef, mapReady, pins, players, ROLE_COLOR);

  const moves = useGameStateStore((s) => s.moves);
  const searching = useRunnerStore((s) => s.heatmapEnabled);
  const onPhone = useRunnerStore((s) => s.deviceType === 'phone');
  const closeUp = narrow || onPhone;
  const hunting = status === 'active' && !isReplay && viewerRole !== null && viewerRole !== 'culprit';
  const possible = useMemo(
    () => (hunting ? whereabouts(moves, players, rules) : null),
    [hunting, moves, players, rules]
  );
  const lit = searching && possible?.size ? possible : null;
  const seen = useMemo(() => (lit ? lastSeen(moves, rules) : null), [lit, moves, rules]);
  const closing = useNetClosing(lit, moves, rules, useCoveredByRide(containerRef));
  const culpritName = characterFor(getTheme(themeId), 'culprit').name;

  const inReach = useMemo(
    () => [...new Set([currentNodeId, ...connections.map(({ targetNodeId }) => targetNodeId)])],
    [currentNodeId, connections]
  );
  // The whole board is unreadable on a phone, so start with the stops in reach.
  const framed = closeUp && !isReplay ? [...inReach, ...(lit ?? []), ...(seen ? [seen.node] : [])].join() : '';
  const fitRef = useRef<(map: google.maps.Map) => void>(() => undefined);
  useEffect(() => {
    fitRef.current = (map) => fitStops(map, framed ? framed.split(',').map(Number) : null);
  }, [framed]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the map is created once, centred on the node at mount
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!containerRef.current) return;
    if (!apiKey) {
      onUnavailable();
      return;
    }
    let cancelled = false;
    const patience = window.setTimeout(() => {
      console.error('Maps: gave up waiting for the Maps JS API');
      onUnavailable();
    }, LOAD_PATIENCE_MS);
    loadMapsApi(apiKey)
      .then(({ maps }) => {
        window.clearTimeout(patience);
        if (cancelled || !containerRef.current) return;
        const here = coordsForNode(currentNodeId);
        mapRef.current = new maps.Map(containerRef.current, {
          center: { lat: here.lat, lng: here.lng },
          zoom: 14,
          isFractionalZoomEnabled: true,
          styles: BW_STYLES,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: 'greedy',
          backgroundColor: '#eee',
        });
        google.maps.event.trigger(mapRef.current, 'resize');
        fitRef.current(mapRef.current);
        setMapReady(true);
      })
      .catch((err) => {
        console.error('Maps: failed to load Maps JS API:', err);
        if (!cancelled) onUnavailable();
      });
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      console.error('Maps: gm_authFailure — check API enablement / billing / referrer');
      onUnavailable();
    };
    return () => {
      cancelled = true;
      window.clearTimeout(patience);
    };
  }, []);

  // Build the static graph once: every node + every edge, drawn board-style.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    boardEdgesRef.current = mountBoardEdges(map);

    for (const id of ALL_NODE_IDS) {
      const pos = coordsForNode(id);
      const marker = new google.maps.Marker({
        position: pos,
        map,
        icon: makeNodeIcon(id, '#111', 20, 9),
        zIndex: 20,
        title: stopLabel(id, themeId),
      });
      marker.addListener('rightclick', () => {
        setStreetViewLocation({ lat: pos.lat, lng: pos.lng, label: stopLabel(id, themeId) });
      });
      baseNodeMarkersRef.current.push(marker);
    }

    return () => {
      for (const m of baseNodeMarkersRef.current) m?.setMap(null);
      baseNodeMarkersRef.current = [];
      boardEdgesRef.current?.dispose();
      boardEdgesRef.current = null;
    };
  }, [mapReady, themeId]);

  // Highlight layer: current node ring, valid destinations, bold edges to them.
  // Rebuilt every time the player state shifts (current node, tickets, turn).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    // Null-guard: a hot reload can leave stale/holey entries in these arrays.
    for (const l of connectionClickListeners.current) l?.remove();
    connectionClickListeners.current = [];
    for (const m of highlightMarkersRef.current) m?.setMap(null);
    for (const e of highlightEdgesRef.current) e?.setMap(null);
    highlightMarkersRef.current = [];
    highlightEdgesRef.current = [];
    for (const h of pulseHandlesRef.current) h?.cancel();
    pulseHandlesRef.current = [];
    if (currentMarkerRef.current) currentMarkerRef.current.setMap(null);

    const here = coordsForNode(currentNodeId);
    if (!map.getBounds()?.contains(here)) map.panTo(here);

    // Current player position
    currentMarkerRef.current = new google.maps.Marker({
      position: here,
      map,
      icon: makeNodeIcon(currentNodeId, '#ff6b35', 38, 13),
      zIndex: 200,
      title: `YOU — ${stopLabel(currentNodeId, themeId)}`,
    });
    currentMarkerRef.current.addListener('rightclick', () => {
      setStreetViewLocation({
        lat: here.lat,
        lng: here.lng,
        label: stopLabel(currentNodeId, themeId),
      });
    });

    // Bold edges from current to each reachable destination + large destination markers
    for (const conn of connections) {
      const target = coordsForNode(conn.targetNodeId);
      const ticketKind = moveTicketKind(conn.kind, secretArmed);
      const remaining = tickets[ticketKind];
      const empty = remaining <= 0;
      const ringColor = empty ? '#999' : KIND_COLOR[conn.kind];

      highlightEdgesRef.current.push(
        ...drawEdge(map, conn.kind, [here, target], {
          weight: HIGHLIGHT_WEIGHT[conn.kind],
          opacity: 1,
          zIndex: 50,
          casingColor: '#fff',
          casingExtra: 5,
          dash: boardDash(conn.kind),
        })
      );

      const dest = new google.maps.Marker({
        position: target,
        map,
        icon: makeNodeIcon(conn.targetNodeId, ringColor, 30, 12),
        zIndex: 100,
        title: `${stopLabel(conn.targetNodeId, themeId)} — ${
          empty
            ? `no ${transportLabels[ticketKind]} ticket`
            : `${transportLabels[conn.kind]} · ${transportLabels[ticketKind]} ticket · ${remaining - 1} left after`
        }`,
        cursor: empty || !interactive ? 'not-allowed' : 'pointer',
      });
      if (!empty && interactive) {
        const listener = dest.addListener('click', () => onConnectionClick(conn));
        connectionClickListeners.current.push(listener);
      }
      const rcListener = dest.addListener('rightclick', () => {
        setStreetViewLocation({
          lat: target.lat,
          lng: target.lng,
          label: stopLabel(conn.targetNodeId, themeId),
        });
      });
      connectionClickListeners.current.push(rcListener);
      highlightMarkersRef.current.push(dest);

      // Valid-move pulse (#4): looping aura under each affordable destination. A low
      // ticket count (1–2) warms the colour as a soft scarcity warning.
      if (!empty && interactive) {
        const lowTicket = remaining <= 2;
        pulseHandlesRef.current.push(spawnPulse(map, target, lowTicket ? '#ff9f43' : KIND_COLOR[conn.kind]));
      }
    }
  }, [
    mapReady,
    currentNodeId,
    connections,
    interactive,
    tickets,
    secretArmed,
    onConnectionClick,
    transportLabels,
    themeId,
  ]);

  // Player avatars (detectives always; Mr. X only on reveal rounds OR to himself).
  // Markers persist across re-renders so we can animate them smoothly when a
  // player's position changes (rather than recreating which would teleport).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const seen = new Set<string>();

    for (const p of visiblePlayers(players, viewerRole, culpritMoveCount, rules)) {
      seen.add(p.role);
      const { lat: toLat, lng: toLng } = portraitAt(p.position);

      const existing = playerMarkersRef.current.get(p.role);
      if (!existing) {
        const marker = new google.maps.Marker({
          position: { lat: toLat, lng: toLng },
          map,
          icon: makePlayerIcon(p.role),
          zIndex: 260,
          title: `${ROLE_LABEL[p.role] ?? p.role} — ${stopLabel(p.position, themeId)}`,
        });
        playerMarkersRef.current.set(p.role, {
          marker,
          fromLat: toLat,
          fromLng: toLng,
          toLat,
          toLng,
          animStart: performance.now(),
          animDuration: 0,
        });
        // Upgrade to a themed character portrait once it finishes loading.
        loadPlayerAvatar(themeId, p.role)
          .then((icon) => {
            const slot = playerMarkersRef.current.get(p.role);
            if (slot?.marker === marker) marker.setIcon(icon);
          })
          .catch(() => {
            /* keep the SVG fallback */
          });
      } else if (existing.toLat !== toLat || existing.toLng !== toLng) {
        // Movement trail (#4): drop a fading breadcrumb at the node just left, and a
        // small landing flourish at the destination, both in the player's role colour.
        const roleColor = ROLE_COLOR[p.role] ?? '#888';
        spawnTrailDot(map, { lat: existing.toLat, lng: existing.toLng }, roleColor);
        spawnSpotlight(map, { lat: toLat, lng: toLng }, roleColor, 140);
        // Position changed → start a smooth slide from CURRENT visual position
        // (read live from the marker, not the previous target — handles
        // mid-animation interruptions gracefully) to the new target.
        const curr = existing.marker.getPosition();
        existing.fromLat = curr?.lat() ?? existing.toLat;
        existing.fromLng = curr?.lng() ?? existing.toLng;
        existing.toLat = toLat;
        existing.toLng = toLng;
        existing.animStart = performance.now();
        existing.animDuration = 1400;
        // Bump zIndex while moving so the avatar slides above other props
        existing.marker.setZIndex(280);
        existing.marker.setTitle(`${ROLE_LABEL[p.role] ?? p.role} — ${stopLabel(p.position, themeId)}`);
      }
    }

    // Tear down markers for players no longer visible (e.g. Mr. X gone non-reveal)
    for (const [role, slot] of playerMarkersRef.current) {
      if (!seen.has(role)) {
        slot.marker.setMap(null);
        playerMarkersRef.current.delete(role);
      }
    }
  }, [mapReady, players, viewerRole, culpritMoveCount, rules, themeId]);

  // Animation tick — runs every frame while the map is mounted. Lerps each
  // marker from its `from` to its `to` lat/lng over `animDuration` ms with a
  // cubic ease-out so a move feels like a smooth glide rather than a snap.
  useEffect(() => {
    if (!mapReady) return;
    let rafId = 0;
    const tick = () => {
      const now = performance.now();
      for (const slot of playerMarkersRef.current.values()) {
        if (slot.animDuration <= 0) continue;
        const t = Math.min(1, (now - slot.animStart) / slot.animDuration);
        // ease-out cubic
        const e = 1 - (1 - t) ** 3;
        const lat = slot.fromLat + (slot.toLat - slot.fromLat) * e;
        const lng = slot.fromLng + (slot.toLng - slot.fromLng) * e;
        slot.marker.setPosition({ lat, lng });
        if (t >= 1) {
          slot.animDuration = 0;
          slot.marker.setZIndex(260);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mapReady]);

  // Final cleanup on unmount
  useEffect(() => {
    const ref = playerMarkersRef.current;
    return () => {
      for (const slot of ref.values()) slot.marker?.setMap(null);
      ref.clear();
      for (const h of pulseHandlesRef.current) h?.cancel();
      pulseHandlesRef.current = [];
    };
  }, []);

  // Reveal spotlight (#4): an expanding ring at Mr. X's node on a reveal round.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (!isCulpritOnRevealRound) {
      lastSpotlightPosRef.current = null;
      return;
    }
    const culprit = players.find((p) => p.role === 'culprit');
    if (!culprit) return;
    if (lastSpotlightPosRef.current === culprit.position) return;
    lastSpotlightPosRef.current = culprit.position;
    spawnSpotlight(map, coordsForNode(culprit.position), '#ff3b30', 380);
  }, [mapReady, isCulpritOnRevealRound, players]);

  // Turn camera (#4): reframe the whole board on your turn and on the culprit's turn so
  // every option and the whole chase stay readable.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (lastTurnZoomRef.current === currentTurnRole) return;
    lastTurnZoomRef.current = currentTurnRole;
    if (isMyTurn || currentTurnRole === 'culprit') fitRef.current(map);
  }, [mapReady, currentTurnRole, isMyTurn]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    let lastDock = dockWidth();
    let frame = 0;
    const refit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitRef.current(map));
    };
    const dockObserver = new MutationObserver(() => {
      const w = dockWidth();
      if (w === lastDock) return;
      lastDock = w;
      refit();
    });
    dockObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('resize', refit);
    return () => {
      cancelAnimationFrame(frame);
      dockObserver.disconnect();
      window.removeEventListener('resize', refit);
    };
  }, [mapReady]);

  // AI choice camera: while humans pick between the two deciders' moves, frame the AI
  // detective and both destinations, marking each with its decider's colour. The camera
  // is restored when the proposal resolves.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const clear = () => {
      for (const m of proposalMarkersRef.current) m?.setMap(null);
      proposalMarkersRef.current = [];
      for (const h of proposalPulsesRef.current) h?.cancel();
      proposalPulsesRef.current = [];
    };

    if (!aiProposal) {
      clear();
      const saved = proposalCameraRef.current;
      if (saved) {
        proposalCameraRef.current = null;
        map.setZoom(saved.zoom);
        if (saved.center) map.panTo(saved.center);
      }
      return;
    }

    const detective = players.find((p) => p.role === aiProposal.role);
    if (!detective) return;
    clear();

    if (!proposalCameraRef.current) {
      proposalCameraRef.current = { zoom: map.getZoom() ?? 14, center: map.getCenter() };
    }

    const bounds = new google.maps.LatLngBounds();
    bounds.extend(coordsForNode(detective.position));
    for (const option of aiProposal.options) bounds.extend(coordsForNode(option.move.position));
    map.fitBounds(bounds, 140);
    google.maps.event.addListenerOnce(map, 'idle', () => {
      if ((map.getZoom() ?? 0) > 16) map.setZoom(16);
    });

    for (const option of aiProposal.options) {
      const color = PROPOSAL_COLOR[option.source];
      const target = coordsForNode(option.move.position);
      proposalMarkersRef.current.push(
        new google.maps.Marker({
          position: target,
          map,
          icon: makeNodeIcon(option.move.position, color, 40, 13),
          zIndex: 210,
          title: `${PROPOSAL_LABEL[option.source]} → ${stopLabel(option.move.position, themeId)}`,
        })
      );
      proposalPulsesRef.current.push(spawnPulse(map, target, color));
    }

    return clear;
  }, [mapReady, aiProposal, players, themeId]);

  const choosing = aiProposal !== null;
  useEffect(() => {
    if (mapReady && mapRef.current && framed && !choosing) fitRef.current(mapRef.current);
  }, [mapReady, framed, choosing]);

  const dimmed = lit !== null;
  useEffect(() => {
    if (mapReady) boardEdgesRef.current?.dim(dimmed);
  }, [mapReady, dimmed]);

  // Capture-zone (#11): a faint reach radius around each detective so coverage — and
  // Mr. X being surrounded — reads at a glance. Rebuilt as detectives move.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    for (const c of zoneCirclesRef.current) c?.setMap(null);
    zoneCirclesRef.current = [];
    for (const p of players) {
      if (p.role === 'culprit') continue;
      const color = ROLE_COLOR[p.role] ?? '#888';
      zoneCirclesRef.current.push(
        new google.maps.Circle({
          map,
          center: coordsForNode(p.position),
          radius: 220,
          strokeColor: color,
          strokeOpacity: 0.35,
          strokeWeight: 1,
          fillColor: color,
          fillOpacity: 0.06,
          clickable: false,
          zIndex: 2,
        })
      );
    }
    return () => {
      for (const c of zoneCirclesRef.current) c?.setMap(null);
      zoneCirclesRef.current = [];
    };
  }, [mapReady, players]);

  // Capture shake (#4): a brief jolt of the board when the game ends.
  useEffect(() => {
    if (status !== 'finished') return;
    const el = containerRef.current;
    if (!el || typeof el.animate !== 'function') return;
    el.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(-6px, 4px)' },
        { transform: 'translate(5px, -3px)' },
        { transform: 'translate(-4px, 2px)' },
        { transform: 'translate(0,0)' },
      ],
      { duration: 500, easing: 'ease-out' }
    );
  }, [status]);

  // Street View overlay lifecycle
  useEffect(() => {
    const container = streetViewContainerRef.current;
    if (!streetViewLocation || !container) {
      if (streetViewRef.current) {
        streetViewRef.current.setVisible(false);
        streetViewRef.current = null;
      }
      return;
    }
    // Re-await the API loader to get a direct reference to the `streetView`
    // library — the v=weekly dynamic loader doesn't reliably mirror imported
    // libraries to the `google.maps.*` global namespace, so accessing
    // `google.maps.StreetViewService` was throwing "not a constructor".
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return;
    loadMapsApi(apiKey)
      .then(({ streetView }) => {
        const target = streetViewContainerRef.current;
        if (!target) return;
        const service = new streetView.StreetViewService();
        return service
          .getPanorama({
            location: { lat: streetViewLocation.lat, lng: streetViewLocation.lng },
            radius: 120,
            source: streetView.StreetViewSource.GOOGLE,
          })
          .then((result) => {
            const panoPos = result.data.location?.latLng;
            if (!panoPos) {
              console.warn('Street View: no coverage near', streetViewLocation);
              return;
            }
            if (!streetViewRef.current) {
              streetViewRef.current = new streetView.StreetViewPanorama(target, {
                position: panoPos,
                pov: { heading: 0, pitch: 0 },
                zoom: 1,
                addressControl: false,
                showRoadLabels: true,
                motionTracking: false,
                motionTrackingControl: false,
                fullscreenControl: false,
                enableCloseButton: false,
                visible: true,
              });
            } else {
              streetViewRef.current.setPosition(panoPos);
              streetViewRef.current.setVisible(true);
            }
            requestAnimationFrame(() => {
              if (streetViewRef.current) {
                // event is on the shared maps namespace, which IS reliably global
                google.maps.event.trigger(streetViewRef.current, 'resize');
              }
            });
          });
      })
      .catch((err) => console.error('Street View: getPanorama failed', err));
  }, [streetViewLocation]);

  const here = coordsForNode(currentNodeId);

  return (
    <>
      <div
        ref={containerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 1,
          background: '#1a1a1a',
        }}
      />
      {mapReady && lit && <GoogleLamps mapRef={mapRef} lit={lit} closing={closing} />}
      {mapReady && seen && (
        <GoogleLastSeen
          mapRef={mapRef}
          sighting={seen}
          inReach={inReach}
          standing={visiblePlayers(players, viewerRole, culpritMoveCount, rules)}
          portraitAt={portraitAt}
          pins={pins}
          controlsRef={controlsRef}
        />
      )}
      <div className="google-caption">
        <NetCaption closing={closing} lit={lit} />
      </div>
      <div ref={controlsRef}>
        <MapCorner>
          <div style={cornerRow}>
            <button
              type="button"
              onClick={() =>
                setStreetViewLocation({
                  lat: here.lat,
                  lng: here.lng,
                  label: stopLabel(currentNodeId, themeId),
                })
              }
              style={mapPill}
              title="Right-click any node to look there"
            >
              <IconLabel icon="eye">Look around</IconLabel>
            </button>
          </div>
          <div style={cornerRow}>
            <div style={tourButtonGroup}>
              <button
                type="button"
                onClick={() => goToTourNode(0)}
                style={tourBtn}
                title="Cycle through all 217 game nodes"
              >
                <IconLabel icon="stops">Nodes</IconLabel>
              </button>
              <button
                type="button"
                onClick={startPubTour}
                style={{ ...tourBtn, borderLeft: '1px solid rgba(255,255,255,0.15)' }}
                title="Street view tour of 815 London pubs"
              >
                <IconLabel icon="pint">Pubs</IconLabel>
              </button>
            </div>
          </div>
          {possible && possible.size > 0 && <SuspectSearch name={culpritName} possible={possible} />}
          {pins && <PinButton />}
        </MapCorner>
        <MapLegend
          foldedAs={closeUp ? 'Map key' : undefined}
          note={touch ? undefined : 'Right-click any node for Street View'}
        />
      </div>
      {streetViewLocation &&
        createPortal(
          <div style={streetViewOverlay}>
            <div ref={streetViewContainerRef} style={streetViewPanel} />
            <div style={streetViewHeader}>
              <div>
                <div style={streetViewKicker}>Street view</div>
                <div style={streetViewTitle}>
                  {pubIndex === null ? (
                    streetViewLocation.label
                  ) : (
                    <IconLabel icon="pint" size={18}>
                      {streetViewLocation.label}
                    </IconLabel>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {tourIndex !== null && (
                  <>
                    <button
                      type="button"
                      style={streetViewClose}
                      onClick={() => goToTourNode((tourIndex - 1 + ALL_NODE_IDS.length) % ALL_NODE_IDS.length)}
                    >
                      <IconLabel icon="arrowLeft" size={13}>
                        Prev
                      </IconLabel>
                    </button>
                    <button
                      type="button"
                      style={streetViewClose}
                      onClick={() => goToTourNode((tourIndex + 1) % ALL_NODE_IDS.length)}
                    >
                      <span className="icon-label">
                        Next <Icon name="arrowRight" size={13} />
                      </span>
                    </button>
                  </>
                )}
                {pubIndex !== null && pubs.length > 0 && (
                  <>
                    <button
                      type="button"
                      style={streetViewClose}
                      onClick={() => goToPub((pubIndex - 1 + pubs.length) % pubs.length)}
                    >
                      <IconLabel icon="arrowLeft" size={13}>
                        Prev
                      </IconLabel>
                    </button>
                    <button type="button" style={streetViewClose} onClick={() => goToPub((pubIndex + 1) % pubs.length)}>
                      <span className="icon-label">
                        Next <Icon name="arrowRight" size={13} />
                      </span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStreetViewLocation(null);
                    setTourIndex(null);
                    setPubIndex(null);
                  }}
                  style={streetViewClose}
                >
                  <IconLabel icon="close" size={13}>
                    Close
                  </IconLabel>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

const cornerRow: React.CSSProperties = {
  display: 'flex',
  gap: 8,
};

const tourButtonGroup: React.CSSProperties = {
  display: 'flex',
  background: '#2b2e36',
  border: 0,
  borderRadius: 999,
  overflow: 'hidden',
  boxShadow: '0 6px 22px rgba(0,0,0,0.45)',
};

const tourBtn: React.CSSProperties = {
  padding: '8px 14px',
  background: 'transparent',
  border: 'none',
  color: '#fff',
  fontFamily: 'var(--font-ui)',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '0.3px',
  cursor: 'pointer',
};

// Portalled to <body> and layered above the dock / pills (z 30–40) so the panel and its
// Prev / Next / Close controls are never covered by HUD chrome.
const streetViewOverlay: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 60,
  background: 'rgba(0,0,0,0.7)',
  backdropFilter: 'blur(4px)',
  padding: '72px 16px 16px',
  fontFamily: 'var(--font-ui)',
};

const streetViewPanel: React.CSSProperties = {
  width: '100%',
  height: '100%',
  borderRadius: 12,
  overflow: 'hidden',
  border: '1px solid rgba(255,255,255,0.15)',
  boxShadow: '0 20px 80px rgba(0,0,0,0.7)',
};

const streetViewHeader: React.CSSProperties = {
  position: 'absolute',
  top: 16,
  left: 16,
  right: 16,
  padding: '8px 8px 8px 18px',
  background: '#17191e',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 999,
  boxShadow: '0 8px 40px rgba(0,0,0,.35)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  color: '#fff',
  fontFamily: 'var(--font-ui)',
  pointerEvents: 'auto',
};

const streetViewKicker: React.CSSProperties = {
  fontSize: 10,
  letterSpacing: 2,
  color: 'rgba(255,255,255,0.55)',
  textTransform: 'uppercase',
};

const streetViewTitle: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 700,
  marginTop: 2,
};

const streetViewClose: React.CSSProperties = {
  padding: '8px 14px',
  background: '#2b2e36',
  border: 0,
  borderRadius: 999,
  color: '#fff',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  letterSpacing: 0.4,
};
