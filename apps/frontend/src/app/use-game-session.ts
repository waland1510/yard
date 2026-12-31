import { type Move, nextStep, rulesFor } from '@yard/shared-utils';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { characterPerson } from '../core/cast';
import { detectDeviceProfile, deviceTypeFromProfile, type SurfaceRole } from '../core/device-surface';
import { describeCover, describeJoin, describeMove } from '../core/move-feed';
import { culpritEscaped, deriveWinner } from '../core/move-validator';
import { notifications } from '../core/notification-service';
import { replay } from '../core/replay-singleton';
import { getTheme } from '../core/theme-registry';
import { TOUR_CHANNEL } from '../core/tour-walk';
import { hearName } from '../hud/rename-seat';
import { wording } from '../i18n/wording';
import { CallMesh } from '../net/call-mesh';
import { CompanionRelay, setCompanionRelay } from '../net/companion-relay';
import { readCompanionResume } from '../net/companion-resume-storage';
import { CompanionSession, setCompanionSession } from '../net/companion-session';
import { readIceServers } from '../net/ice-servers';
import { LivenessMonitor } from '../net/liveness-monitor';
import { getGame } from '../net/rest-client';
import { pause } from '../net/server-wait';
import { getWebSocketClient } from '../net/websocket-singleton';
import { connectCallMesh } from '../stores/call-store';
import { useCallingCardStore } from '../stores/calling-card-store';
import { selectEnding, selectRules, useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { useTourStore } from '../stores/tour-store';
import { initializeMockSession, isShowcase } from './mock-session';
import { hearPins } from './squad-pins';
import type { UrlSession } from './url-params';

const t = wording().table;
const ASK_AGAIN_MS = 5000;
const suspect = () => characterPerson(getTheme(useGameStateStore.getState().theme), 'culprit');

interface UseGameSessionOptions {
  needsJoin: boolean;
  urlSession: UrlSession | null;
  onPairCodeFailed: (code: string | null) => void;
}

/** Connects mock/tour/live sessions, companion pairing, relay, liveness heartbeat, and call mesh. */
export function useGameSession({ needsJoin, urlSession, onPairCodeFailed }: UseGameSessionOptions): void {
  const navigate = useNavigate();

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
        transport: { send: (type, data) => client.send(type, data) },
        deviceType: companionDevice,
        clientId: savedResume?.clientId,
      });
      setCompanionSession(companion);

      // Companion relay (#6): mirror transient view/intent to the paired peer. NEVER touches
      // GameStateStore — only RunnerStore view state.
      const relay = new CompanionRelay({
        transport: {
          send: (type, data) => {
            client.send(type, data);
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
            onPairCodeFailed(pairCode);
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
                onPairCodeFailed(null);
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
  }, [needsJoin, urlSession, navigate, onPairCodeFailed]);
}
