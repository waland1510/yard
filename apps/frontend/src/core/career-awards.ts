import { difficultyOf } from '@yard/shared-utils';
import { type CaseRecord, careerStats, countsTowardsCareer, pointsOn, RANK_POINTS } from './career';
import { chaptersCleared } from './midnight';
import { THEME_NAMES, type ThemeName } from './theme-registry';

export type PinId = ThemeName | 'streak' | 'versatile' | 'hard' | 'inspector' | 'all' | 'key' | 'dial';

export interface Achievement {
  id: PinId;
  value: number;
  target: number;
  earned: boolean;
}

function achievement(id: PinId, value: number, target = 1): Achievement {
  return { id, value: Math.min(value, target), target, earned: value >= target };
}

/** Rebuild from the ledger so older cases earn every pin we can verify. */
export function achievements(games: readonly CaseRecord[]): Achievement[] {
  const worlds = new Set<ThemeName>();
  const sides = new Set<CaseRecord['side']>();
  const streakTarget = 3;
  let streak = 0;
  let hard = false;
  for (const game of games) {
    if (streak < streakTarget) streak = game.won ? streak + 1 : 0;
    if (!game.won) continue;
    if (game.theme) worlds.add(game.theme);
    sides.add(game.side);
    if (difficultyOf(game.channel) === 'hard') hard = true;
  }
  const cleared = chaptersCleared(games);
  const worldPins = THEME_NAMES.map((theme) => achievement(theme, Number(worlds.has(theme))));
  return [
    ...worldPins,
    achievement('versatile', sides.size, 2),
    achievement('streak', streak, streakTarget),
    achievement('hard', Number(hard)),
    achievement('inspector', pointsOn('detective', games), RANK_POINTS[3]),
    achievement('all', worldPins.filter((pin) => pin.earned).length, worldPins.length),
    achievement('key', cleared, 2),
    achievement('dial', cleared, 5),
  ];
}

export function personalRecords(games: readonly CaseRecord[], theme?: ThemeName) {
  const cases = theme ? games.filter((game) => game.theme === theme) : games;
  let streak = 0;
  let highScore = 0;
  for (const game of cases) {
    streak = game.won ? streak + 1 : 0;
    highScore = Math.max(highScore, game.points);
  }
  return { ...careerStats(cases), streak, highScore };
}

export type RecordKey = 'quickestCapture' | 'longestRun' | 'bestStreak' | 'highScore';

/** Announce improvements in this world, leaving the first result as a baseline. */
export function careerHighlights(games: readonly CaseRecord[], record: CaseRecord) {
  if (!countsTowardsCareer(record.channel) || games.some((game) => game.channel === record.channel)) return null;
  const next = [...games, record];
  const owned = new Set(
    achievements(games)
      .filter((pin) => pin.earned)
      .map((pin) => pin.id)
  );
  const pins = achievements(next)
    .filter((pin) => pin.earned && !owned.has(pin.id))
    .map((pin) => pin.id);
  const before = personalRecords(games, record.theme);
  const after = personalRecords(next, record.theme);
  const records: { key: RecordKey; value: number }[] = [];
  if (
    before.quickestCapture !== null &&
    after.quickestCapture !== null &&
    after.quickestCapture < before.quickestCapture
  ) {
    records.push({ key: 'quickestCapture', value: after.quickestCapture });
  }
  if (before.longestRun !== null && after.longestRun !== null && after.longestRun > before.longestRun) {
    records.push({ key: 'longestRun', value: after.longestRun });
  }
  if (before.bestStreak > 0 && after.bestStreak > before.bestStreak) {
    records.push({ key: 'bestStreak', value: after.bestStreak });
  }
  if (before.games && after.highScore > before.highScore) records.push({ key: 'highScore', value: after.highScore });
  return { theme: record.theme, pins, records };
}
