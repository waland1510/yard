import type { Rival } from '../core/challenge';

const STORAGE_KEY = 'yard-challenges';
const KEPT_GAMES = 20;

/** What this device knows about a game that the server doesn't keep. */
interface GameNote {
  channel: string;
  starts?: readonly number[];
  rival?: Rival;
}

function isNote(value: unknown): value is GameNote {
  if (typeof value !== 'object' || value === null) return false;
  const { channel, starts, rival } = value as Record<string, unknown>;
  if (typeof channel !== 'string') return false;
  if (starts !== undefined && !(Array.isArray(starts) && starts.every(Number.isInteger))) return false;
  if (rival === undefined) return true;
  const { from, rounds } = (rival ?? {}) as Record<string, unknown>;
  return typeof from === 'string' && Number.isInteger(rounds);
}

function load(): GameNote[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isNote) : [];
  } catch {
    return [];
  }
}

export function gameNote(channel: string): GameNote {
  return load().find((note) => note.channel === channel) ?? { channel };
}

export function noteGame(channel: string, extra: Omit<GameNote, 'channel'>): void {
  const others = load().filter((note) => note.channel !== channel);
  const notes = [...others, { ...gameNote(channel), ...extra }].slice(-KEPT_GAMES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Private browsing: the game plays as usual, without the comparison at the end.
  }
}
