export const SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type Season = (typeof SEASONS)[number];

export const SEASON_LOOKS = ['auto', ...SEASONS, 'none'] as const;
export type SeasonLook = (typeof SEASON_LOOKS)[number];

export const SEASONAL_WORLDS = ['classic', 'toronto'] as const;
export type SeasonalWorld = (typeof SEASONAL_WORLDS)[number];

/** One season in one of the worlds that have them. */
export interface TimeOfYear {
  season: Season;
  world: SeasonalWorld;
}

export interface SeasonRun {
  /** Named after the year it begins in, so a winter keeps its name over New Year. */
  id: string;
  season: Season;
  /** At midnight UTC, whatever the player's own clock says. */
  from: Date;
  to: Date;
  /** Today included, so it's 1 on the last day. */
  days: number;
}

type Day = readonly [month: number, day: number];

const RUNS: Record<Season, { from: Day; to: Day }> = {
  winter: { from: [12, 15], to: [1, 31] },
  spring: { from: [3, 20], to: [4, 16] },
  summer: { from: [6, 21], to: [7, 18] },
  autumn: { from: [10, 10], to: [11, 6] },
};

const DAY_MS = 86_400_000;

export const isSeasonal = (theme: string): theme is SeasonalWorld =>
  (SEASONAL_WORLDS as readonly string[]).includes(theme);

function runBeginning(season: Season, year: number, today: number): SeasonRun {
  const { from, to } = RUNS[season];
  const ends = to[0] < from[0] ? year + 1 : year;
  const last = Date.UTC(ends, to[0] - 1, to[1]);
  return {
    id: `${season}-${year}`,
    season,
    from: new Date(Date.UTC(year, from[0] - 1, from[1])),
    to: new Date(last),
    days: Math.round((last - today) / DAY_MS) + 1,
  };
}

/** By the player's own calendar, like the weeks and the daily case. Null in between seasons. */
export function seasonOn(date: Date): SeasonRun | null {
  const year = date.getFullYear();
  const today = Date.UTC(year, date.getMonth(), date.getDate());
  const runs = SEASONS.flatMap((season) => [year - 1, year].map((began) => runBeginning(season, began, today)));
  return runs.find(({ from, to }) => from.getTime() <= today && today <= to.getTime()) ?? null;
}

export function readSeasonRun(id: string): { season: Season; year: number } | null {
  const [name, year] = id.split('-');
  const season = SEASONS.find((each) => each === name);
  return season && /^\d{4}$/.test(year ?? '') ? { season, year: Number(year) } : null;
}

export const readSeasonLook = (saved: unknown): SeasonLook | null =>
  SEASON_LOOKS.find((look) => look === saved) ?? null;

/** `?season=` in the address shows any season's streets on any day, and `none` shows the usual ones. */
// Read as the page opens: starting a game rewrites the address.
export const askedLook =
  typeof window === 'undefined' ? null : readSeasonLook(new URLSearchParams(window.location.search).get('season'));

let chosen: SeasonLook = askedLook ?? 'auto';

export function setSeasonLook(look: SeasonLook): void {
  chosen = look;
}

/** The season to draw, which is the player's choice. Missions go by `seasonOn`. */
export function timeOfYear(theme: string, date = new Date(), look = chosen): TimeOfYear | null {
  if (!isSeasonal(theme) || look === 'none') return null;
  const season = look === 'auto' ? seasonOn(date)?.season : look;
  return season ? { season, world: theme } : null;
}
