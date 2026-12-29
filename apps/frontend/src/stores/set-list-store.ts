import { create } from 'zustand';
import type { Chapter } from '../core/chase-tunes';

const STORAGE_KEY = 'yard-set-list';

interface Saved {
  /** Shuffles the tunes differently for every player. */
  seed: string;
  /** How many tunes have been heard, so that the next game goes on where the last one stopped. */
  heard: Partial<Record<Chapter, number>>;
}

interface SetListStore extends Saved {
  next: (chapter: Chapter) => number;
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;

function load(): Saved | null {
  try {
    const saved: Partial<Saved> | null = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (typeof saved?.seed !== 'string') return null;
    const heard = Object.entries(saved.heard ?? {}).filter(([, count]) => isCount(count));
    return { seed: saved.seed, heard: Object.fromEntries(heard) };
  } catch {
    return null;
  }
}

export const useSetListStore = create<SetListStore>((set, get) => ({
  ...(load() ?? { seed: Math.random().toString(36).slice(2), heard: {} }),

  next(chapter) {
    const { seed, heard } = get();
    const turn = heard[chapter] ?? 0;
    const later: Saved = { seed, heard: { ...heard, [chapter]: turn + 1 } };
    set(later);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(later));
    } catch {
      // Private browsing: the tunes still change, they just start over next time.
    }
    return turn;
  },
}));
