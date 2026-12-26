import { create } from 'zustand';
import { countsTowardsCareer } from '../core/career';
import { isSeasonal, readSeasonRun, SEASONAL_WORLDS, type SeasonalWorld, seasonOn } from '../core/seasons';

const STORAGE_KEY = 'yard-seasons';
const KEPT_GAMES = 20;

/** The game that carried out each world's mission. */
type RunFile = Readonly<Partial<Record<SeasonalWorld, string>>>;

interface Almanac {
  /** By the name of the season's run, like `winter-2026`. */
  runs: Readonly<Record<string, RunFile>>;
  /** The run each unfinished game began in, so one that ends after midnight still counts. */
  games: readonly { channel: string; run: string }[];
}

interface SeasonStore extends Almanac {
  noteGame: (channel: string) => void;
  carryOut: (run: string, world: SeasonalWorld, channel: string) => void;
}

const EMPTY: Almanac = { runs: {}, games: [] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readRun(saved: unknown): RunFile {
  if (!isRecord(saved)) return {};
  return Object.fromEntries(
    Object.entries(saved).filter(
      (entry): entry is [SeasonalWorld, string] => isSeasonal(entry[0]) && typeof entry[1] === 'string'
    )
  );
}

export function readAlmanac(saved: unknown): Almanac {
  if (!isRecord(saved)) return EMPTY;
  const runs = isRecord(saved.runs) ? saved.runs : {};
  const games = Array.isArray(saved.games) ? saved.games : [];
  return {
    runs: Object.fromEntries(
      Object.entries(runs).flatMap(([id, file]) => (readSeasonRun(id) ? [[id, readRun(file)]] : []))
    ),
    games: games
      .filter(
        (game): game is Almanac['games'][number] =>
          isRecord(game) &&
          typeof game.channel === 'string' &&
          typeof game.run === 'string' &&
          readSeasonRun(game.run) !== null
      )
      .slice(-KEPT_GAMES),
  };
}

function load(): Almanac | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? null : readAlmanac(JSON.parse(saved));
  } catch {
    return null;
  }
}

/** What opens a disguise: a season's mission done in one world, whichever year it was. */
export function seasonsWon({ runs }: Pick<Almanac, 'runs'>): Set<string> {
  return new Set(
    Object.entries(runs).flatMap(([id, file]) => {
      const run = readSeasonRun(id);
      return run
        ? SEASONAL_WORLDS.filter((world) => file[world] !== undefined).map((world) => `${run.season}-${world}`)
        : [];
    })
  );
}

/** The runs whose missions are all done, oldest first. Each has earned its seal. */
export function sealedRuns({ runs }: Pick<Almanac, 'runs'>): string[] {
  return Object.entries(runs)
    .filter(([, file]) => SEASONAL_WORLDS.every((world) => file[world] !== undefined))
    .map(([id]) => id)
    .sort((a, b) => runOrder(a) - runOrder(b));
}

const ORDER = ['spring', 'summer', 'autumn', 'winter'] as const;

function runOrder(id: string): number {
  const run = readSeasonRun(id);
  return run ? run.year * ORDER.length + ORDER.indexOf(run.season) : 0;
}

export const useSeasonStore = create<SeasonStore>((set, get) => {
  const change = (edit: (almanac: Almanac) => Partial<Almanac>) => {
    // Read afresh: another tab may have finished a game since this one opened.
    const { runs, games } = load() ?? get();
    const almanac = { runs, games, ...edit({ runs, games }) };
    set(almanac);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(almanac));
    } catch {
      // Private browsing: the missions still work until the page is closed.
    }
  };

  return {
    ...(load() ?? EMPTY),

    noteGame(channel) {
      const run = seasonOn(new Date())?.id;
      if (!run || !countsTowardsCareer(channel)) return;
      if ((load() ?? get()).games.some((game) => game.channel === channel)) return;
      change(({ games }) => ({ games: [...games, { channel, run }].slice(-KEPT_GAMES) }));
    },

    carryOut(run, world, channel) {
      if (!countsTowardsCareer(channel)) return;
      change(({ runs }) => ({ runs: { ...runs, [run]: { [world]: channel, ...runs[run] } } }));
    },
  };
});
