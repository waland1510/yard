import { create } from 'zustand';
import { type CaseRecord, countsTowardsCareer } from '../core/career';

const STORAGE_KEY = 'yard-career';

interface CareerStore {
  games: readonly CaseRecord[];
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
    return saved.filter(isRecord).filter(({ channel }) => !seen.has(channel) && seen.add(channel));
  } catch {
    return [];
  }
}

export const useCareerStore = create<CareerStore>((set) => ({
  games: loadCareer(),

  file(record) {
    if (!countsTowardsCareer(record.channel)) return;
    // Read afresh: another tab may have finished a game since this one opened.
    const before = loadCareer();
    if (before.some(({ channel }) => channel === record.channel)) {
      set({ games: before });
      return;
    }
    const games = [...before, record];
    set({ games });
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
    } catch {
      // Private browsing: the promotion still shows, it just isn't remembered.
    }
  },
}));
