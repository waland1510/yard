import { type GameLength, RULES } from '@yard/shared-utils';
import { wording } from '../i18n/wording';

const t = wording().table.length;

// 40 seconds a round, going the whole distance: see docs/decisions/2026-12-22-quick-games.md.
const MINUTES: Record<GameLength, number> = { quick: 8, full: 16 };

export const LENGTH_NAMES: Record<GameLength, string> = t.names;

export const describeLength = (length: GameLength): string => t.lasts(RULES[length].rounds, MINUTES[length]);

/** The name and what it means, in one line. */
export const lengthLine = (length: GameLength): string => t.line(length, RULES[length].rounds, MINUTES[length]);
