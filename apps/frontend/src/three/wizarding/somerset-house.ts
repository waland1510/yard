import type { Restyle } from '../world-set';
import { snowLanterns, winterBand } from './somerset-house-band';
import { icePalace } from './somerset-house-palace';
import { hareSleigh } from './somerset-house-sleigh';

export const somersetHouse: Restyle = {
  without: ['rink-sign'],
  *add(stage) {
    icePalace(stage);
    snowLanterns(stage);
    yield;
    hareSleigh(stage);
    yield;
    winterBand(stage);
  },
};
