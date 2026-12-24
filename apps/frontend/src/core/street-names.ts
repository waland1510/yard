import { wording } from '../i18n/wording';
import type { ThemeName } from './theme-registry';

/** By the district each stop is drawn in, so the City gets bankers and Soho gets jazz. */
export const LONDON_STREETS = wording().places.streets;

export const streetName = (nodeId: number, theme: ThemeName): string => wording().places.street(nodeId, theme);
