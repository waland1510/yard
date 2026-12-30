// Thin REST adapter for the backend's HTTP endpoints. Wraps fetch with a base URL, JSON
// framing, and graceful error handling. Nothing here throws, so callers don't need
// try/catch around every call.
//
// Backend exposes:
//   POST /api/games        — create a new game; returns { channel, ... }
//   GET  /api/games/:id    — fetch full GameState by channel
//   GET  /api/geo          — IP-based geolocation (best-effort)
//   POST /api/geo          — record the player's visit location under their name

import { type Difficulty, type GameLength, type GameState, rulesFor } from '@yard/shared-utils';
import type { ThemeName } from '../core/theme-registry';

const DEFAULT_BASE = 'http://localhost:3000';

function baseUrl(): string {
  const env = (import.meta as { env?: { VITE_API_URL?: string } }).env;
  return env?.VITE_API_URL ?? DEFAULT_BASE;
}

export interface CreateGameRequest {
  /** A first chase against an easier fugitive. */
  rookie?: boolean;
  theme: ThemeName;
  withAI?: boolean;
  /** Starting stops in seat order, to replay someone else's start. Random when left out. */
  starts?: readonly number[];
  /** A server too old to know about quick games deals a full one, and its code says so. */
  length: GameLength;
  /** Normal when left out. */
  difficulty?: Difficulty;
}

export interface CreateGameResponse {
  channel: string;
  /** Players the backend created — needed so callers can flip non-human roles to
   *  isAI=true via updatePlayer. */
  players?: GameState['players'];
}

export interface GeoInfo {
  city?: string;
  region?: string;
  country?: string;
}

/** A server that has just woken up can take its time. */
const TIMEOUT_MS = 20_000;

/** Whether the server and its database answer. Asking also wakes a sleeping server. */
export async function isServerAwake(signal?: AbortSignal): Promise<boolean> {
  const patience = new AbortController();
  const giveUp = () => patience.abort();
  const timer = setTimeout(giveUp, TIMEOUT_MS);
  signal?.addEventListener('abort', giveUp);
  try {
    return (await fetch(`${baseUrl()}/api/health`, { signal: patience.signal, cache: 'no-store' })).ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', giveUp);
  }
}

export async function createGame(req: CreateGameRequest): Promise<CreateGameResponse | null> {
  try {
    const res = await fetch(`${baseUrl()}/api/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      channel?: string;
      createdGame?: GameState;
    } & Partial<GameState>;
    // Backend wraps the game state under `createdGame`; older shapes put `channel` at top.
    const channel = body.createdGame?.channel ?? body.channel;
    if (typeof channel === 'string' && channel.length > 0) {
      return { channel, players: body.createdGame?.players ?? body.players };
    }
    return null;
  } catch {
    return null;
  }
}

/** PATCH a player's fields — used to flip detectives to AI control after game
 *  creation so the backend's handleAIMove fires for them. The legacy frontend
 *  hits this endpoint per detective in the "choose role" step. */
export async function updatePlayer(playerId: number, fields: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl()}/api/players/${playerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const NO_SUCH_GAME = [400, 404, 409];

/** Null when there is no such game. Undefined when nobody could say, so it is worth asking again. */
export async function getGame(channel: string): Promise<GameState | null | undefined> {
  try {
    const { rounds } = rulesFor(channel);
    const res = await fetch(`${baseUrl()}/api/games/${encodeURIComponent(channel)}?rounds=${rounds}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return NO_SUCH_GAME.includes(res.status) ? null : undefined;
    const body = (await res.json()) as Partial<GameState> & { createdGame?: GameState };
    // Same wrapper pattern as createGame — accept either shape
    if (body.createdGame) return body.createdGame;
    if (body.channel) return body as GameState;
    return null;
  } catch {
    return undefined;
  }
}

export interface PresenceInfo {
  members: Array<{ role: string; username: string }>;
}

export async function getPresence(channel: string): Promise<PresenceInfo | null> {
  try {
    const res = await fetch(`${baseUrl()}/api/presence/${encodeURIComponent(channel)}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as PresenceInfo;
  } catch {
    return null;
  }
}

export async function getGeo(): Promise<GeoInfo | null> {
  try {
    const res = await fetch(`${baseUrl()}/api/geo`);
    if (!res.ok) return null;
    return (await res.json()) as GeoInfo;
  } catch {
    return null;
  }
}

/** Fire-and-forget: the backend resolves the caller's IP and stores it under this name. */
export function recordVisit(username: string): void {
  fetch(`${baseUrl()}/api/geo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.slice(0, 45) }),
  }).catch(() => undefined);
}

/** A demo game for developing without a server. Players never get one: see `openGame`. */
export function makeMockChannel(): string {
  const id = Math.random().toString(36).slice(2, 9);
  return `mock-${id}`;
}
