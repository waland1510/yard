import { create } from 'zustand';
import { type CaseRecord, countsTowardsCareer } from '../core/career';
import { achievements, type PinId } from '../core/career-awards';
import { THEME_NAMES } from '../core/theme-registry';

const PIN_KEY = 'yard-career-pin';
const STORAGE_KEY = 'yard-career';

interface CareerStore {
  games: readonly CaseRecord[];
  pin: PinId | null;
  /** Cases kept in memory when the browser refused a write. */
  pending: readonly CaseRecord[];
  wear: (id: PinId | null) => void;
  /** Files a finished game. Demo games and games already on file change nothing. */
  file: (record: CaseRecord) => void;
}

const isCount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

function isRecord(value: unknown): value is CaseRecord {
  if (typeof value !== 'object' || value === null) return false;
  const { channel, side, won, rounds, points } = value as Record<string, unknown>;
  return (
    typeof channel === 'string' &&
    (side === 'detective' || side === 'fugitive') &&
    typeof won === 'boolean' &&
    isCount(rounds) &&
    isCount(points)
  );
}

export function loadCareer(): CaseRecord[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    const seen = new Set<string>();
    return saved
      .filter(isRecord)
      .filter(({ channel }) => countsTowardsCareer(channel) && !seen.has(channel) && seen.add(channel))
      .map(({ theme, ...game }) => (theme && THEME_NAMES.includes(theme) ? { ...game, theme } : game));
  } catch {
    return [];
  }
}

function earnedPin(games: readonly CaseRecord[], id: string | null): PinId | null {
  if (!id) return null;
  return achievements(games).find((pin) => pin.id === id && pin.earned)?.id ?? null;
}

export function loadPin(games: readonly CaseRecord[]): PinId | null {
  try {
    return earnedPin(games, window.localStorage.getItem(PIN_KEY));
  } catch {
    return null;
  }
}

/** Include unsaved wins when appraising a rematch, even in private browsing. */
export function latestCareer(): CaseRecord[] {
  const games = loadCareer();
  const { pending } = useCareerStore.getState();
  if (!pending.length) return games;
  const seen = new Set(games.map((game) => game.channel));
  return games.concat(pending.filter((game) => !seen.has(game.channel)));
}

const initialGames = loadCareer();

export const useCareerStore = create<CareerStore>((set, get) => ({
  games: initialGames,
  pending: [],
  pin: loadPin(initialGames),

  wear(id) {
    if (id && !earnedPin(get().games, id)) return;
    set({ pin: id });
    try {
      if (id) window.localStorage.setItem(PIN_KEY, id);
      else window.localStorage.removeItem(PIN_KEY);
    } catch {
      // Still wear the pin for this session.
    }
  },

  file(record) {
    if (!countsTowardsCareer(record.channel)) return;
    // Read afresh: another tab may have finished a game since this one opened.
    const before = latestCareer();
    if (before.some(({ channel }) => channel === record.channel)) {
      set({ games: before });
      return;
    }
    const games = [...before, record];
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
    } catch {
      set({ games, pending: [...get().pending, record] });
      return;
    }
    set({ games, pending: [] });
  },
}));
