import { landmarkNames } from '../../core/map-data';
import type { CityLook, CityStage } from '../city-look';
import { buildStreetcars } from './film-city-cars';
import { CLEARINGS } from './film-city-map';
import { LAKE_NIGHT, lakeSky } from './film-city-night';
import { buildSights } from './film-city-sights';

function raise(stage: CityStage) {
  const moving = [buildSights(stage), buildStreetcars(stage.group, stage.plan !== null)];
  return (t: number) => {
    for (const move of moving) move(t);
  };
}

export const TORONTO_CITY: CityLook = {
  paint: LAKE_NIGHT,
  sky: lakeSky,
  label: {
    font: '700 48px "Gill Sans", "Trebuchet MS", sans-serif',
    colour: '#fff1d2',
    shadow: 'rgba(4, 14, 26, 1)',
  },
  names: landmarkNames('toronto'),
  without: ['stPauls', 'tower', 'palace', 'parliament', 'powerStation', 'bridge'],
  clearings: CLEARINGS,
  raise,
};
