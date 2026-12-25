// Authoritative session state for the live game. Zustand-based.
// Single source of truth for what the server says is happening. Pure reducer-style mutations;
// no I/O, no Three.js, no React (the store is hookable from React but not React-specific).

import {
  type AiDecisionComparison,
  type GameState,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  type PresenceMember,
  type RoleType,
  rulesFor,
  type Status,
} from '@yard/shared-utils';
import { create } from 'zustand';
import { deriveWinner } from '../core/move-validator';
import type { ThemeName } from '../core/theme-registry';
import type { ConnectionStatus } from '../net/websocket-client';

const MAX_AI_DECISIONS = 20;

export interface GameSession {
  /** Server channel for this game (URL slug). */
  channel: string;
  /** Active theme — locked at game create, used by HUD + 3D dressing. */
  theme: ThemeName;
  /** Live player roster. Server-broadcast. */
  players: Player[];
  /** Public move log (Mr. X moves may have stripped position between reveals — see PRD trust-the-client note). */
  moves: Move[];
  /** Whose turn it is right now. */
  currentTurn: RoleType;
  /** Active vs finished. */
  status: Status;
  /** Who won, once finished. Null while active or when it cannot be determined. */
  winner: RoleType | null;
  /** Server tells us when Mr. X is mid-double. */
  isDoubleMove: boolean;
  /** Current websocket connection status. */
  connection: ConnectionStatus;
  /** Roles currently held by a connected client in this channel (presence broadcast
   *  from the backend). Used by the JoinOverlay to disable already-taken seats. */
  occupiedRoles: ReadonlySet<string>;
  /** What the people at the table go by, by role. Newer than any name in a snapshot of the game. */
  namesAtTable: ReadonlyMap<string, string>;

  /** Debug-only ring buffer of AI decider comparisons (last MAX_AI_DECISIONS). */
  aiDecisions: AiDecisionComparison[];
}

export interface GameStateStore extends GameSession {
  /** Apply a full server-broadcast snapshot. Idempotent. */
  applyServerState(snapshot: Partial<GameState>): void;
  recordAiDecision(decision: AiDecisionComparison): void;
  /** Append a move (server-confirmed or optimistic). */
  appendMove(move: Move): void;
  /** Update a player's position (used after a move). */
  setPosition(role: RoleType, position: number): void;
  /** Merge fields into one player (e.g. after claiming a seat). */
  patchPlayer(role: RoleType, patch: Partial<Player>): void;
  /** Decrement tickets after a move. */
  decrementTickets(role: RoleType, type: MoveType, secret?: boolean, double?: boolean): void;
  /** Set whose turn it is (server tells us this on each broadcast). */
  setCurrentTurn(role: RoleType): void;
  /** Toggle mid-double-move flag. */
  setIsDoubleMove(v: boolean): void;
  /** Move to finished and record the winning role (null if unknown). */
  setFinished(winner?: RoleType | null): void;
  /** Set the channel (called on first connect). */
  setChannel(channel: string): void;
  /** Set the theme (locked at game create). */
  setTheme(theme: ThemeName): void;
  /** Reflect connection status from the websocket layer. */
  setConnection(s: ConnectionStatus): void;
  /** Update occupied-role presence from the backend. */
  setOccupiedRoles(roles: ReadonlySet<string>): void;
  /** Label each seat with the person sitting in it. */
  nameSeats(members: readonly PresenceMember[]): void;
  /** Wipe everything — call on disconnect/exit. */
  reset(): void;
}

const INITIAL: GameSession = {
  channel: '',
  theme: 'classic',
  players: [],
  moves: [],
  currentTurn: 'culprit',
  status: 'active',
  winner: null,
  isDoubleMove: false,
  connection: 'idle',
  occupiedRoles: new Set<string>(),
  namesAtTable: new Map<string, string>(),
  aiDecisions: [],
};

/** How long this game is, when Mr. X is seen and what everyone was dealt. */
export const selectRules = ({ channel }: Pick<GameSession, 'channel'>) => rulesFor(channel);

/** How the game ended, going by the board alone. */
export const selectEnding = (game: Pick<GameSession, 'players' | 'moves' | 'channel'>) =>
  nextStep(game, selectRules(game)).ending;

/** The board can show the end a moment before the server announces it. */
export const selectPlaying = (s: GameSession) => s.status === 'active' && !selectEnding(s);

const callByName = (players: Player[], names: ReadonlyMap<string, string>): Player[] =>
  players.map((player) => {
    const username = names.get(player.role);
    return username && !player.isAI && player.username !== username ? { ...player, username } : player;
  });

export const useGameStateStore = create<GameStateStore>((set) => ({
  ...INITIAL,

  applyServerState(snapshot) {
    set((s) => {
      const players = callByName(snapshot.players ?? s.players, s.namesAtTable);
      const moves = snapshot.moves ?? s.moves;
      const channel = snapshot.channel ?? s.channel;
      // A game never un-finishes; a stale REST response must not reopen it.
      const reopening = s.status === 'finished' && snapshot.status === 'active' && snapshot.channel === s.channel;
      // The stored status can lag behind the move log.
      const over = reopening || !!selectEnding({ players, moves, channel });
      const status = over ? 'finished' : (snapshot.status ?? s.status);
      return {
        players,
        moves,
        status,
        winner: s.winner ?? (status === 'finished' ? deriveWinner(undefined, players, moves, rulesFor(channel)) : null),
        currentTurn: snapshot.currentTurn ?? s.currentTurn,
        isDoubleMove: snapshot.isDoubleMove ?? s.isDoubleMove,
        theme: (snapshot.theme as ThemeName | undefined) ?? s.theme,
        channel,
      };
    });
  },

  appendMove(move) {
    set((s) => ({ moves: [...s.moves, move] }));
  },

  nameSeats(members) {
    const namesAtTable = new Map(
      members.flatMap(({ role, username, surface }) =>
        username && surface !== 'fpv-companion' ? [[role, username] as const] : []
      )
    );
    set((s) => ({ namesAtTable, players: callByName(s.players, namesAtTable) }));
  },

  patchPlayer(role, patch) {
    set((s) => ({
      players: s.players.map((p) => (p.role === role ? { ...p, ...patch } : p)),
    }));
  },

  setPosition(role, position) {
    set((s) => ({
      players: s.players.map((p) => (p.role === role ? { ...p, previousPosition: p.position, position } : p)),
    }));
  },

  decrementTickets(role, type, secret, double) {
    set((s) => ({
      players: s.players.map((p) => {
        if (p.role !== role) return p;
        const next = { ...p };
        if (secret) {
          next.secretTickets = Math.max(0, (p.secretTickets ?? 0) - 1);
        } else if (type === 'taxi') {
          next.taxiTickets = Math.max(0, p.taxiTickets - 1);
        } else if (type === 'bus') {
          next.busTickets = Math.max(0, p.busTickets - 1);
        } else if (type === 'underground') {
          next.undergroundTickets = Math.max(0, p.undergroundTickets - 1);
        }
        if (double) {
          next.doubleTickets = Math.max(0, (p.doubleTickets ?? 0) - 1);
        }
        return next;
      }),
    }));
  },

  setCurrentTurn(role) {
    set({ currentTurn: role });
  },

  setIsDoubleMove(v) {
    set({ isDoubleMove: v });
  },

  setFinished(winner = null) {
    set({ status: 'finished', winner });
  },

  setChannel(channel) {
    set({ channel });
  },

  setTheme(theme) {
    set({ theme });
  },

  setConnection(s) {
    set({ connection: s });
  },

  setOccupiedRoles(roles) {
    set({ occupiedRoles: roles });
  },

  recordAiDecision(decision) {
    set((state) => ({
      aiDecisions: [...state.aiDecisions, decision].slice(-MAX_AI_DECISIONS),
    }));
  },

  reset() {
    set({ ...INITIAL });
  },
}));
