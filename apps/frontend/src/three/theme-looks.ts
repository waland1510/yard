import type { DistrictLook } from './district-look';
import { DREAM } from './look-dream';
import { PANEM, PANEM_EVENING } from './look-panem';
import { TORONTO, torontoAround } from './look-toronto';
import { WIZARDING } from './look-wizarding';

export const THEME_LOOKS: Partial<Record<string, DistrictLook>> = {
  'harry-potter': WIZARDING,
  barbie: DREAM,
  'hunger-games': PANEM,
  toronto: TORONTO,
};

/** The streets round a landmark, by the sky over it, where a world's landmarks keep other hours than its streets. */
const UNDER: Partial<Record<string, DistrictLook>> = {
  'hunger-games': PANEM_EVENING,
  'hunger-games-night': PANEM_EVENING,
  'hunger-games-moonless': PANEM_EVENING,
};

export function landmarkLook(theme: string, sky: string): DistrictLook | undefined {
  if (theme === 'toronto') return torontoAround(sky);
  return UNDER[sky] ?? THEME_LOOKS[theme];
}
