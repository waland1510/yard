import type { CityLook, CityStage } from '../city-look';
import { dressBoxes } from './film-boxes';
import { DUSK_PAINT } from './film-dusk';
import { buildFleet } from './film-fleet';
import { buildFlights } from './film-flights';
import { dreamHouses } from './film-houses';
import { CLEARINGS } from './film-map';
import { buildNeon } from './film-neon';
import { buildPalms } from './film-palms';
import { buildSea } from './film-sea';
import { eveningSky } from './film-sky';
import { buildTown } from './film-town';
import { dimDistantLamps } from './film-tune';

function raise({ group, plan, keep }: CityStage) {
  const fine = plan !== null;
  dimDistantLamps(group);
  const roofs = fine ? [] : dressBoxes(group);
  buildPalms(group, plan);
  const moving = [
    buildSea(group, fine),
    buildTown(group, plan),
    buildFleet(group, fine),
    buildFlights(group, fine, keep),
    buildNeon(group, plan, roofs, keep),
  ];
  return (t: number) => {
    for (const move of moving) move(t);
  };
}

export const DREAM_CITY: CityLook = {
  paint: DUSK_PAINT,
  sky: eveningSky,
  label: {
    font: '800 48px "Avenir Next", "Trebuchet MS", sans-serif',
    colour: '#fffaf0',
    shadow: 'rgba(66, 12, 66, 1)',
  },
  route: '#ffe45c',
  without: ['stPauls', 'tower', 'palace', 'parliament', 'powerStation', 'wheel', 'bridge'],
  clearings: CLEARINGS,
  houses: dreamHouses,
  raise,
};
