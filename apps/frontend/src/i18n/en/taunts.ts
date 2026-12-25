import { tauntsFor } from '@yard/shared-utils';
import type { ThemeName } from '../../core/theme-registry';

/** What Mr. X can leave on a card. The server deals the same ones out, so their order matters. */
export const taunts: Record<ThemeName, readonly string[]> = {
  classic: tauntsFor('classic'),
  'harry-potter': tauntsFor('harry-potter'),
  barbie: tauntsFor('barbie'),
  'hunger-games': tauntsFor('hunger-games'),
  toronto: tauntsFor('toronto'),
};
