import type { DistrictLook } from './district-look';
import type { District } from './districts';
import { BLOOMSBURY } from './look-bloomsbury';
import { CITY } from './look-city';
import { EAST } from './look-east';
import { KENSINGTON } from './look-kensington';
import { NORTH } from './look-north';
import { SOHO } from './look-soho';
import { SOUTHBANK } from './look-southbank';

export const LOOKS: Record<District, DistrictLook> = {
  city: CITY,
  soho: SOHO,
  kensington: KENSINGTON,
  east: EAST,
  southbank: SOUTHBANK,
  north: NORTH,
  bloomsbury: BLOOMSBURY,
};
