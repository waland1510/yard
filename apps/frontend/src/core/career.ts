import { FULL_GAME, type RoleType } from '@yard/shared-utils';
import type { ChaseStory } from './chase-story';
import { medalsForGame } from './medals';
import type { ThemeName } from './theme-registry';

export type CareerSide = 'detective' | 'fugitive';

export interface CaseRecord {
  channel: string;
  /** Older case files recorded no world. They still count towards both ladders. */
  theme?: ThemeName;
  /** Number of the chapter cleared in The Midnight Conspiracy, if any. */
  midnight?: number;
  side: CareerSide;
  won: boolean;
  rounds: number;
  points: number;
}

export interface Standing {
  points: number;
  rank: number;
  /** Share of the way from this rank to the next, 0 to 1. */
  progress: number;
  /** Null at the top of the ladder. */
  toNext: number | null;
}

export interface CaseOutcome {
  record: CaseRecord;
  before: Standing;
  after: Standing;
  promoted: boolean;
}

export interface CareerStats {
  games: number;
  captures: number;
  escapes: number;
  longestRun: number | null;
  quickestCapture: number | null;
  bestStreak: number;
}

export const RANK_POINTS: readonly number[] = [0, 40, 150, 350, 650, 1100, 1700, 2500, 3500];

const WIN = 60;
const LOSS = 20;
const PER_MEDAL = 10;
const PER_ROUND = 2;

/** Demo games all share made-up channels, so they never count. */
export function countsTowardsCareer(channel: string): boolean {
  return channel !== '' && !channel.startsWith('mock');
}

/** A shorter game pays in proportion, so length is never the quick way to a promotion. */
export function closeCase(channel: string, story: ChaseStory, role: RoleType): CaseRecord {
  const side: CareerSide = role === 'culprit' ? 'fugitive' : 'detective';
  const won = (story.captor === null) === (side === 'fugitive');
  const rounds = story.legs.length;
  const share = story.rules.rounds / FULL_GAME.rounds;
  const medals = medalsForGame(story, role).length * PER_MEDAL;
  const base = Math.round(((won ? WIN : LOSS) + medals) * share);
  if (side === 'fugitive') {
    return { channel, side, won, rounds, points: base + rounds * (won ? PER_ROUND : 1) };
  }
  const roundsSaved = won ? Math.max(0, story.rules.rounds - rounds) : 0;
  return { channel, side, won, rounds, points: base + roundsSaved * PER_ROUND };
}

export function standingFor(points: number): Standing {
  const rank = RANK_POINTS.filter((needed) => points >= needed).length - 1;
  const next = RANK_POINTS[rank + 1];
  if (next === undefined) return { points, rank, progress: 1, toNext: null };
  const floor = RANK_POINTS[rank];
  return { points, rank, progress: (points - floor) / (next - floor), toNext: next - points };
}

export function pointsOn(side: CareerSide, games: readonly CaseRecord[]): number {
  return games.reduce((sum, game) => sum + (game.side === side ? game.points : 0), 0);
}

/**
 * What a finished game did for the career. A game already on file gives the same answer
 * again, so a reload repeats the promotion without paying for it twice. Null if the file
 * holds this game for the other side.
 */
export function appraise(games: readonly CaseRecord[], fresh: CaseRecord): CaseOutcome | null {
  const filed = games.findIndex(({ channel }) => channel === fresh.channel);
  const record = games[filed] ?? fresh;
  if (record.side !== fresh.side) return null;
  const earlier = filed < 0 ? games : games.slice(0, filed);
  const before = standingFor(pointsOn(record.side, earlier));
  const after = standingFor(before.points + record.points);
  return { record, before, after, promoted: after.rank > before.rank };
}

export function careerStats(games: readonly CaseRecord[]): CareerStats {
  const captures = games.filter(({ side, won }) => won && side === 'detective');
  const runs = games.filter(({ side }) => side === 'fugitive');
  let streak = 0;
  let bestStreak = 0;
  for (const { won } of games) {
    streak = won ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  return {
    games: games.length,
    captures: captures.length,
    escapes: runs.filter(({ won }) => won).length,
    longestRun: runs.length > 0 ? Math.max(...runs.map(({ rounds }) => rounds)) : null,
    quickestCapture: captures.length > 0 ? Math.min(...captures.map(({ rounds }) => rounds)) : null,
    bestStreak,
  };
}
