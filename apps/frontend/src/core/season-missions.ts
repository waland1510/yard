import type { GameLength } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import {
  CAMDEN_MARKET,
  COVENT_GARDEN,
  HYDE_PARK,
  NOTTING_HILL,
  OXFORD_CIRCUS,
  REGENTS_PARK,
  ST_PAULS,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
} from './landmark-nodes';
import { isSeasonal, SEASONAL_WORLDS, type Season, type SeasonalWorld } from './seasons';
import { type Casework, rode, visited } from './weekly-orders';

const written = wording().seasons.missions;

export interface SeasonMission {
  world: SeasonalWorld;
  name: string;
  task: string;
  /** Somebody at the office, on hearing it has been done. */
  praise: string;
  /** Set for the ones with too far to go in a quick game. */
  length?: GameLength;
}

interface Check {
  done: (game: Casework) => boolean;
  length?: GameLength;
}

const stopsAt = (...stops: readonly number[]): Check => ({
  done: (game) => stops.every((stop) => visited(game, stop)),
  length: stops.length > 1 ? 'full' : undefined,
});

/** Either side can carry out every one of them, and only by winning. */
const CHECKS: Record<Season, Record<SeasonalWorld, Check>> = {
  winter: {
    classic: stopsAt(TRAFALGAR_SQUARE, OXFORD_CIRCUS),
    toronto: stopsAt(TRAFALGAR_SQUARE, COVENT_GARDEN),
  },
  spring: {
    classic: stopsAt(REGENTS_PARK, NOTTING_HILL),
    toronto: stopsAt(REGENTS_PARK),
  },
  summer: {
    classic: stopsAt(COVENT_GARDEN, HYDE_PARK),
    toronto: { done: (game) => rode(game, 'underground') === 0 },
  },
  autumn: {
    classic: stopsAt(TOWER_HILL, ST_PAULS),
    toronto: stopsAt(CAMDEN_MARKET, COVENT_GARDEN),
  },
};

export const missionFor = (season: Season, world: SeasonalWorld): SeasonMission => ({
  world,
  length: CHECKS[season][world].length,
  ...written[season][world],
});

export const missionsOf = (season: Season): SeasonMission[] =>
  SEASONAL_WORLDS.map((world) => missionFor(season, world));

/** The mission this game carried out, if it was played in one of the season's worlds. */
export function missionDone(season: Season, game: Casework): SeasonMission | null {
  if (!isSeasonal(game.theme) || !game.won || !CHECKS[season][game.theme].done(game)) return null;
  return missionFor(season, game.theme);
}
