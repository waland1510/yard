import type { Rank } from '../i18n/en/career';
import { wording } from '../i18n/wording';
import type { CareerSide } from './career';
import type { ThemeName } from './theme-registry';

export type { Rank };

const { ranks, themedTitles, issuers, reward, atTheYard } = wording().career;

const REWARDS: readonly number[] = [5, 50, 250, 1000, 5000, 10_000, 50_000, 100_000, 1_000_000];

/** The career belongs to Scotland Yard, so a themed title keeps the Yard's own beside it. */
export function rankFor(side: CareerSide, rank: number, theme: ThemeName = 'classic'): Rank {
  const yard = ranks[side][rank];
  if (theme === 'classic') return yard;
  return { title: themedTitles[theme][side][rank], remark: atTheYard(yard.title) };
}

export const rewardFor = (rank: number): number => REWARDS[rank];

export const formatReward = (amount: number, theme: ThemeName = 'classic'): string => reward(amount, theme);

export const issuerFor = (theme: ThemeName = 'classic'): string => issuers[theme];
