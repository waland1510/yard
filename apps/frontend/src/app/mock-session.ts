// Initializes a mock single-player session so the FPV stays playable when there's no
// backend or no URL session. The mock fills the same stores the real WS handlers would —
// downstream UI doesn't branch on mode.

import {
  aiUsername,
  CARDS_PER_GAME,
  type FoundCard,
  FULL_GAME,
  type Player,
  placePin,
  type RoleType,
  tauntsFor,
} from '@yard/shared-utils';
import { CARD_DEMO_CHANNEL, cardDemoState, demoCard } from '../core/calling-card-demo';
import { CASE_REVIEW_DEMO_CHANNEL, caseReviewDemoState } from '../core/case-review-demo';
import { GETAWAY_DEMO_CHANNEL, getawayDemoState } from '../core/getaway-demo';
import { MANHUNT_DEMO_CHANNEL, manhuntDemoState, nextPursuit } from '../core/manhunt-demo';
import {
  BAKER_STREET,
  BANK,
  BATTERSEA,
  BOND_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  HOLBORN,
  HYDE_PARK,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  NATURAL_HISTORY_MUSEUM,
  NOTTING_HILL,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  pickDemoStartingNode,
  REGENTS_PARK,
  SOMERSET_HOUSE,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
  WATERLOO,
  WESTMINSTER,
} from '../core/map-data';
import { culpritMoveCount } from '../core/move-validator';
import { REVEAL_DEMO_CHANNEL, revealDemos } from '../core/reveal-demo';
import { demoPins, PIN_DEMO_CHANNEL, pinDemoState } from '../core/squad-pin-demo';
import { TOUR_CHANNEL, TOUR_LEGS, tourState } from '../core/tour-walk';
import { useCallingCardStore } from '../stores/calling-card-store';
import { useGameStateStore } from '../stores/game-state-store';
import { useRunnerStore } from '../stores/runner-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { hearPins } from './squad-pins';

const PREVIEW_NODES = new Map([
  ['mock-somerset-house', SOMERSET_HOUSE],
  ['mock-battersea', BATTERSEA],
  ['mock-notting-hill', NOTTING_HILL],
  ['mock-natural-history-museum', NATURAL_HISTORY_MUSEUM],
  ['mock-chinatown', CHINATOWN],
  ['mock-hyde-park', HYDE_PARK],
  ['mock-buckingham-palace', BUCKINGHAM_PALACE],
  ['mock-trafalgar-square', TRAFALGAR_SQUARE],
  ['mock-covent-garden', COVENT_GARDEN],
  ['mock-camden-market', CAMDEN_MARKET],
  ['mock-westminster', WESTMINSTER],
  ['mock-mile-end', MILE_END],
  ['mock-marylebone', MARYLEBONE],
  ['mock-holborn', HOLBORN],
  ['mock-bond-street', BOND_STREET],
  ['mock-waterloo', WATERLOO],
  ['mock-liverpool-street', LIVERPOOL_STREET],
  ['mock-bank', BANK],
  ['mock-st-pauls', ST_PAULS],
  ['mock-tower-bridge', TOWER_BRIDGE],
  ['mock-tower-hill', TOWER_HILL],
  ['mock-baker-street', BAKER_STREET],
  ['mock-piccadilly-circus', PICCADILLY_CIRCUS],
  ['mock-leicester-square', LEICESTER_SQUARE],
  ['mock-oxford-circus', OXFORD_CIRCUS],
  ['mock-kings-cross', KINGS_CROSS],
  ['mock-regents-park', REGENTS_PARK],
]);

const DEMO_CHANNELS: ReadonlySet<string> = new Set([
  ...PREVIEW_NODES.keys(),
  CARD_DEMO_CHANNEL,
  CASE_REVIEW_DEMO_CHANNEL,
  GETAWAY_DEMO_CHANNEL,
  MANHUNT_DEMO_CHANNEL,
  PIN_DEMO_CHANNEL,
  REVEAL_DEMO_CHANNEL,
  TOUR_CHANNEL,
]);

/** The demos made to be looked at, as opposed to a game that never reached a server. */
export const isShowcase = (channel: string) => DEMO_CHANNELS.has(channel);

const DEMO_LEAD_IN_MS = 2500;
const DEMO_SPACING_MS = 13_000;

function playRevealDemos() {
  const store = useGameStateStore.getState();
  revealDemos().forEach(({ state, sighting }, i) => {
    const stage = () => {
      store.applyServerState(state);
      window.setTimeout(() => {
        if (useGameStateStore.getState().moves !== staged) return;
        store.appendMove(sighting);
        store.setPosition('culprit', sighting.position);
        store.setCurrentTurn('detective1');
      }, DEMO_LEAD_IN_MS);
      const staged = useGameStateStore.getState().moves;
    };
    if (i === 0) return stage();
    window.setTimeout(() => {
      if (useGameStateStore.getState().channel === REVEAL_DEMO_CHANNEL) stage();
    }, i * DEMO_SPACING_MS);
  });
}

const PURSUIT_STEP_MS = 1300;
const TURNS: readonly RoleType[] = ['culprit', 'detective1', 'detective2', 'detective3', 'detective4', 'detective5'];

function playManhuntDemo() {
  const step = () => {
    const { channel, currentTurn, status, players, ...store } = useGameStateStore.getState();
    if (channel !== MANHUNT_DEMO_CHANNEL || status !== 'active' || currentTurn === 'culprit') return;
    const move = nextPursuit(currentTurn, players);
    if (move) {
      store.appendMove(move);
      store.setPosition(currentTurn, move.position);
    }
    store.setCurrentTurn(TURNS[(TURNS.indexOf(currentTurn) + 1) % TURNS.length]);
  };
  const stop = useGameStateStore.subscribe((state, previous) => {
    if (state.channel !== MANHUNT_DEMO_CHANNEL) return stop();
    if (state.currentTurn !== previous.currentTurn) window.setTimeout(step, PURSUIT_STEP_MS);
  });
  window.setTimeout(step, DEMO_LEAD_IN_MS);
}

const FIND_DELAY_MS = 1600;

/** Stands in for the server: whatever Mr. X leaves is found at once, and a detective always finds one. */
function playCardDemo(viewer: RoleType) {
  const cards = useCallingCardStore.getState();
  if (viewer === 'culprit') cards.deal(CARDS_PER_GAME);
  let waiting: FoundCard | null = null;
  let found = 0;
  const stopCards = useCallingCardStore.subscribe((state, { left, armed }) => {
    if (!armed || state.left === null || left === null || state.left >= left) return;
    // The card is spent before the piece moves, so this is still the stop he is leaving.
    const { players, moves } = useGameStateStore.getState();
    const node = players.find((p) => p.role === 'culprit')?.position ?? HOLBORN;
    waiting = { text: armed, node, round: culpritMoveCount(moves), finder: 'detective1' };
  });
  const answer = () => {
    const { channel, theme, players, moves, ...store } = useGameStateStore.getState();
    if (channel !== CARD_DEMO_CHANNEL) return;
    const here = players.find((p) => p.role === viewer)?.position;
    if (viewer !== 'culprit' && here !== undefined) {
      const lines = tauntsFor(theme);
      cards.discover(demoCard(lines[found++ % lines.length], here, viewer, moves));
    } else if (waiting) {
      store.appendMove({ role: waiting.finder, type: 'taxi', position: waiting.node });
      store.setPosition(waiting.finder, waiting.node);
      cards.discover(waiting);
      waiting = null;
    }
    store.setCurrentTurn(viewer);
  };
  const stopGame = useGameStateStore.subscribe((state, previous) => {
    if (state.channel !== CARD_DEMO_CHANNEL) {
      stopCards();
      stopGame();
    } else if (previous.currentTurn === viewer && state.currentTurn !== viewer) {
      window.setTimeout(answer, FIND_DELAY_MS);
    }
  });
}

const PIN_SPACING_MS = 3000;
const AGREE_DELAY_MS = 2200;

/** Two teammates pin a stop each; then whoever pinned last comes round to whatever you pin. */
function playPinDemo(viewer: RoleType) {
  const here = () => useGameStateStore.getState().channel === PIN_DEMO_CHANNEL;
  const place = (role: RoleType, node: number) => {
    const pins = useSquadPinStore.getState().pins ?? [];
    // Strict mode starts the demo twice.
    if (!here() || pins.some((pin) => pin.role === role && pin.node === node)) return;
    hearPins(placePin(pins, role, node), role);
  };
  const guesses = demoPins(viewer);
  guesses.forEach(({ role, node }, i) => {
    window.setTimeout(() => place(role, node), (i + 1) * PIN_SPACING_MS);
  });
  const stop = useSquadPinStore.subscribe(({ channel, pins }, before) => {
    if (channel !== PIN_DEMO_CHANNEL) return stop();
    const node = pins?.find(({ role }) => role === viewer)?.node;
    if (!node || node === before.pins?.find(({ role }) => role === viewer)?.node) return;
    window.setTimeout(() => place(guesses[1].role, node), AGREE_DELAY_MS);
  });
}

const PASS_MS = 1400;

function playAlone(viewer: RoleType, channel: string) {
  let timer: number | null = null;
  const isStuck = () => {
    const { currentTurn, status } = useGameStateStore.getState();
    return status === 'active' && currentTurn !== viewer && useRunnerStore.getState().viewingAs === viewer;
  };
  const watch = () => {
    if (useGameStateStore.getState().channel !== channel) {
      stopGame();
      stopRunner();
    } else if (timer === null && isStuck()) {
      timer = window.setTimeout(() => {
        timer = null;
        if (useGameStateStore.getState().channel === channel && isStuck())
          useGameStateStore.getState().setCurrentTurn(viewer);
      }, PASS_MS);
    }
  };
  const stopGame = useGameStateStore.subscribe(watch);
  const stopRunner = useRunnerStore.subscribe(watch);
}

export function initializeMockSession(localRole: RoleType = 'detective1', localName = 'Player', channel = 'mock') {
  const preview = channel === TOUR_CHANNEL ? TOUR_LEGS[0].from : PREVIEW_NODES.get(channel);
  const startNode = preview ?? pickDemoStartingNode();
  useCallingCardStore.getState().enter(channel);
  useSquadPinStore.getState().enter(channel);
  if (localRole !== 'culprit') useSquadPinStore.getState().share([]);

  if (channel === GETAWAY_DEMO_CHANNEL) {
    useGameStateStore.getState().applyServerState(getawayDemoState());
    return { localRole, localName, startNode };
  }

  if (channel === CASE_REVIEW_DEMO_CHANNEL) {
    useGameStateStore.getState().applyServerState(caseReviewDemoState());
    return { localRole, localName, startNode };
  }

  if (channel === REVEAL_DEMO_CHANNEL) {
    playRevealDemos();
    return { localRole, localName, startNode };
  }

  if (channel === CARD_DEMO_CHANNEL) {
    useGameStateStore.getState().applyServerState(cardDemoState(localRole));
    playCardDemo(localRole);
    return { localRole, localName, startNode };
  }

  if (channel === PIN_DEMO_CHANNEL) {
    useGameStateStore.getState().applyServerState(pinDemoState(localRole));
    if (localRole !== 'culprit') playPinDemo(localRole);
    return { localRole, localName, startNode };
  }

  if (channel === TOUR_CHANNEL) {
    useGameStateStore.getState().applyServerState(tourState(localName));
    playAlone(localRole, channel);
    return { localRole, localName, startNode };
  }

  if (channel === MANHUNT_DEMO_CHANNEL) {
    useGameStateStore.getState().applyServerState(manhuntDemoState());
    playManhuntDemo();
    return { localRole, localName, startNode };
  }

  // Build a 6-player roster. The local player starts at startNode; others scattered
  // deterministically so they don't overlap.
  // Leave Baker Street open for previews with a direct return journey.
  const reserveBaker =
    preview === CAMDEN_MARKET || preview === BAKER_STREET || preview === OXFORD_CIRCUS || preview === LEICESTER_SQUARE;
  const detectiveStarts = [reserveBaker ? 8 : BAKER_STREET, 26, 29, 34, 50, 53];
  const players: Player[] = [];

  const culprit: Player = {
    id: 1,
    role: 'culprit',
    // Stop 132 is a taxi destination from the cathedral.
    position: preview === ST_PAULS ? WESTMINSTER : 132,
    ...FULL_GAME.tickets.culprit,
  };
  players.push(culprit);

  const nicknames = useRunnerStore.getState().squadNames[useGameStateStore.getState().theme] ?? {};
  for (let i = 1; i <= 5; i++) {
    const role = `detective${i}` as RoleType;
    players.push({
      id: i + 1,
      role,
      username: nicknames[role] && aiUsername(role, nicknames[role]),
      position: role === localRole ? startNode : (detectiveStarts[i - 1] ?? startNode),
      ...FULL_GAME.tickets.detective,
    });
  }

  const me = players.find(({ role }) => role === localRole);
  if (me) me.username = localName;

  // If local is culprit, place them at a river-connected node so the ferry vehicle is
  // immediately reachable in the demo. The 4 river nodes are 115, 118, 157, 194.
  if (localRole === 'culprit') {
    culprit.position = preview ?? WESTMINSTER;
  }

  useGameStateStore.getState().applyServerState({
    channel,
    players,
    moves: [],
    currentTurn: localRole, // local is up first so user can immediately move
    status: 'active',
    isDoubleMove: false,
  });
  playAlone(localRole, channel);

  return { localRole, localName, startNode };
}
