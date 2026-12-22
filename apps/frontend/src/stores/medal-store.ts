import { create } from 'zustand';

const STORAGE_KEY = 'yard-medals';

interface MedalStore {
  won: readonly string[];
  award: (ids: readonly string[]) => void;
}

function load(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export const useMedalStore = create<MedalStore>((set) => ({
  won: load(),

  award(ids) {
    // Read afresh: another tab may have won something since this one opened.
    const before = load();
    const won = [...new Set([...before, ...ids])];
    set({ won });
    if (won.length === before.length) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(won));
    } catch {
      // Private browsing: the medal still shows, it just isn't remembered.
    }
  },
}));
