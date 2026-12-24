import type { LandmarkScene } from '../core/map-data';
import type { DistrictLook, Dressing } from './district-look';
import { LOOKS } from './district-looks';
import type { District } from './districts';
import type { House } from './house-plan';
import { lit, type StreetKit } from './street-kit';

type Hour = 'day' | 'dusk' | 'night';

interface Neighbourhood {
  district: District;
  hour: Hour;
  historic?: boolean;
}

const NEIGHBOURHOODS: Record<LandmarkScene, Neighbourhood> = {
  'tower-bridge': { district: 'east', hour: 'night' },
  'somerset-house': { district: 'city', hour: 'dusk', historic: true },
  battersea: { district: 'north', hour: 'night' },
  'notting-hill': { district: 'kensington', hour: 'day' },
  'natural-history-museum': { district: 'kensington', hour: 'dusk' },
  chinatown: { district: 'soho', hour: 'night' },
  'hyde-park': { district: 'kensington', hour: 'day' },
  'buckingham-palace': { district: 'kensington', hour: 'dusk' },
  'trafalgar-square': { district: 'city', hour: 'dusk', historic: true },
  'covent-garden': { district: 'bloomsbury', hour: 'dusk' },
  'camden-market': { district: 'north', hour: 'night' },
  westminster: { district: 'city', hour: 'night', historic: true },
  'mile-end': { district: 'east', hour: 'dusk' },
  marylebone: { district: 'bloomsbury', hour: 'dusk' },
  holborn: { district: 'bloomsbury', hour: 'night' },
  'bond-street': { district: 'kensington', hour: 'night' },
  waterloo: { district: 'southbank', hour: 'dusk' },
  'liverpool-street': { district: 'east', hour: 'dusk' },
  bank: { district: 'city', hour: 'night' },
  'st-pauls': { district: 'city', hour: 'dusk' },
  'tower-hill': { district: 'city', hour: 'night' },
  'leicester-square': { district: 'soho', hour: 'night' },
  'piccadilly-circus': { district: 'city', hour: 'night', historic: true },
  'oxford-circus': { district: 'soho', hour: 'night' },
  'baker-street': { district: 'bloomsbury', hour: 'night' },
  'regents-park': { district: 'kensington', hour: 'day' },
  'kings-cross': { district: 'north', hour: 'night' },
};

const HOURS: Record<Hour, { shine: number; lamps: number; home: number }> = {
  day: { shine: 0.35, lamps: 0, home: 0.08 },
  dusk: { shine: 0.85, lamps: 0.8, home: 0.3 },
  night: { shine: 1.1, lamps: 1.1, home: 0.36 },
};

const CEILING = 16;
const LAMP_REACH = 13;
export const SOAKED = 0.7;

function lowered(house: House, home: number): House {
  const { groundHeight, floors, floorHeight } = house;
  return {
    ...house,
    home,
    groundHeight: Math.min(groundHeight, CEILING),
    floors: Math.min(floors, Math.floor((CEILING - Math.min(groundHeight, CEILING)) / floorHeight)),
  };
}

function oldHouse(next: () => House): House {
  let house = next();
  for (let tries = 0; house.floors === 0 && tries < 8; tries++) house = next();
  return house;
}

function relit(look: DistrictLook, { hour, historic }: Neighbourhood, wet: boolean): DistrictLook {
  const { shine, lamps, home } = HOURS[hour];
  const night = hour !== 'day';
  const kindle = night && !look.night;
  return {
    ...look,
    wet: wet ? SOAKED : undefined,
    night,
    shine,
    lamps: { ...look.lamps, intensity: lamps, reach: LAMP_REACH },
    dress: (atlas, rng): Dressing => {
      const dressing = look.dress(atlas, rng);
      return {
        ...dressing,
        house: (random, beside) => {
          const next = () => dressing.house(random, beside);
          return lowered(historic ? oldHouse(next) : next(), home);
        },
        corner: (random, turn) => {
          const { house, ...rest } = dressing.corner(random, turn);
          return { house: lowered(house, home), ...rest };
        },
        lamp: (kit: StreetKit, near: boolean) => {
          dressing.lamp(kit, near);
          if (kindle && !dressing.globes) kit.slab('glow', lit(0xffd9a0, 1.9), [0, 3.96, 0], [0.3, 0.42, 0.3]);
        },
        skyline: undefined,
      };
    },
  };
}

export function neighbourhoodLook(landmark: LandmarkScene, wet: boolean): DistrictLook {
  const neighbourhood = NEIGHBOURHOODS[landmark];
  return relit(LOOKS[neighbourhood.district], neighbourhood, wet);
}
