export const Role = {
  culprit: 'culprit',
  detective1: 'detective1',
  detective2: 'detective2',
  detective3: 'detective3',
  detective4: 'detective4',
  detective5: 'detective5',
} as const;

export type RoleType = (typeof Role)[keyof typeof Role];

export type Status = 'active' | 'finished';

export interface GameState {
  id?: number;
  channel: string;
  players: Player[];
  currentTurn: RoleType;
  moves: Move[];
  isDoubleMove: boolean;
  status: Status;
  theme?: string;
}

export interface Player {
  id: number;
  username?: string;
  role: RoleType;
  position: number;
  previousPosition?: number;
  taxiTickets: number;
  busTickets: number;
  undergroundTickets: number;
  secretTickets?: number;
  doubleTickets?: number;
  isAI?: boolean;
  characterName?: string;
  characterImage?: string;
}

export const initialPlayers: Player[] = [
  {
    id: 1,
    role: 'detective1',
    position: 10,
    previousPosition: 1,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: false,
  },
  {
    id: 2,
    role: 'detective2',
    position: 20,
    previousPosition: 2,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: false,
  },
  {
    id: 3,
    role: 'detective3',
    position: 30,
    previousPosition: 3,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: false,
  },
  {
    id: 4,
    role: 'detective4',
    position: 40,
    previousPosition: 4,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: false,
  },
  {
    id: 5,
    role: 'detective5',
    position: 50,
    previousPosition: 5,
    taxiTickets: 10,
    busTickets: 8,
    undergroundTickets: 4,
    isAI: false,
  },
  {
    id: 6,
    role: 'culprit',
    position: 60,
    previousPosition: 6,
    taxiTickets: 24,
    busTickets: 24,
    undergroundTickets: 24,
    secretTickets: 5,
    doubleTickets: 2,
    isAI: false,
  },
];

export interface Move {
  gameId?: number;
  role?: RoleType;
  type: MoveType;
  secret?: boolean;
  double?: boolean;
  position: number;
  isAI?: boolean;
}

export type MoveType = 'taxi' | 'bus' | 'underground' | 'river';

export type AiDecisionSource = 'jev' | 'heuristic';

export interface AiProposalOption {
  source: AiDecisionSource;
  move: Move;
  confidence?: number;
}

/** Offered when the two detective deciders disagree on an AI detective's move. The turn
 *  waits for an `aiChoice` naming one source, or falls back to the heuristic at `expiresAt`. */
export interface AiProposal {
  id: string;
  role: RoleType;
  moveIndex: number;
  options: AiProposalOption[];
  expiresAt: number;
  comparison: AiDecisionComparison;
}

export interface AiDecisionCandidate {
  key: string;
  move: Move;
  probability: number;
}

/** Side-by-side record of the two detective deciders for one AI move. Debug/telemetry
 *  only — never an input to game rules. Absent when the mover was human. */
export interface AiDecisionComparison {
  role: RoleType;
  moveIndex: number;
  chosen: 'jev' | 'heuristic';
  agree: boolean;
  jevEnabled: boolean;
  heuristic: {
    move: Move;
    /** Index of the heuristic pick inside Jev's ranking, or null when Jev did not answer. */
    rankInJev: number | null;
  };
  jev: {
    move: Move;
    confidence: number;
    model: string;
    latencyMs: number;
    top: AiDecisionCandidate[];
  } | null;
  jevError?: string;
}

export type MessageType =
  | 'startGame'
  | 'joinGame'
  | 'makeMove'
  | 'updateGameState'
  | 'impersonate'
  | 'endGame'
  | 'presence'
  // Companion-device pairing (#1): host issues a code, companion redeems it, server links
  // the two sockets to one role as map-primary + fpv-companion surfaces.
  | 'pairRequest'
  | 'pairCode'
  | 'pairRedeem'
  | 'pairResume'
  | 'pairReady'
  | 'paired'
  | 'pairError'
  // Companion live coordination (#6/#12): transient view/intent relay, heartbeat, unpair.
  // The server forwards these to the paired peer socket; they never touch GameState.
  | 'companionRelay'
  | 'companionPing'
  | 'companionPong'
  | 'pairUnlink'
  // AI decider disagreement: the server offers both moves, a human picks one.
  | 'aiProposal'
  | 'aiChoice'
  // Group call: `callState` updates this socket's call flags on presence; `callSignal`
  // carries WebRTC offers/answers/candidates to one target socket, untouched by the server.
  | 'callState'
  | 'callSignal'
  // Calling cards: Mr. X hears how many he has left; everyone hears when one is found.
  | 'cardHand'
  | 'cardFound'
  // Squad pins: a detective marks a stop, and the other detectives hear of it. Mr. X never does.
  | 'pinStop'
  | 'squadPins'
  // Starts a game whose friends haven't all come: the AI takes every seat nobody sits in.
  | 'fillSeats'
  // The server asks whether a connection is still alive, and the client answers.
  | 'stillThere'
  | 'stillHere';

export interface CallSignal {
  description?: { type: 'offer' | 'answer' | 'pranswer' | 'rollback'; sdp?: string };
  candidate?: {
    candidate?: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
    usernameFragment?: string | null;
  };
}

export interface PresenceMember {
  role: string;
  username: string;
  /** Stable per-connection id (#1) — distinguishes two devices on the same role. */
  clientId?: string;
  /** Reported hardware class. */
  deviceType?: import('./companion').CompanionDevice;
  /** Surface this device drives when paired. */
  surface?: import('./companion').CompanionSurface;
  inCall?: boolean;
  mic?: boolean;
  cam?: boolean;
}

export interface Message {
  type: MessageType;
  channel?: string;
  data: {
    channel?: string;
    username?: string;
    role?: RoleType;
    ch?: string;
    type?: MoveType;
    position?: number;
    secret?: boolean;
    double?: boolean;
    isAI?: boolean;
    aiDecision?: AiDecisionComparison;
    proposal?: AiProposal;
    proposalId?: string;
    source?: AiDecisionSource;
    gameState?: GameState;
    player?: Player;
    players?: Player[];
    winner?: string;
    reason?: string;
    currentRole?: RoleType;
    currentTurn?: RoleType;
    members?: PresenceMember[];
    // Companion pairing (#1)
    code?: string;
    clientId?: string;
    /** Sent with `joinGame`: how long the page believes this game is. */
    rounds?: number;
    deviceType?: import('./companion').CompanionDevice;
    surface?: import('./companion').CompanionSurface;
    peerClientId?: string;
    peerSurface?: import('./companion').CompanionSurface;
    expiresAt?: number;
    resume?: import('./companion').CompanionResumeCredential;
    resumeToken?: string;
    inCall?: boolean;
    mic?: boolean;
    cam?: boolean;
    to?: string;
    from?: string;
    signal?: CallSignal;
    /** Sent with Mr. X's own move. The server must never broadcast it. */
    taunt?: string;
    cardsLeft?: number;
    foundCard?: import('./calling-cards').FoundCard;
    pins?: readonly import('./squad-pins').SquadPin[];
    /** Whose pin has just changed; absent when a player is only catching up. */
    pinnedBy?: RoleType;
  };
}

export function getNextRole(currentRole: RoleType, isDouble: boolean): RoleType {
  if (isDouble) {
    return currentRole;
  }
  const roles = Object.values(Role) as RoleType[];
  const currentIndex = roles.indexOf(currentRole);
  return roles[(currentIndex + 1) % roles.length];
}

export interface IpInfo {
  id: number;
  username: string;
  city: string;
  region: string;
  country: string;
  loc: string;
  org: string;
  postal: string;
  timezone: string;
  createdAt: string;
}

export interface PredictedCulpritMove {
  type: MoveType;
  position: number;
  probability: number;
}

export * from './calling-cards';
export * from './companion';
export * from './game-rules';
export * from './grid-map';
export * from './squad-pins';
