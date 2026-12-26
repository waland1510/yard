import type { Move, RoleType } from '@yard/shared-utils';
import { useEffect, useMemo, useState } from 'react';
import type { ChaseStory } from '../core/chase-story';
import { playWaxStamp } from '../core/orders-sound';
import { missionDone, type SeasonMission } from '../core/season-missions';
import { readSeasonRun, SEASONAL_WORLDS, type Season, seasonOn } from '../core/seasons';
import type { ThemeName } from '../core/theme-registry';
import { caseworkFor } from '../core/weekly-orders';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { seasonsWon, useSeasonStore } from '../stores/season-store';
import { SeasonSeal } from './season-seal';

const { news: t, seals } = wording().seasons;

const STAMP_LANDS_MS = 1750;
const NO_CARDS = { played: 0, found: 0 };

export interface SeasonNews {
  season: Season;
  mission: SeasonMission;
  /** The other world's mission was done already, so the season's seal is earned. */
  sealed: boolean;
  /** What opens in the wardrobe. Null if it was opened in an earlier year. */
  disguise: string | null;
}

/** Remembers which season a game began in, so one that ends after its last midnight still counts. */
export function useSeasonWatch(): void {
  const channel = useGameStateStore((s) => s.channel);
  const active = useGameStateStore((s) => s.status === 'active');
  useEffect(() => {
    if (channel && active) useSeasonStore.getState().noteGame(channel);
  }, [channel, active]);
}

interface FinishedGame {
  channel: string;
  story: ChaseStory | null;
  moves: readonly Move[];
  role: RoleType | null;
  theme: ThemeName;
  /** The career already holds this game, so its ending is being looked at again. */
  seenBefore: boolean;
}

/** Files the season's mission if the finished game carried it out. Null when it didn't. */
export function useSeasonNews({ channel, story, moves, role, theme, seenBefore }: FinishedGame): SeasonNews | null {
  const [{ run, before, won }] = useState(() => {
    const almanac = useSeasonStore.getState();
    const run = almanac.games.find((game) => game.channel === channel)?.run ?? seasonOn(new Date())?.id ?? null;
    return { run, before: (run && almanac.runs[run]) || {}, won: seasonsWon(almanac) };
  });
  const news = useMemo((): SeasonNews | null => {
    const season = run && readSeasonRun(run)?.season;
    if (!season || !story || !role) return null;
    const mission = missionDone(season, caseworkFor(story, moves, role, theme, NO_CARDS));
    if (!mission) return null;
    const { world } = mission;
    if (before[world] === undefined ? seenBefore : before[world] !== channel) return null;
    const key = `${season}-${world}`;
    return {
      season,
      mission,
      sealed: SEASONAL_WORLDS.every((each) => each === world || before[each] !== undefined),
      disguise: won.has(key) && before[world] === undefined ? null : key,
    };
  }, [run, before, won, story, moves, role, theme, seenBefore, channel]);
  useEffect(() => {
    if (run && news) useSeasonStore.getState().carryOut(run, news.mission.world, channel);
  }, [run, news, channel]);
  return news;
}

/** `quiet` when a weekly order is being stamped at the same moment. */
export function SeasonDone({ news, quiet }: { news: SeasonNews; quiet: boolean }) {
  const { season, mission, sealed } = news;
  useEffect(() => {
    if (!quiet && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return playWaxStamp(STAMP_LANDS_MS, sealed);
    }
  }, [quiet, sealed]);
  return (
    <section className="order-news" aria-label={t.label}>
      <ul>
        <li>
          <SeasonSeal season={season} />
          <span>
            <strong>
              {mission.name}
              <em>{t.label}</em>
            </strong>
            <span>{mission.praise}</span>
          </span>
        </li>
      </ul>
      <p className="order-week">{sealed ? t.earned(seals[season]) : t.half}</p>
    </section>
  );
}
