import { corneredBy, type Move, type MoveType, nextStep, rulesFor } from '@yard/shared-utils';
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { play as playSfx } from '../core/audio-bus';
import { characterPerson, personOnBoard } from '../core/cast';
import type { SurfaceRole } from '../core/device-surface';
import { detectDeviceProfile, deviceTypeFromProfile, isTouchPrimary, resolveQualityTier } from '../core/device-surface';
import { focusTick } from '../core/focus-tick';
import { createFootsteps, type Footsteps, type Ground } from '../core/footsteps';
import { compassFromDelta, isRevealRound, landmarkScene, nodeDisplayName } from '../core/map-data';
import { describeCover, describeJoin, describeMove } from '../core/move-feed';
import { culpritEscaped, culpritMoveCount, deriveWinner, isCapture, validateMove } from '../core/move-validator';
import { notifications } from '../core/notification-service';
import { replay, useReplay } from '../core/replay-singleton';
import { type Season, timeOfYear } from '../core/seasons';
import { routeEffects } from '../core/sound-levels';
import { getTheme } from '../core/theme-registry';
import { isOnLeg, TOUR_CHANNEL } from '../core/tour-walk';
import { type Connection, getConnections, getNode } from '../game/connections';
import { useCalmStreet } from '../hud/calm';
import { Crosshair } from '../hud/crosshair';
import { DestinationList, foldMobileMoves } from '../hud/destination-list';
import { Hud } from '../hud/hud';
import { HudShell } from '../hud/hud-shell';
import { Intro } from '../hud/intro';
import { JoinOverlay } from '../hud/join-overlay';
import { StreetSounds } from '../hud/journey-street';
import { JourneyView } from '../hud/journey-view';
import { KeyCard } from '../hud/key-card';
import { MapSurface } from '../hud/map-surface';
import { hearName } from '../hud/rename-seat';
import { ServerWait } from '../hud/server-wait';
import { SquadLobby } from '../hud/squad-lobby';
import { type MinimapHandle, StreetMinimap } from '../hud/street-minimap';
import { StreetWait } from '../hud/street-wait';
import { type Legs, TouchStick } from '../hud/touch-stick';
import { guardHalfTypedWords } from '../hud/typing-target';
import { useBlockedStops } from '../hud/use-blocked-stops';
import { useLandmarkAudio } from '../hud/use-landmark-audio';
import { useProtectLocation } from '../hud/use-overheard';
import { VehicleLabels } from '../hud/vehicle-labels';
import { wording } from '../i18n/wording';
import { CallMesh } from '../net/call-mesh';
import { CompanionRelay, setCompanionRelay } from '../net/companion-relay';
import { readCompanionResume } from '../net/companion-resume-storage';
import { CompanionSession, getCompanionSession, setCompanionSession } from '../net/companion-session';
import { readIceServers } from '../net/ice-servers';
import { LivenessMonitor } from '../net/liveness-monitor';
import { MoveAuthority } from '../net/move-authority';
import { getGame } from '../net/rest-client';
import { pause } from '../net/server-wait';
import { getWebSocketClient } from '../net/websocket-singleton';
import { connectCallMesh } from '../stores/call-store';
import { useCallingCardStore } from '../stores/calling-card-store';
import { selectEnding, selectPlaying, selectRules, useGameStateStore } from '../stores/game-state-store';
import { selectOnFoot, useJourneyStore } from '../stores/journey-store';
import { selectActiveSurface, useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { selectLeg, useTourStore } from '../stores/tour-store';
import { currentLook } from '../stores/wardrobe-store';
import { stepInside } from '../three/boarding';
import { createPovControls, type PovControls } from '../three/controls';
import { atmosphereFor } from '../three/districts';
import { drive } from '../three/drive';
import { type Footing, surveyed } from '../three/footing';
import { atOnce, drawn, inTurns, LEFT } from '../three/in-turns';
import { DIRECTION_FORWARD } from '../three/intersection';
import { type ArrivalAnchor, playRide, type RideOverlay, tween } from '../three/ride';
import type { NextStop } from '../three/ride-stage';
import { standsIn } from '../three/room-footing';
import { type Look, type Standing, stepOut } from '../three/step-out';
import { SIGNAL } from '../three/street-walks';
import type { Footfall } from '../three/stroll';
import { createTouchControls } from '../three/touch-controls';
import { isInside } from '../three/vehicle-kit';
import type { VehicleHandle, VehicleKind } from '../three/vehicles';
import { createWorld, type World } from '../three/world';
import { hasWorld, loadWorld } from '../three/worlds';
import { PICTURES } from '../tour/pictures';
import { TourGuide } from '../tour/tour-guide';
import { TourWelcome } from '../tour/tour-welcome';
import { FirstGameTips } from '../training/first-game-tips';
import { initializeMockSession, isShowcase } from './mock-session';
import { hearPins } from './squad-pins';
import { raiseStreet, type Street, type StreetOrder, scrap } from './street-works';
import { parseUrlSession } from './url-params';
import { useManhuntStreet } from './use-manhunt-street';

const t = wording().table;
const suspect = () => characterPerson(getTheme(useGameStateStore.getState().theme), 'culprit');

const ASK_AGAIN_MS = 5000;
const PIER_REACH = 6;
const BUILDING_MS = 6;
const FADE_MS = 320;
const SETTLING_MS = 1500;
/** Must lie between GREEN and RIDING.from in street-walks.ts, when nobody takes to the road. */
const QUIET_AT = 6;
const INDOOR_GROUND: Record<VehicleKind, Ground> = { taxi: 'metal', bus: 'metal', underground: 'tile', river: 'wood' };

export function Game({ onNoWebGL }: { onNoWebGL?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const [hoveredKind, setHoveredKind] = useState<VehicleKind | null>(null);
  const [riding, setRiding] = useState(false);
  // The guide can skip from the first step towards the door, before the journey captions start.
  const [tourRide, setTourRide] = useState<AbortController | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);
  // True when the FPV is driven by touch (phone) rather than pointer-lock mouse-look.
  // Decided once at scene init from the device profile.
  const [touchMode, setTouchMode] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [failedPairCode, setFailedPairCode] = useState<string | null>(null);
  const peerConnected = useRunnerStore((s) => s.peerConnected);
  const location = useLocation();
  const navigate = useNavigate();
  const urlSession = useMemo(
    () => parseUrlSession(location.pathname, location.search),
    [location.pathname, location.search]
  );
  // Invite link: user landed on /game/X with no explicit role. Show role picker before
  // initializing the session — unless this is a companion pairing link (?pair=), in which
  // case the device inherits the host's role and skips the picker.
  const needsJoin = urlSession != null && !urlSession.isMock && !urlSession.roleExplicit && !urlSession.pairCode;
  const theme = useGameStateStore((s) => s.theme);
  const gameStatus = useGameStateStore((s) => s.status);
  const revealing = useRunnerStore((s) => s.revealing);
  useEffect(guardHalfTypedWords, []);
  // The server gives the seat to whoever joins, but a copy of the game from before that may still arrive.
  const myName = useRunnerStore((s) => s.myName);
  const seatRole = useRunnerStore((s) => s.myRole);
  const seatPlayers = useGameStateStore((s) => s.players);
  const seatChannel = useGameStateStore((s) => s.channel);
  useEffect(() => {
    if (urlSession?.pairCode || !seatRole || !myName || seatChannel.startsWith('mock')) return;
    const me = seatPlayers.find((p) => p.role === seatRole);
    if (!me || (me.username === myName && !me.isAI)) return;
    useGameStateStore.getState().patchPlayer(seatRole, { username: myName, isAI: false });
  }, [seatPlayers, seatChannel, seatRole, myName, urlSession?.pairCode]);
  useEffect(() => {
    if (!urlSession || urlSession.isMock || !urlSession.roleExplicit || urlSession.pairCode) return;
    useRunnerStore
      .getState()
      .setLastGamePath(gameStatus === 'finished' ? '' : `${location.pathname}${location.search}`);
  }, [urlSession, gameStatus, location.pathname, location.search]);
  // Sentinels for the VehicleLabels component — world becomes available + sceneVersion
  // bumps each rebuild so labels rebuild their DOM accordingly.
  const worldRef = useRef<World | null>(null);
  const vehiclesRef = useRef<readonly VehicleHandle[]>([]);
  // Bridge: the click handler lives inside the three.js useEffect closure; the JSX
  // VehicleLabels pass-through reads through this ref so labels can fire it.
  const vehicleClickRef = useRef<((v: VehicleHandle) => void) | null>(null);
  const legsRef = useRef<Legs | null>(null);
  const torchRef = useRef<() => void>(() => undefined);
  const [torchLit, setTorchLit] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [streetReady, setStreetReady] = useState(false);

  // Store subscriptions — all UI drives off these
  const players = useGameStateStore((s) => s.players);
  const currentTurn = useGameStateStore((s) => s.currentTurn);
  const moves = useGameStateStore((s) => s.moves);
  const myRole = useRunnerStore((s) => s.myRole);
  const viewingAs = useRunnerStore((s) => s.viewingAs);
  const pendingSecret = useRunnerStore((s) => s.pendingSecret);
  // Which surface this device shows by default (#2): desktop → strategic map,
  // phone → immersive FPV; overridable via the surface switch in <TopPills/>.
  const activeSurface = useRunnerStore(selectActiveSurface);
  const unreachable = useGameStateStore(
    (s) => s.players.length === 0 && (s.connection === 'connecting' || s.connection === 'disconnected')
  );

  // The role we're CURRENTLY VIEWING AS. Equals myRole unless the user clicked another
  // detective in the players drawer to switch perspective. Read-only impersonation —
  // we render the FPV from this player's intersection but the click handler still acts
  // (or refuses to act) on behalf of myRole.
  const viewerRole = viewingAs ?? myRole;
  const secretArmed = viewerRole === 'culprit' && pendingSecret;

  // Derived view from the IMPERSONATED player when impersonating, else from myRole
  const viewerPlayer = useMemo(
    () => (viewerRole ? players.find((p) => p.role === viewerRole) : undefined),
    [players, viewerRole]
  );
  const myPosition = viewerPlayer?.position ?? null;
  // "Is it my turn" follows the impersonated role — when you click another detective's
  // card to play as them, the turn check evaluates against THAT seat.
  const isMyTurn = !!viewerRole && currentTurn === viewerRole;

  const tickets = useMemo(() => {
    // Show the IMPERSONATED player's tickets when impersonating
    return {
      taxi: viewerPlayer?.taxiTickets ?? 0,
      bus: viewerPlayer?.busTickets ?? 0,
      underground: viewerPlayer?.undergroundTickets ?? 0,
      secret: viewerPlayer?.secretTickets ?? 0,
      double: viewerPlayer?.doubleTickets ?? 0,
    };
  }, [viewerPlayer]);

  // Map-view connections: same source as the three.js scene rebuild uses, but
  // computed in render so MapView always sees fresh data without going through the
  // imperative useEffect.
  const mapConnections: readonly Connection[] = useMemo(() => {
    if (myPosition == null) return [];
    const includeRiver = viewerRole === 'culprit';
    return getConnections(myPosition, includeRiver);
  }, [myPosition, viewerRole]);
  const blocked = useBlockedStops(viewerRole, players, mapConnections);

  // Keep refs to avoid stale closures in the long-lived useEffect
  const myRoleRef = useRef(myRole);
  myRoleRef.current = myRole;
  const isMyTurnRef = useRef(isMyTurn);
  isMyTurnRef.current = isMyTurn;
  const visitStart = useRef<number | null>(null);
  // Lock immediately, including for moves too short to paint a cinematic frame.
  const activeRide = useRef<AbortController | null>(null);

  useEffect(routeEffects, []);

  // The location mute disconnects any ringing step. Keep the walking controls alive
  // during a call, then give them a fresh output when it is safe to be heard.
  const protectLocation = useProtectLocation();
  const minimap = useRef<MinimapHandle>(null);
  const footsteps = useRef<Footsteps | null>(null);
  useLayoutEffect(() => {
    if (protectLocation) return;
    const steps = createFootsteps();
    footsteps.current = steps;
    return () => {
      footsteps.current = null;
      steps.stop();
    };
  }, [protectLocation]);

  // Classify the device (phone vs desktop) so the default surface resolves correctly.
  // Re-run on resize: a narrowed desktop window can cross into the phone threshold.
  useEffect(() => {
    const update = () => useRunnerStore.getState().setDeviceType(deviceTypeFromProfile(detectDeviceProfile()));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // The getaway film and the sightings cover the street and need the GPU to themselves.
  useEffect(() => {
    worldRef.current?.setPaused(gameStatus === 'finished' || revealing);
  }, [gameStatus, revealing]);

  // A demo has no server to notice that he has been cornered.
  useEffect(() => {
    if (!seatChannel.startsWith('mock') || gameStatus !== 'active' || currentTurn !== 'culprit') return;
    const { players, moves, setFinished } = useGameStateStore.getState();
    const [closer] = corneredBy(players, moves);
    if (closer) setFinished(closer);
  }, [seatChannel, gameStatus, currentTurn]);

  // Session init — re-runs when URL changes (e.g., JoinOverlay updates ?role=).
  useEffect(() => {
    // Wait for the joiner to pick a role before connecting to anything
    if (needsJoin) return;

    // Fill in identity defaults when the URL didn't carry them
    const fallbackName = useRunnerStore.getState().lastUsername || t.anonymous;
    const sessionName = urlSession?.name ? urlSession.name : fallbackName;

    if (urlSession?.isMock) {
      // Addresses of games that never reached a server, from before the lobby waited for it.
      if (!import.meta.env.DEV && !isShowcase(urlSession.channel)) {
        navigate('/', { replace: true });
        return;
      }
      const isTour = urlSession.channel === TOUR_CHANNEL;
      const runner = useRunnerStore.getState();
      // Mock mode driven by URL (came from the lobby with theme+role chosen)
      runner.setIdentity(urlSession.role, isTour ? runner.lastUsername : sessionName);
      useGameStateStore.getState().setTheme(urlSession.theme);
      initializeMockSession(urlSession.role, sessionName, urlSession.channel);
      if (isTour) {
        runner.stageSurface('fpv');
        useTourStore.getState().start();
      }
      return () => {
        useTourStore.getState().leave();
        runner.stageSurface(null);
        useGameStateStore.getState().reset();
      };
    }

    if (urlSession) {
      // Real mode: connect WebSocket. Start from a clean slate so nothing from a previous
      // game (e.g. a finished status and its victory screen) shows before the server state lands.
      useGameStateStore.getState().reset();
      replay.reset();
      const pairCode = urlSession.pairCode;
      const runner = useRunnerStore.getState();
      runner.setIdentity(pairCode ? null : urlSession.role, sessionName);
      runner.setPairingRole(null);
      runner.setPeerConnected(false);
      runner.setPeerPendingMove(null);
      useGameStateStore.getState().setChannel(urlSession.channel);
      useGameStateStore.getState().setTheme(urlSession.theme);

      const client = getWebSocketClient();
      // Companion pairing (#1): wraps the WS transport; tracks this device's surface/peer.
      const companionDevice = deviceTypeFromProfile(detectDeviceProfile());
      const savedResume = pairCode ? readCompanionResume(urlSession.channel, pairCode) : undefined;
      const companion = new CompanionSession({
        transport: { send: (t, d) => client.send(t, d) },
        deviceType: companionDevice,
        clientId: savedResume?.clientId,
      });
      setCompanionSession(companion);

      // Companion relay (#6): mirror transient view/intent to the paired peer. NEVER touches
      // GameStateStore — only RunnerStore view state.
      const relay = new CompanionRelay({
        transport: {
          send: (t, d) => {
            client.send(t, d);
          },
        },
        isPaired: () => companion.isPaired(),
      });
      setCompanionRelay(relay);
      const liveness = new LivenessMonitor();
      const callMesh = new CallMesh({
        selfId: companion.clientId,
        iceServers: readIceServers(),
        transport: {
          sendState: (state) => {
            client.send('callState', { ...state });
          },
          sendSignal: (to, signal) => {
            client.send('callSignal', { to, signal });
          },
        },
      });
      const disconnectCall = connectCallMesh(callMesh);

      // Inbound relay → apply to local view state. `applyingRemote` guards the outbound
      // subscription below so a mirrored value isn't immediately echoed back (ping-pong).
      let applyingRemote = false;
      relay.on('viewingAs', (role) => {
        applyingRemote = true;
        useRunnerStore.getState().setViewingAs(role);
        applyingRemote = false;
      });
      relay.on('pendingMove', (pm) => {
        useRunnerStore.getState().setPeerPendingMove(pm);
      });

      // Outbound relay: when this device's impersonation or pending move changes, send it.
      let lastViewingAs = useRunnerStore.getState().viewingAs;
      let lastPending = useRunnerStore.getState().pendingMove;
      const unsubRelay = useRunnerStore.subscribe(() => {
        const s = useRunnerStore.getState();
        if (s.viewingAs !== lastViewingAs) {
          lastViewingAs = s.viewingAs;
          if (!applyingRemote) relay.send('viewingAs', s.viewingAs);
        }
        if (s.pendingMove !== lastPending) {
          lastPending = s.pendingMove;
          relay.send('pendingMove', s.pendingMove);
        }
      });

      // Heartbeat (#12): ping the peer while paired; a checker flips peerConnected off when
      // no signal arrives within the liveness window so the UI can show "disconnected" and
      // move authority falls back to this (surviving) device.
      const pingTimer = window.setInterval(() => {
        if (companion.isPaired()) client.send('companionPing', {});
      }, 4000);
      const livenessTimer = window.setInterval(() => {
        if (!companion.isPaired()) return;
        const alive = liveness.isAlive(Date.now());
        const runner = useRunnerStore.getState();
        if (runner.peerConnected !== alive) {
          runner.setPeerConnected(alive);
          if (!alive) {
            runner.setPeerPendingMove(null);
            notifications.push('warning', t.phone.lost);
          }
        }
        if (!alive && pairCode) wakePhone();
      }, 2000);
      /** What a phone sent just before it was unpaired doesn't mean that it's still there. */
      const hearsPeer = () => {
        if (!companion.isPaired()) return false;
        liveness.markSeen(Date.now());
        useRunnerStore.getState().setPeerConnected(true);
        return true;
      };
      let syncVersion = 0;
      let resumedFromSnapshot = false;
      const endGame = ({ winner: hint }: { winner?: string }) => {
        const s = useGameStateStore.getState();
        const winner = deriveWinner(hint, s.players, s.moves, selectRules(s));
        s.setFinished(winner);
        const { escaped, captured, over } = t.toasts;
        notifications.push('capture', winner ? (winner === 'culprit' ? escaped : captured)(suspect()) : over);
      };
      /** What the server said about the end, until the whole board is there. */
      let announced: { winner?: string } | null = null;
      const syncGame = async (): Promise<void> => {
        const version = ++syncVersion;
        const known = useGameStateStore.getState().moves;
        const game = await getGame(urlSession.channel);
        if (game === undefined) await pause(ASK_AGAIN_MS);
        if (version !== syncVersion || game === null) return;
        // Nobody could say, or somebody has moved in the meantime and the answer may be from before that.
        if (!game || known !== useGameStateStore.getState().moves) return syncGame();
        const moves = game.moves ?? [];
        useGameStateStore.getState().applyServerState({
          ...game,
          // The stored turn can lag behind the move log.
          currentTurn: nextStep({ players: game.players, moves }, rulesFor(game.channel)).turn ?? 'culprit',
          isDoubleMove: !!moves[moves.length - 1]?.double,
        });
        if (announced) endGame(announced);
        announced = null;
      };
      useCallingCardStore.getState().enter(urlSession.channel);
      useSquadPinStore.getState().enter(urlSession.channel);
      client.setHandlers({
        onConnectionStatus: (status) => {
          useGameStateStore.getState().setConnection(status);
          if (status === 'connected') {
            if (!pairCode) void syncGame();
            return;
          }
          syncVersion += 1;
          resumedFromSnapshot = false;
          liveness.reset();
          companion.handleMessage('paired', {});
          const runner = useRunnerStore.getState();
          runner.setPeerConnected(false);
          runner.setPeerPendingMove(null);
          // A phone only gets back in with its computer, which may have left once the game was over.
          const { players, status: stage } = useGameStateStore.getState();
          if (pairCode && status === 'disconnected' && players.length > 0 && stage === 'active') void syncGame();
        },
        onUpdateGameState: (state) => {
          // Whatever answer is still on its way isn't needed any more, unless it brings the end.
          if (!announced) syncVersion += 1;
          const store = useGameStateStore.getState();
          const lines = describeCover(store.players, state.players ?? store.players, getTheme(store.theme));
          for (const { kind, message } of lines) notifications.push(kind, message);
          store.applyServerState(state);
        },
        onMakeMove: (m) => {
          const store = useGameStateStore.getState();
          if (m.aiDecision) store.recordAiDecision(m.aiDecision);
          const isThisMove = (move?: Move) =>
            move?.role === m.role &&
            move.position === m.position &&
            move.type === m.type &&
            !!move.secret === !!m.secret &&
            !!move.double === !!m.double;
          const { length } = store.moves;
          // A page has its own moves on the board before the server passes them on.
          // Servers from before this page don't say which place a move has.
          const place = m.after ?? (isThisMove(store.moves.at(-1)) ? length - 1 : length);
          const isEcho = isThisMove(store.moves[place]);
          if (!isEcho && place !== length) return void syncGame();
          // Whose turn it is comes with the last of the page's moves, such as the second half of a double.
          if (place < length - 1) return;
          // Only the first leg of a double carries `double`, so any other move ends it.
          store.setIsDoubleMove(!!m.double);
          if (!isEcho) {
            store.appendMove({
              role: m.role,
              type: m.type,
              position: m.position,
              secret: m.secret,
              double: m.double,
            });
            store.setPosition(m.role, m.position);
            store.decrementTickets(m.role, m.type, m.secret, m.double);
            const after = useGameStateStore.getState();
            const line = describeMove(m, after.moves, after.players, getTheme(after.theme), selectRules(after));
            notifications.push(line.kind, line.message, line.kind === 'info' ? 2800 : undefined);
          }
          if (m.role === 'culprit' && culpritEscaped(useGameStateStore.getState().moves, selectRules(store))) {
            store.setFinished('culprit');
            notifications.push('capture', t.toasts.escaped(suspect()));
          } else if (m.currentTurn) store.setCurrentTurn(m.currentTurn);
        },
        onCardHand: (cardsLeft) => useCallingCardStore.getState().deal(cardsLeft),
        onCardFound: (card) => useCallingCardStore.getState().discover(card),
        onSquadPins: hearPins,
        onEndGame: (payload) => {
          if (selectEnding(useGameStateStore.getState())) return endGame(payload);
          // A page that has just come in may lack part of the board, and the end screen keeps the one it starts with.
          announced = payload;
          void syncGame();
        },
        onJoinGame: ({ role, username }) => {
          const runner = useRunnerStore.getState();
          if (!role || role === runner.myRole) return;
          const line = describeJoin(role, username, getTheme(useGameStateStore.getState().theme));
          notifications.push(line.kind, line.message);
        },
        onNameSeat: hearName,
        onPresence: ({ members }) => {
          const store = useGameStateStore.getState();
          store.setOccupiedRoles(new Set(members.map((m) => m.role)));
          store.nameSeats(members);
          callMesh.syncRoster(members);
        },
        onCallSignal: ({ from, signal }) => {
          callMesh.handleSignal(from, signal);
        },
        onPairing: (type, data) => {
          if (pairCode && type === 'pairError') {
            setFailedPairCode(pairCode);
            return;
          }
          if (type === 'paired' && data.gameState) {
            // The socket sends pairReady after this handler returns.
            useGameStateStore.getState().applyServerState(data.gameState);
            resumedFromSnapshot = true;
            return;
          }

          companion.handleMessage(type, data);
          // Mirror this device's assigned surface into the runner store so the active
          // surface resolves to FPV (controller) or map (viewer).
          const surface = companion.surface();
          const role: SurfaceRole | null =
            surface === 'fpv-companion' ? 'controller' : surface === 'map-primary' ? 'viewer' : null;
          useRunnerStore.getState().setPairingRole(role);
          // A companion inherits the host's role from the `paired` message.
          if (type === 'paired' && data.role) {
            const runner = useRunnerStore.getState();
            if (runner.myRole !== data.role) {
              runner.setIdentity(data.role, runner.myName || sessionName);
            }
          }
          // Track peer connectivity for the heartbeat baseline (#12).
          if (type === 'paired') {
            const paired = companion.isPaired();
            useRunnerStore.getState().setPeerConnected(paired);
            if (paired) {
              liveness.markSeen(Date.now());
              if (pairCode) {
                setFailedPairCode(null);
                if (!resumedFromSnapshot) void syncGame();
              }
            } else {
              useRunnerStore.getState().setPeerPendingMove(null);
            }
          }
        },
        onCompanionRelay: (data) => {
          if (!hearsPeer()) return;
          relay.handleMessage(data as { kind: 'pendingMove' | 'viewingAs' | 'cameraHint'; payload: unknown });
        },
        onCompanionPing: () => {
          if (hearsPeer()) client.send('companionPong', {});
        },
        onCompanionPong: hearsPeer,
        onError: () => {
          // graceful: notify, keep mock state alive
          notifications.push('error', t.toasts.connection(useGameStateStore.getState().theme));
        },
      });
      client.connect({
        ...urlSession,
        name: sessionName,
        clientId: companion.clientId,
        deviceType: companionDevice,
        resume: savedResume,
      });
      const wakePhone = () => {
        if (document.hidden || !navigator.onLine) return;
        // Some phones suspend without emitting a hidden event, leaving a stale open socket.
        if (client.status() === 'connected' && companion.isPaired()) {
          if (liveness.isAlive(Date.now())) {
            client.send('companionPing', {});
            return;
          }
          client.suspend();
        }
        client.resume();
      };
      const onVisibilityChange = () => {
        if (document.hidden) client.suspend();
        else wakePhone();
      };
      const onOffline = () => client.suspend();
      if (pairCode) {
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('pageshow', wakePhone);
        window.addEventListener('focus', wakePhone);
        window.addEventListener('online', wakePhone);
        window.addEventListener('offline', onOffline);
        if (document.hidden) client.suspend();
      }

      return () => {
        syncVersion += 1;
        client.setHandlers({});
        client.disconnect();
        if (pairCode) {
          document.removeEventListener('visibilitychange', onVisibilityChange);
          window.removeEventListener('pageshow', wakePhone);
          window.removeEventListener('focus', wakePhone);
          window.removeEventListener('online', wakePhone);
          window.removeEventListener('offline', onOffline);
        }
        setCompanionSession(null);
        setCompanionRelay(null);
        window.clearInterval(pingTimer);
        window.clearInterval(livenessTimer);
        unsubRelay();
        disconnectCall();
        useGameStateStore.getState().reset();
        replay.reset();
      };
    }

    // No URL session — fallback mock (e.g. direct hit on /game/demo)
    const { localRole, localName } = initializeMockSession();
    useRunnerStore.getState().setIdentity(localRole, localName);
    return () => {
      useGameStateStore.getState().reset();
    };
  }, [needsJoin, urlSession, navigate]);

  const handleWorldError = useEffectEvent((canvas: HTMLCanvasElement, error: unknown) => {
    if (!onNoWebGL || canvas.getContext('webgl2')) throw error;
    onNoWebGL();
  });

  // Three.js setup — runs once
  useEffect(() => {
    const canvas = canvasRef.current;
    const fade = fadeRef.current;
    if (!canvas || !fade) return;
    // Hoisted function declarations below don't inherit the null-check narrowing.
    const fadeEl: HTMLDivElement = fade;

    let tier = chosenTier();
    let world: World;
    try {
      world = createWorld(canvas, { quality: tier });
    } catch (error) {
      handleWorldError(canvas, error);
      return;
    }
    worldRef.current = world;
    let street: Street | null = null;
    let ahead = 0;
    let clock = 0;
    const quietTime = () => clock - (clock % SIGNAL) + QUIET_AT;
    const stopTick = world.addTick((_, t, own) => {
      clock = t;
      if (!street?.group.visible) return;
      const start = visitStart.current;
      const rides = aboard?.vehicle.room?.gait === 'cycle';
      street.company.meet(!activeRide.current || rides ? world.camera.position : null, own, rides);
      street.tick(t + ahead, start === null ? 0 : (performance.now() - start) / 1000);
      if (street.company.rang()) ringTwice();
    });
    let visible: readonly VehicleHandle[] = [];
    let footing: Footing | null = null;
    let aboard: { vehicle: VehicleHandle; footing: Footing } | null = null;
    let cameIn: { vehicle: VehicleHandle; view?: Look } | null = null;
    let arrivedAt = Number.NEGATIVE_INFINITY;
    let sky: { atmosphere: string; theme: string; season: Season | null } | null = null;

    function orderFor(nodeId: number): StreetOrder {
      const runner = useRunnerStore.getState();
      const { theme } = useGameStateStore.getState();
      const viewer = runner.viewingAs ?? runner.myRole;
      return {
        nodeId,
        theme,
        quality: chosenTier(),
        river: replay.isActive() || viewer === 'culprit',
        time: timeOfYear(theme),
        styles: currentLook(runner.myRole, theme).vehicles,
      };
    }

    /** Must run before the street is built: paint and lamps take the light they find. */
    function dressSky({ nodeId, theme, quality, time }: StreetOrder) {
      if (quality !== tier) world.setQuality(quality);
      tier = quality;
      const next = { atmosphere: atmosphereFor(nodeId, theme), theme, season: time?.season ?? null };
      if (sky?.atmosphere !== next.atmosphere || sky.theme !== next.theme || sky.season !== next.season)
        world.setAtmosphere(next.atmosphere, time);
      sky = next;
    }

    function clearStreet(kept?: VehicleHandle) {
      street?.dispose(kept);
      street = null;
      visible = [];
      footing = null;
      cameIn = null;
    }

    function moveIn(next: Street) {
      street = next;
      ahead = 0;
      vehiclesRef.current = next.vehicles;
      setSceneVersion((v) => v + 1);
    }

    function rebuildScene(nodeId: number): Promise<void> {
      const before = street?.order;
      const order = orderFor(nodeId);
      clearStreet();
      dressSky(order);
      const next = atOnce(raiseStreet(world.scene, order));
      moveIn(next);
      if (before?.nodeId !== nodeId || before.theme !== order.theme)
        controls?.resetView(next.view.yaw, next.view.pitch);
      return raiseFog(next);
    }

    function keepDry(next: Street) {
      world.setRoofs(next.roofs());
      world.setShelter(
        next.group,
        next.vehicles.map(({ group }) => group)
      );
    }

    async function raiseFog(next: Street) {
      await world.prepare();
      if (worldRef.current !== world) return;
      if (street === next) {
        visible = next.vehicles;
        footing ??= next.ground();
        keepDry(next);
        if (!activeRide.current) getOut();
      }
      setStreetReady(true);
    }

    let controls: PovControls | null = null;

    function besideIt(): Standing | null {
      if (!cameIn || !controls?.standAt) return null;
      footing?.survey(Number.POSITIVE_INFINITY);
      return stepOut(cameIn.vehicle, footing, cameIn.view);
    }

    function getOut() {
      const standing = besideIt();
      if (!standing) return;
      controls?.standAt?.(standing);
      // Without the ground this was only a guess, so `cameIn` has to stay for the next call.
      if (footing) cameIn = null;
    }

    function wayBack(fromNode: number | null, kind: VehicleKind): VehicleHandle | undefined {
      const back = street?.vehicles.filter((h) => h.targetNodeId === fromNode) ?? [];
      return back.find((h) => h.kind === kind) ?? back[0];
    }

    async function rideOnFoot(vehicle: VehicleHandle, { signal }: AbortController, overlay: RideOverlay) {
      const from = street?.order.nodeId;
      const target = vehicle.targetNodeId;
      let next: Street | null = null;
      let ground: Footing | null = null;
      const changes: Promise<NextStop>[] = [];

      const reveal = () => {
        if (!next || next.group.visible) return;
        next.group.visible = true;
        ahead = quietTime() - clock;
        scrap(vehicle);
        keepDry(next);
      };

      const changeStreets = async (): Promise<NextStop> => {
        const order = orderFor(target);
        clearStreet(vehicle);
        dressSky(order);
        next = await inTurns(raiseStreet(world.scene, order, { hidden: true }), signal, BUILDING_MS);
        moveIn(next);
        ground = next.ground();
        footing = ground;
        await Promise.all([surveyed(ground, signal), world.prepareHidden([next.group], signal)]);
        const back = wayBack(from ?? null, vehicle.kind);
        if (!vehicle.travel && !back?.room) await tween(signal, FADE_MS, (t) => overlay.setFade(t));
        // Nobody stands anywhere yet in a street never ticked, and only a second tick tells who walks.
        for (const early of [0.5, 0]) next.tick(quietTime() - early, 0);
        return { back, vehicles: next.vehicles, footing: ground, crowd: next.company, reveal };
      };

      signal.addEventListener('abort', () => {
        if (activeRide.current?.signal === signal) overlay.setFade(1);
      });
      try {
        await (vehicle.travel ?? drive)({
          world,
          from,
          vehicle,
          parked: street?.vehicles ?? [],
          footing,
          crowd: street?.company,
          snowing: sky?.season === 'winter',
          signal,
          setPhase: overlay.setPhase,
          walkIn(carrier, floor) {
            aboard = { vehicle, footing: floor };
            visible = [];
            controls?.goAboard(carrier);
            controls?.enable();
          },
          turnBy: (yaw, pitch) => controls?.turnBy(yaw, pitch),
          changeStreets() {
            const change = changeStreets();
            changes.push(change);
            return change;
          },
        });
      } finally {
        // A trip that is skipped may come back while the next street is still going up.
        await Promise.allSettled(changes);
        if (signal.aborted) await drawn();
        aboard = null;
        if (street?.order.nodeId !== from) scrap(vehicle);
      }
      if (worldRef.current !== world) return;

      const ready = next ? null : rebuildScene(target);
      reveal();
      const back = wayBack(from ?? null, vehicle.kind);
      if (!signal.aborted && back && (vehicle.travel ?? back.room)) {
        controls?.goAboard(null);
        visible = street?.vehicles ?? [];
        world.setRoofs(street?.roofs() ?? []);
        arrivedAt = performance.now();
        return;
      }
      overlay.setFade(1);
      if (back) cameIn = { vehicle: back, view: street?.landmark };
      else if (street) controls?.resetView(street.view.yaw, street.view.pitch);
      await (next ? raiseFog(next) : ready);
      getOut();
      overlay.setFade(0, FADE_MS);
    }

    // The arrival ride comes in at the stop that leads back where we came from; if the
    // graph is asymmetric, fall back to the compass arm pointing at the previous node.
    function arrivalAnchor(
      back: VehicleHandle | undefined,
      fromNode: number | null,
      toNode: number,
      kind: VehicleKind
    ): ArrivalAnchor | undefined {
      if (fromNode == null) return undefined;
      if (back) {
        const position = new THREE.Vector3();
        back.group.getWorldPosition(position);
        const forward = back.rideForwardLocal.clone().applyQuaternion(back.group.quaternion).negate();
        const arrival = { kind: back.kind, position, forward, stepOut: besideIt };
        if (back.kind === 'underground') return { ...arrival, room: back.tunnelStyle?.room };
        return { ...arrival, hide: back };
      }
      const from = getNode(fromNode);
      const to = getNode(toNode);
      if (!from || !to) return undefined;
      const arm = DIRECTION_FORWARD[compassFromDelta(from.x - to.x, from.y - to.y)];
      return {
        kind: kind === 'underground' ? 'taxi' : kind,
        position: arm.clone().multiplyScalar(11),
        forward: arm.clone().negate(),
      };
    }

    async function onVehicleClick(v: VehicleHandle) {
      if (activeRide.current) return;
      // Use the impersonated role for the actual move — impersonation IS seat-takeover.
      const runner = useRunnerStore.getState();
      const role = runner.viewingAs ?? myRoleRef.current;
      if (!role) {
        flashInvalid();
        return;
      }
      if (!isMyTurnRef.current) {
        flashInvalid();
        playSfx('invalid-move');
        const { currentTurn, players, theme } = useGameStateStore.getState();
        const theirs = personOnBoard(currentTurn, players, getTheme(theme));
        notifications.push('warning', t.toasts.notYourTurn(theirs));
        return;
      }

      const tour = useTourStore.getState();
      const leg = selectLeg(tour);
      if (useTouch && tour.step && !leg) return;
      if (leg && !isOnLeg(leg, v)) {
        const to = { node: leg.to, theme: getTheme(useGameStateStore.getState().theme).id };
        notifications.push('info', wording().tour.walk.wrongRide(to));
        return;
      }

      // Give the desktop control while the phone is away and recheck at the end of
      // the ride in case the phone reattached during the animation.
      const companionSession = getCompanionSession();
      const wsClient = companionSession ? getWebSocketClient() : null;
      const canCommitFromDevice = () =>
        !companionSession ||
        new MoveAuthority().canCommit({
          myClientId: companionSession.clientId,
          mySurface: companionSession.surface(),
          peerPresent: useRunnerStore.getState().peerConnected,
          myRole: role,
          currentTurn: useGameStateStore.getState().currentTurn,
        });

      if (wsClient && !wsClient.isCompanionReady()) return;
      if (!canCommitFromDevice()) {
        flashInvalid();
        notifications.push('warning', t.phone.moveThere);
        return;
      }

      const specials = () => {
        const { pendingSecret, pendingDouble } = useRunnerStore.getState();
        const { currentTurn, players } = useGameStateStore.getState();
        const secret = role === 'culprit' && (pendingSecret || v.kind === 'river');
        const double = role === 'culprit' && pendingDouble;
        const verdict = validateMove(
          { role, targetNodeId: v.targetNodeId, transport: v.kind as MoveType, secret, double },
          { currentTurn, players }
        );
        if (verdict.ok) return { secret, double };
        flashInvalid();
        playSfx('invalid-move');
        notifications.push('warning', t.refusals[verdict.reason]);
        return null;
      };
      if (!specials()) return;

      const ride = new AbortController();
      activeRide.current = ride;
      if (useTouch && leg) setTourRide(ride);
      const { journeyMode } = runner;
      const overlay = makeRideOverlay(fadeEl, ride.signal);
      const target = v.targetNodeId;
      const kind = v.kind as MoveType;

      const fromNode = street?.order.nodeId ?? null;
      const { channel: startingChannel, moves: startingMoves } = useGameStateStore.getState();
      try {
        foldMobileMoves();
        controls?.disable();
        const present = journeyMode === 'cinematic' && selectActiveSurface(runner) === 'fpv';
        const onFoot = present && Boolean(v.travel ?? v.room);
        if (present && !standsIn(v, world.camera.position)) await stepInside(world.camera, v, ride.signal);
        if (activeRide.current !== ride) return;
        // A ticket can still be taken out or put back on the way to the vehicle.
        const taken = specials();
        if (!taken) return;
        const { secret: useSecret, double: useDouble } = taken;
        // Only the FIRST leg of a double move carries the `double` flag — the backend's
        // getNextRole(role, true) leaves the turn on the culprit. The SECOND leg has
        // double=false so the turn advances to detective1. (My earlier code tagged both
        // legs, which kept the turn stuck on culprit forever.)
        const tagDouble = useDouble;
        if (journeyMode === 'cinematic') {
          setRiding(true);
          useJourneyStore
            .getState()
            .board({ ride: v.kind, role, destination: target, secret: useSecret, onFoot }, ride);
        }
        const setting =
          chosenTier() === 'high' ? { theme: useGameStateStore.getState().theme, hushed: useSecret } : undefined;
        const swapScene = () => {
          if (activeRide.current !== ride) return;
          void rebuildScene(target);
          const vehicle = wayBack(fromNode, v.kind);
          if (vehicle) cameIn = { vehicle, view: street?.landmark };
          if (journeyMode !== 'cinematic' || ride.signal.aborted) return;
          const anchor = arrivalAnchor(vehicle, fromNode, target, v.kind);
          if (anchor && street?.landmark) anchor.establishingShot = true;
          return anchor;
        };
        if (onFoot) await rideOnFoot(v, ride, overlay);
        else await playRide(world, v, overlay, journeyMode, swapScene, setting, street?.vehicles);
        if (activeRide.current !== ride) return;
        getOut();

        const move = {
          role,
          type: kind,
          position: target,
          secret: useSecret || undefined,
          double: tagDouble || undefined,
        } satisfies Move;
        const taunt = role === 'culprit' ? useCallingCardStore.getState().armed : null;
        const store = useGameStateStore.getState();
        const start = store.players.find((player) => player.role === role)?.position;
        if (
          wsClient &&
          (store.channel !== startingChannel ||
            store.moves.length !== startingMoves.length ||
            !canCommitFromDevice() ||
            !wsClient.send('makeMove', {
              role,
              type: kind,
              position: target,
              secret: useSecret,
              double: tagDouble,
              after: store.moves.length,
              start,
              ...(taunt && { taunt }),
            }))
        ) {
          if (start != null) {
            overlay.setFade(1);
            await drawn();
            if (worldRef.current !== world) return;
            await rebuildScene(start);
            overlay.setFade(0, FADE_MS);
          }
          return;
        }
        if (taunt) useCallingCardStore.getState().played();
        store.appendMove(move);
        store.setPosition(role, target);
        store.decrementTickets(role, kind, useSecret, tagDouble);
        playSfx('ticket-spent');
        if (!useSecret) {
          const me = useGameStateStore.getState().players.find((p) => p.role === role);
          if (me) {
            const newCount = kind === 'taxi' ? me.taxiTickets : kind === 'bus' ? me.busTickets : me.undergroundTickets;
            if (newCount > 0 && newCount <= 2) playSfx('low-ticket-warning');
          }
        }

        const movesNow = useGameStateStore.getState().moves;
        const rules = selectRules(store);
        if (role === 'culprit' && isRevealRound(culpritMoveCount(movesNow), rules)) {
          const report = describeMove(move, movesNow, store.players, getTheme(store.theme), rules);
          notifications.push(report.kind, report.message);
        }

        const { players } = useGameStateStore.getState();
        const caught = isCapture(
          { role, targetNodeId: target, transport: kind },
          { currentTurn: store.currentTurn, players }
        );
        if (caught) playSfx('capture');
        store.setIsDoubleMove(useDouble);
        if (wsClient) {
          // The server's answer can take a while, and "your turn" would invite a second move.
          // The end waits for it too: it goes on the player's record, and this move may yet get lost.
          store.setCurrentTurn(nextStep({ players, moves: movesNow }, rules).turn ?? pickNextTurn(role));
        } else if (caught) {
          store.setFinished(role);
          notifications.push('capture', t.toasts.captured(suspect()));
        } else if (role === 'culprit' && culpritEscaped(movesNow, rules)) {
          store.setFinished('culprit');
          notifications.push('capture', t.toasts.escaped(suspect()));
        } else if (!useDouble && !(useTouch && leg)) {
          // Keep the visitor's turn between guided taps. Other demos simulate the wait.
          store.setCurrentTurn(pickNextTurn(role));
        }

        // Auto-clear the toggles so the next click doesn't reuse them by accident.
        useRunnerStore.getState().setPendingSecret(false);
        useRunnerStore.getState().setPendingDouble(false);

        // Replay snapshot: record after each culprit move so the post-game scrubber has
        // an entry per round. Snapshots capture the public moves + player roster +
        // Mr. X's *actual* position (only fully known to the culprit & post-game).
        if (role === 'culprit') {
          const s = useGameStateStore.getState();
          const snapshot = {
            turnIndex: s.moves.filter((m) => m.role === 'culprit').length - 1,
            moves: s.moves.map((m) => ({ ...m })),
            players: s.players.map((p) => ({ ...p })),
            culpritActualPosition: target,
          };
          replay.record(snapshot, rules);
        }
      } catch (error) {
        if (error !== LEFT) {
          overlay.setFade(0, FADE_MS);
          throw error;
        }
      } finally {
        if (activeRide.current === ride) {
          activeRide.current = null;
          if (useTouch && leg) setTourRide(null);
          if (journeyMode === 'cinematic') {
            useJourneyStore.getState().finish();
            setRiding(false);
          }
          controls?.enable();
          maybeRebuild();
        }
      }
    }

    function flashInvalid() {
      fadeEl.style.transition = 'background 80ms ease';
      fadeEl.style.background = 'rgba(255, 50, 50, 0.25)';
      setTimeout(() => {
        fadeEl.style.transition = 'background 400ms ease';
        fadeEl.style.background = 'rgba(0,0,0,0)';
      }, 80);
    }

    vehicleClickRef.current = onVehicleClick;

    const groundUnderfoot = (): Ground => {
      if (aboard) return INDOOR_GROUND[aboard.vehicle.kind];
      const indoors = visible.find((vehicle) => vehicle.entrance?.solids && isInside(vehicle, world.camera.position));
      if (indoors) return INDOOR_GROUND[indoors.kind];
      const { x, z } = world.camera.position;
      const piers = Object.values(street?.berths ?? {});
      if (piers.some((berth) => Math.hypot(berth.x - x, berth.z - z) < PIER_REACH)) return 'wood';
      return sky?.season === 'winter' ? 'snow' : 'stone';
    };
    const controlsOpts = {
      canvas,
      camera: world.camera,
      getVehicles: () => visible,
      onVehicleClick: (v: VehicleHandle) => {
        // Many click on arrival to catch the mouse, and would be off again at once.
        if ((useTouch && selectLeg(useTourStore.getState())) || performance.now() - arrivedAt > SETTLING_MS)
          void onVehicleClick(v);
      },
      onUse: (seen: VehicleHandle | null) => {
        if (seen) void onVehicleClick(seen);
      },
      onTorch: () => torchRef.current(),
      onFootfall: (kind: Footfall, force: number) => {
        if (kind === 'step') minimap.current?.footstep();
        footsteps.current?.fall(groundUnderfoot(), force, kind === 'land');
      },
      getFeel: () => useRunnerStore.getState().feel,
      onHoverChange: (v: VehicleHandle | null) => {
        aimedRef.current = v;
        setHoveredKind(v?.kind ?? null);
        if (v && selectActiveSurface(useRunnerStore.getState()) === 'fpv') focusTick();
      },
      addTick: (tick: (dt: number) => void) => world.addTick((_, __, own) => tick(own)),
      isCovered: () => {
        const runner = useRunnerStore.getState();
        return runner.revealing || selectActiveSurface(runner) !== 'fpv';
      },
      getFooting: () => aboard?.footing ?? footing,
      getCompany: () => (aboard ? null : (street?.company ?? null)),
    };
    // Pointer lock is unavailable on touch devices — mount touch controls there instead.
    const useTouch = isTouchPrimary(detectDeviceProfile());
    setTouchMode(useTouch);
    if (useTouch) {
      const touch = createTouchControls(controlsOpts);
      controls = touch;
      legsRef.current = touch;
    } else controls = createPovControls(controlsOpts);
    let lit = false;
    torchRef.current = () => {
      lit = !lit;
      world.setTorch(lit);
      setTorchLit(lit);
      playSfx(lit ? 'torch-on' : 'torch-off');
    };

    // Pointer-lock state — tracks whether the canvas owns the cursor. HUD overlays
    // (Crosshair, VehicleLabels, Hud) gate visibility on this so they only appear
    // during true FPV engagement (not during Intro / ride cinematic).
    const pointerLockHandler = () => {
      setPointerLocked(document.pointerLockElement === canvas);
    };
    document.addEventListener('pointerlockchange', pointerLockHandler);

    const keyHandler = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (activeRide.current || document.pointerLockElement !== canvas) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const runner = useRunnerStore.getState();
      if (runner.revealing || selectActiveSurface(runner) !== 'fpv') return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        target.closest('button, a, input, textarea, select, [contenteditable="true"]')
      )
        return;
      e.preventDefault();
      runner.toggleSurface();
      playSfx('map-open');
      document.exitPointerLock();
    };
    window.addEventListener('keydown', keyHandler);

    const stands = (nodeId: number) => {
      const { theme, status } = useGameStateStore.getState();
      const order = street?.order;
      if (order?.nodeId !== nodeId || order.theme !== theme) return false;
      // A rebuild would freeze the film that covers the street.
      const hidden = status === 'finished' || useRunnerStore.getState().revealing;
      return hidden || (chosenTier() === order.quality && timeOfYear(theme)?.season === order.time?.season);
    };

    async function enterWorld(theme: string) {
      await loadWorld(theme);
      if (worldRef.current === world) maybeRebuild();
    }

    // Build the scene whenever the VIEWER (myRole or impersonated detective) moves or
    // their identity becomes known. In REPLAY mode, route to the snapshot's culprit
    // position instead — the scrubber drives the FPV.
    const maybeRebuild = () => {
      if (activeRide.current) return; // don't yank the scene out from under a ride animation
      const { theme } = useGameStateStore.getState();
      if (!hasWorld(theme)) {
        void enterWorld(theme);
        return;
      }
      if (replay.isActive()) {
        const snap = replay.current();
        const pos = snap?.culpritActualPosition;
        if (pos == null || stands(pos)) return;
        void rebuildScene(pos);
        return;
      }
      const runner = useRunnerStore.getState();
      const role = runner.viewingAs ?? runner.myRole;
      if (!role) return;
      const me = useGameStateStore.getState().players.find((p) => p.role === role);
      if (!me || stands(me.position)) return;
      void rebuildScene(me.position);
    };

    const unsubGame = useGameStateStore.subscribe(maybeRebuild);
    const unsubRunner = useRunnerStore.subscribe(maybeRebuild);
    const unsubReplay = replay.subscribe(maybeRebuild);

    // Synchronous initial check — both stores may already be populated by the session-init useEffect
    maybeRebuild();

    return () => {
      const ride = activeRide.current;
      activeRide.current = null;
      worldRef.current = null;
      ride?.abort(LEFT);
      if (ride) useJourneyStore.getState().finish();
      unsubGame();
      unsubRunner();
      unsubReplay();
      window.removeEventListener('keydown', keyHandler);
      document.removeEventListener('pointerlockchange', pointerLockHandler);
      stopTick();
      controls?.detach();
      legsRef.current = null;
      street?.dispose();
      world.destroy();
    };
  }, []);

  // After the effect that creates the world, or a second game as Mr. X would find none to light.
  useManhuntStreet(worldRef, myPosition, theme);

  useEffect(() => {
    worldRef.current?.setCovered(activeSurface !== 'fpv' && myPosition !== null && !riding);
    worldRef.current?.holdDetail(riding);
  }, [activeSurface, myPosition, riding]);

  // Bridge a map-click into the existing three.js vehicle-click pipeline by matching
  // the connection's (kind, targetNodeId) to the live VehicleHandle. All move logic
  // — validation, optimistic apply, WS send, ticket decrement — is reused untouched.
  const handleMapClick = (conn: Connection) => {
    const v = vehiclesRef.current.find((h) => h.kind === conn.kind && h.targetNodeId === conn.targetNodeId);
    if (!v) return;
    vehicleClickRef.current?.(v);
  };

  const getLegs = useCallback(() => legsRef.current, []);
  const switchTorch = useCallback(() => torchRef.current(), []);
  const highlightedRef = useRef<VehicleHandle | null>(null);
  const aimedRef = useRef<VehicleHandle | null>(null);
  const getVehicles = useCallback(() => vehiclesRef.current, []);
  const tourStep = useTourStore((s) => s.step);
  const leg = useTourStore(selectLeg);
  const touchTour = touchMode && tourStep !== null;
  const getSigned = useCallback(
    () => (leg ? vehiclesRef.current.filter((vehicle) => isOnLeg(leg, vehicle)) : vehiclesRef.current),
    [leg]
  );
  const getAimed = useCallback(() => aimedRef.current, []);
  const getMarked = useCallback(
    () => (highlightedRef.current === aimedRef.current ? null : highlightedRef.current),
    []
  );
  const pickVehicle = useCallback((vehicle: VehicleHandle) => vehicleClickRef.current?.(vehicle), []);
  const handleMoveHighlight = useCallback((conn: Connection | null) => {
    highlightedRef.current?.setHover(false);
    highlightedRef.current = conn
      ? (vehiclesRef.current.find((h) => h.kind === conn.kind && h.targetNodeId === conn.targetNodeId) ?? null)
      : null;
    highlightedRef.current?.setHover(true);
  }, []);

  // FPV is the active surface (street view). When false, the strategic map owns the
  // viewport. During a ride the cinematic always plays on the FPV canvas, so the map
  // surface hides itself rather than unmounting (keeps Google Maps warm).
  const isFpv = activeSurface === 'fpv';
  const landmark = isFpv ? landmarkScene(myPosition) : null;
  const playing = useGameStateStore(selectPlaying);
  const outside = isFpv && playing && !showIntro && !riding;
  const onFoot = useJourneyStore(selectOnFoot);
  const activeLandmark = outside ? landmark : null;
  const streetTune = useLandmarkAudio(activeLandmark, theme, visitStart);
  // FPV is "engaged" (labels up) once past the intro. With the mouse released, they can be clicked.
  const fpvEngaged = pointerLocked || !showIntro;
  const introOpen = isFpv && !fpvEngaged && !riding;
  const enterStreet = () => {
    setShowIntro(false);
    // Pointer lock only applies to mouse controls; touch engages immediately.
    if (!touchMode) canvasRef.current?.requestPointerLock();
  };
  useCalmStreet(isFpv && fpvEngaged, riding, onFoot);

  // On-map replay (#11): when the post-game scrubber is active, drive the strategic map
  // from the current snapshot (per-turn positions, Mr. X fully revealed) instead of live
  // state. `useReplay()` re-renders on scrub so `replay.current()` reads the active turn.
  const replayView = useReplay();
  const replaySnap = replayView.isActive ? replay.current() : null;
  const mapPlayers = replaySnap ? replaySnap.players : players;
  const awaitingPhonePair = !!urlSession?.pairCode && !peerConnected;
  const mapCurrentNodeId = replaySnap ? (replaySnap.culpritActualPosition ?? myPosition ?? 1) : myPosition;
  const mapCulpritMoveCount = replaySnap ? replaySnap.turnIndex + 1 : moves.filter((m) => m.role === 'culprit').length;

  return (
    <>
      {/* FPV canvas — full-screen, owns the cursor when pointer-locked. */}
      <canvas
        ref={canvasRef}
        style={{ position: 'fixed', inset: 0, zIndex: 0, cursor: 'crosshair', touchAction: 'none' }}
      />
      {needsJoin && urlSession && (
        <JoinOverlay
          channel={urlSession.channel}
          onJoin={() => {
            /* navigate happens inside */
          }}
        />
      )}
      {!needsJoin && <SquadLobby onStart={() => getWebSocketClient().send('fillSeats', {})} />}
      {(isFpv || riding) && myPosition !== null && <StreetWait ready={streetReady} theme={theme} />}
      {/* FPV-surface HUD — only while street view owns the viewport. */}
      {isFpv && (
        <>
          {!touchTour && myPosition !== null && (
            <Hud
              nodeId={myPosition}
              nodeName={nodeDisplayName(myPosition, theme)}
              tickets={tickets}
              showLookHint={!touchMode && !pointerLocked && !showIntro && !riding}
            />
          )}
          {outside &&
            streetReady &&
            !tourStep &&
            !revealing &&
            !replayView.isActive &&
            !needsJoin &&
            !awaitingPhonePair &&
            viewerRole &&
            myPosition !== null && (
              <StreetMinimap
                ref={minimap}
                currentNodeId={myPosition}
                viewerRole={viewerRole}
                players={players}
                connections={mapConnections}
                tickets={tickets}
                blocked={blocked}
                secretArmed={secretArmed}
              />
            )}
          <Crosshair pointerLocked={pointerLocked} hoveredKind={hoveredKind} hidden={riding || !pointerLocked} />
          {!touchTour && (
            <VehicleLabels
              world={worldRef.current}
              sceneVersion={sceneVersion}
              getVehicles={getSigned}
              hidden={riding || !fpvEngaged}
              tickets={tickets}
              blocked={blocked}
              secretArmed={secretArmed}
              specials={myRole === 'culprit'}
              prompt={touchMode ? 'tap' : pointerLocked ? 'keys' : null}
              getMarked={getMarked}
              onVehicleClick={
                gameStatus === 'active' && isMyTurn && !awaitingPhonePair && !replayView.isActive
                  ? pickVehicle
                  : undefined
              }
            />
          )}
          {touchMode && streetReady && (outside || onFoot) && (
            <TouchStick getLegs={getLegs} torchLit={torchLit} onTorch={switchTorch} />
          )}
          {!touchMode && !introOpen && <KeyCard />}
          {introOpen &&
            (tourStep ? (
              <TourWelcome
                onBegin={enterStreet}
                onPictures={() => navigate({ hash: PICTURES })}
                onLeave={() => navigate('/')}
              />
            ) : (
              <Intro theme={theme} touch={touchMode} onDismiss={enterStreet} />
            ))}
        </>
      )}
      {/* Strategic map as the primary surface (desktop default). Stays mounted while
       *  the map is active and hides during a ride so the FPV cinematic shows through. */}
      {!isFpv && mapCurrentNodeId != null && (
        <MapSurface
          currentNodeId={mapCurrentNodeId}
          touchTour={touchTour}
          connections={replaySnap ? [] : mapConnections}
          isMyTurn={gameStatus === 'active' && !replayView.isActive && !riding && isMyTurn && !awaitingPhonePair}
          currentTurnRole={currentTurn}
          viewerRole={replaySnap ? 'culprit' : viewerRole}
          players={mapPlayers}
          culpritMoveCount={mapCulpritMoveCount}
          tickets={tickets}
          blocked={blocked}
          secretArmed={secretArmed}
          hidden={riding}
          isReplay={replayView.isActive}
          onConnectionClick={handleMapClick}
        />
      )}
      {unreachable && !needsJoin && !urlSession?.pairCode && <ServerWait floating onCancel={() => navigate('/')} />}
      {!touchTour && gameStatus === 'active' && !replayView.isActive && !riding && !needsJoin && !introOpen && (
        <DestinationList
          key={activeSurface}
          connections={mapConnections}
          tickets={tickets}
          blocked={blocked}
          secretArmed={secretArmed}
          canMove={isMyTurn && !awaitingPhonePair}
          surface={isFpv ? 'fpv' : 'map'}
          touch={touchMode}
          onPick={handleMapClick}
          onHighlight={handleMoveHighlight}
        />
      )}
      {awaitingPhonePair && (
        <div style={phonePairStatus} role="status">
          {failedPairCode === urlSession?.pairCode ? t.phone.pairAgain : t.phone.connecting}
        </div>
      )}
      {myRole === 'detective1' && new URLSearchParams(location.search).get('guide') === '1' && (
        <FirstGameTips
          key={seatChannel}
          turn={moves.filter((move) => move.role === myRole).length}
          ready={
            gameStatus === 'active' &&
            isMyTurn &&
            !replayView.isActive &&
            !riding &&
            !needsJoin &&
            !introOpen &&
            !revealing &&
            !awaitingPhonePair
          }
        />
      )}
      {tourStep && !introOpen && (
        <TourGuide
          world={worldRef.current}
          getVehicles={getVehicles}
          getAimed={getAimed}
          isOut={streetReady && !showIntro}
          onWander={enterStreet}
          touch={touchTour ? { board: pickVehicle, ride: tourRide } : undefined}
        />
      )}
      <HudShell streetTune={streetTune} introOpen={introOpen} guided={tourStep !== null} touchTour={touchTour} />
      <StreetSounds node={outside && !landmark ? myPosition : null} />
      <JourneyView />
      <div
        ref={fadeRef}
        data-testid="fade"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0)',
          pointerEvents: 'none',
          transition: 'background 400ms ease',
          zIndex: 10,
        }}
      />
    </>
  );
}

const phonePairStatus: React.CSSProperties = {
  position: 'fixed',
  bottom: 64,
  left: '50%',
  transform: 'translateX(-50%)',
  width: 'max-content',
  maxWidth: 'calc(100% - 32px)',
  padding: '8px 12px',
  borderRadius: 12,
  background: '#17191e',
  color: '#fff',
  fontSize: 13,
  textAlign: 'center',
  zIndex: 32,
};

function ringTwice() {
  playSfx('bicycle-bell');
  window.setTimeout(() => playSfx('bicycle-bell'), 130);
}

function chosenTier() {
  const { graphicsQuality, deviceType } = useRunnerStore.getState();
  return resolveQualityTier(graphicsQuality, deviceType);
}

function makeRideOverlay(el: HTMLDivElement, signal: AbortSignal) {
  return {
    signal,
    setFade(alpha: number, transitionMs = 0) {
      el.style.transition = transitionMs ? `background ${transitionMs}ms ease-out` : 'none';
      el.style.background = `rgba(8, 6, 4, ${alpha})`;
    },
    setPhase: useJourneyStore.getState().setPhase,
  };
}

function pickNextTurn(current: string): import('@yard/shared-utils').RoleType {
  const order: import('@yard/shared-utils').RoleType[] = [
    'culprit',
    'detective1',
    'detective2',
    'detective3',
    'detective4',
    'detective5',
  ];
  const i = order.indexOf(current as import('@yard/shared-utils').RoleType);
  return order[(i + 1) % order.length];
}
