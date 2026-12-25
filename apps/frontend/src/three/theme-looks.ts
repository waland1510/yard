import type { DistrictLook } from './district-look';
import { CAPITOL } from './look-capitol';
import { DREAM } from './look-dream';
import { WIZARDING } from './look-wizarding';

export const THEME_LOOKS: Partial<Record<string, DistrictLook>> = {
  'harry-potter': WIZARDING,
  barbie: DREAM,
  'hunger-games': CAPITOL,
};
