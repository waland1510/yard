import { arrivals } from '../core/arrivals';
import { type CityLook, LONDON } from './city-look';

const cities = arrivals<CityLook>(
  {
    'harry-potter': async () => (await import('./wizarding/film-city')).WIZARDING_CITY,
    barbie: async () => (await import('./dream/film-city')).DREAM_CITY,
    'hunger-games': async () => (await import('./capitol/film-city')).CAPITOL_CITY,
    toronto: async () => (await import('./toronto/film-city')).TORONTO_CITY,
  },
  'Getaway film: London stands in for'
);

export const hasCity = cities.has;
export const loadCity = cities.load;
/** The city the getaway film flies over. London's until a world's own has arrived. */
export const cityLook = (theme: string): CityLook => cities.get(theme) ?? LONDON;
