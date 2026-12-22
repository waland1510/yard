import { create } from 'zustand';
import { type Casebook, type DailyRecord, readCasebook, readRecord } from '../core/casebook';
import { type DailyCase, PRACTICE_FROM, RAIDS } from '../core/daily-case';

const STORAGE_KEY = 'yard-daily-mr-x';
// Kept apart from the streak, so that neither can take the other down with it.
const CASEBOOK_KEY = 'yard-daily-casebook';

interface DailyStore extends DailyRecord, Casebook {
  /** False for a case from the archive: playable, but it counts for nothing. */
  ranked: boolean;
  open: (caseNumber: number, ranked: boolean) => void;
  raid: (dailyCase: DailyCase, node: number) => void;
}

function read(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing: the case still plays, it just isn't remembered.
  }
}

const load = (): DailyRecord & Casebook => {
  const saved = read(STORAGE_KEY);
  return { ...readRecord(saved), ...readCasebook(read(CASEBOOK_KEY), saved) };
};

function save({ caseNumber, raids, played, caught, streak, bestStreak, lastCaught, spread }: DailyRecord) {
  write(STORAGE_KEY, { caseNumber, raids, played, caught, streak, bestStreak, lastCaught, spread });
}

function saveCasebook({ files, unfiledTo }: Casebook) {
  write(CASEBOOK_KEY, { files, unfiledTo });
}

/** The first result stands: playing a case again never rewrites it. */
function fileCase({ number, hideout }: DailyCase, raids: readonly number[], late: boolean): Casebook {
  const { files, unfiledTo } = load();
  const casebook = { files: { [number]: { caught: raids.includes(hideout), raids, late }, ...files }, unfiledTo };
  saveCasebook(casebook);
  return casebook;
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
    saveCasebook(saved);
    set({
      ...saved,
      ranked,
      caseNumber,
      raids: ranked && saved.caseNumber === caseNumber ? saved.raids : [...(saved.files[caseNumber]?.raids ?? [])],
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
    const filed =
      isClosed(dailyCase, raids) && dailyCase.number < PRACTICE_FROM ? fileCase(dailyCase, raids, !before.ranked) : {};
    if (!before.ranked) {
      set({ raids, ...filed });
      return;
    }
    const next = { ...before, ...filed, raids };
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
