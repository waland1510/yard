import { create } from 'zustand';
import { countsTowardsCareer } from '../core/career';
import { weekOn } from '../core/weekly-calendar';
import { ordersFor } from '../core/weekly-orders';

const STORAGE_KEY = 'yard-weekly-orders';
const KEPT_GAMES = 20;

export interface WeekFile {
  opened: boolean;
  /** The game that carried out each order. */
  done: Readonly<Record<string, string>>;
}

/** What only this device knows about a game that is still being played. */
interface GameNote {
  channel: string;
  week: number;
  cardsFound: number;
}

interface Desk {
  weeks: Readonly<Record<number, WeekFile>>;
  games: readonly GameNote[];
}

interface WeeklyStore extends Desk {
  openLetter: (week: number) => void;
  /** Notes the week a game began in, once. Demo games are never noted. */
  noteGame: (channel: string) => void;
  noteCardFound: (channel: string) => void;
  carryOut: (week: number, channel: string, ids: readonly string[]) => void;
}

const UNOPENED: WeekFile = { opened: false, done: {} };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

function readWeek(saved: unknown): WeekFile {
  if (!isRecord(saved)) return UNOPENED;
  const done = isRecord(saved.done) ? saved.done : {};
  return {
    opened: saved.opened === true,
    done: Object.fromEntries(
      Object.entries(done).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    ),
  };
}

function isNote(saved: unknown): saved is GameNote {
  return (
    isRecord(saved) &&
    typeof saved.channel === 'string' &&
    isCount(saved.week) &&
    saved.week > 0 &&
    isCount(saved.cardsFound)
  );
}

export function readDesk(saved: unknown): Desk {
  if (!isRecord(saved)) return { weeks: {}, games: [] };
  const weeks = isRecord(saved.weeks) ? saved.weeks : {};
  return {
    weeks: Object.fromEntries(
      Object.entries(weeks).flatMap(([week, file]) => (/^[1-9]\d*$/.test(week) ? [[week, readWeek(file)]] : []))
    ),
    games: Array.isArray(saved.games) ? saved.games.filter(isNote).slice(-KEPT_GAMES) : [],
  };
}

function load(): Desk | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? null : readDesk(JSON.parse(saved));
  } catch {
    return null;
  }
}

export const weekFile = ({ weeks }: Pick<Desk, 'weeks'>, week: number): WeekFile => weeks[week] ?? UNOPENED;

export const ordersCarriedOut = (file: WeekFile, week: number): number =>
  ordersFor(week).filter(({ id }) => file.done[id] !== undefined).length;

export function sealedWeeks({ weeks }: Pick<Desk, 'weeks'>): number[] {
  return Object.entries(weeks)
    .map(([week, file]) => ({ week: Number(week), file }))
    .filter(({ week, file }) => ordersCarriedOut(file, week) === ordersFor(week).length)
    .map(({ week }) => week);
}

export const useWeeklyStore = create<WeeklyStore>((set, get) => {
  const change = (edit: (desk: Desk) => Partial<Desk>) => {
    // Read afresh: another tab may have finished a game since this one opened.
    const { weeks, games } = load() ?? get();
    const desk = { weeks, games, ...edit({ weeks, games }) };
    set(desk);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk));
    } catch {
      // Private browsing: the orders still work until the page is closed.
    }
  };
  const editWeek = (week: number, edit: (file: WeekFile) => Partial<WeekFile>) =>
    change((desk) => {
      const file = weekFile(desk, week);
      return { weeks: { ...desk.weeks, [week]: { ...file, ...edit(file) } } };
    });

  return {
    ...(load() ?? { weeks: {}, games: [] }),

    openLetter: (week) => editWeek(week, () => ({ opened: true })),

    noteGame(channel) {
      if (!countsTowardsCareer(channel)) return;
      const known = (load() ?? get()).games.some((game) => game.channel === channel);
      if (known) return;
      const note = { channel, week: weekOn(new Date()), cardsFound: 0 };
      change(({ games }) => ({ games: [...games, note].slice(-KEPT_GAMES) }));
    },

    noteCardFound(channel) {
      change(({ games }) => ({
        games: games.map((game) => (game.channel === channel ? { ...game, cardsFound: game.cardsFound + 1 } : game)),
      }));
    },

    carryOut(week, channel, ids) {
      if (!countsTowardsCareer(channel) || ids.length === 0) return;
      editWeek(week, ({ done }) => ({ done: { ...Object.fromEntries(ids.map((id) => [id, channel])), ...done } }));
    },
  };
});
