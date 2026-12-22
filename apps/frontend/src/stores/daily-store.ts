import { create } from 'zustand';
import { type DailyCase, RAIDS } from '../core/daily-case';

const STORAGE_KEY = 'yard-daily-mr-x';

interface DailyRecord {
  /** The last ranked case opened, and the raids made on it so far. */
  caseNumber: number;
  raids: number[];
  played: number;
  caught: number;
  streak: number;
  bestStreak: number;
  lastCaught: number;
  /** Cases caught on the first raid, the second, and so on. */
  spread: number[];
}

interface DailyStore extends DailyRecord {
  /** False for a case from the archive: playable, but it counts for nothing. */
  ranked: boolean;
  open: (caseNumber: number, ranked: boolean) => void;
  raid: (dailyCase: DailyCase, node: number) => void;
}

const FRESH: DailyRecord = {
  caseNumber: 0,
  raids: [],
  played: 0,
  caught: 0,
  streak: 0,
  bestStreak: 0,
  lastCaught: 0,
  spread: Array.from({ length: RAIDS }, () => 0),
};

function load(): DailyRecord {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<DailyRecord>;
    const record = { ...FRESH, ...saved };
    if (!Array.isArray(record.spread) || !Array.isArray(record.raids)) return FRESH;
    // Records from launch day counted five raids.
    return { ...record, spread: FRESH.spread.map((_, i) => record.spread[i] ?? 0) };
  } catch {
    return FRESH;
  }
}

function save({ caseNumber, raids, played, caught, streak, bestStreak, lastCaught, spread }: DailyRecord) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ caseNumber, raids, played, caught, streak, bestStreak, lastCaught, spread })
    );
  } catch {
    // Private browsing: the case still plays, it just isn't remembered.
  }
}

export function isClosed(dailyCase: DailyCase, raids: readonly number[]): boolean {
  return raids.length >= RAIDS || raids.includes(dailyCase.hideout);
}

export const useDailyStore = create<DailyStore>((set, get) => ({
  ...load(),
  caseNumber: 0,
  raids: [],
  ranked: true,

  open(caseNumber, ranked) {
    const saved = load();
    set({
      ...saved,
      ranked,
      caseNumber,
      raids: ranked && saved.caseNumber === caseNumber ? saved.raids : [],
      // A day missed or a case lost ends the run, even before today's is played.
      streak: saved.lastCaught >= caseNumber - 1 || !ranked ? saved.streak : 0,
    });
  },

  raid(dailyCase, node) {
    const before = get();
    if (before.caseNumber !== dailyCase.number || isClosed(dailyCase, before.raids) || before.raids.includes(node)) {
      return;
    }
    const raids = [...before.raids, node];
    if (!before.ranked) {
      set({ raids });
      return;
    }
    const next: DailyRecord = { ...before, raids };
    if (node === dailyCase.hideout) {
      next.played += 1;
      next.caught += 1;
      next.streak = before.lastCaught === dailyCase.number - 1 ? before.streak + 1 : 1;
      next.bestStreak = Math.max(before.bestStreak, next.streak);
      next.lastCaught = dailyCase.number;
      next.spread = before.spread.map((count, i) => (i === raids.length - 1 ? count + 1 : count));
    } else if (raids.length >= RAIDS) {
      next.played += 1;
      next.streak = 0;
    }
    set(next);
    save(next);
  },
}));
