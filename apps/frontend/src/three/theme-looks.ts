import type { DistrictLook } from './district-look';
import { DREAM } from './look-dream';
import { WIZARDING } from './look-wizarding';

export const THEME_LOOKS: Partial<Record<string, DistrictLook>> = { 'harry-potter': WIZARDING, barbie: DREAM };
