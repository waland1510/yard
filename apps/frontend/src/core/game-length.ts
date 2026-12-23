import { type GameLength, RULES } from '@yard/shared-utils';

// 40 seconds a round, going the whole distance: see docs/decisions/2026-12-22-quick-games.md.
const MINUTES: Record<GameLength, number> = { quick: 8, full: 16 };

export const LENGTH_NAMES: Record<GameLength, string> = { quick: 'Quick game', full: 'Full game' };

export function describeLength(length: GameLength): string {
  return `${RULES[length].rounds} rounds, about ${MINUTES[length]} minutes`;
}
