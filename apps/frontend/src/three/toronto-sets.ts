import type { LandmarkScene } from '../core/map-data';
import { bakerStreet } from './toronto/baker-street';
import { bank } from './toronto/bank';
import { battersea } from './toronto/battersea';
import { bondStreet } from './toronto/bond-street';
import { buckinghamPalace } from './toronto/buckingham-palace';
import { camdenMarket } from './toronto/camden-market';
import { chinatown } from './toronto/chinatown';
import { coventGarden } from './toronto/covent-garden';
import { holborn } from './toronto/holborn';
import { hydePark } from './toronto/hyde-park';
import { kingsCross } from './toronto/kings-cross';
import { leicesterSquare } from './toronto/leicester-square';
import { liverpoolStreet } from './toronto/liverpool-street';
import { marylebone } from './toronto/marylebone';
import { mileEnd } from './toronto/mile-end';
import { naturalHistoryMuseum } from './toronto/natural-history-museum';
import { nottingHill } from './toronto/notting-hill';
import { oxfordCircus } from './toronto/oxford-circus';
import { piccadillyCircus } from './toronto/piccadilly-circus';
import { regentsPark } from './toronto/regents-park';
import { somersetHouse } from './toronto/somerset-house';
import { stPauls } from './toronto/st-pauls';
import { towerBridge } from './toronto/tower-bridge';
import { towerHill } from './toronto/tower-hill';
import { trafalgarSquare } from './toronto/trafalgar-square';
import { waterloo } from './toronto/waterloo';
import { westminster } from './toronto/westminster';
import type { Restyle } from './world-set';

export const TORONTO_SETS: Record<LandmarkScene, Restyle> = {
  'regents-park': regentsPark,
  marylebone,
  'baker-street': bakerStreet,
  'camden-market': camdenMarket,
  'kings-cross': kingsCross,
  'notting-hill': nottingHill,
  'hyde-park': hydePark,
  'oxford-circus': oxfordCircus,
  chinatown,
  'piccadilly-circus': piccadillyCircus,
  'trafalgar-square': trafalgarSquare,
  'covent-garden': coventGarden,
  'leicester-square': leicesterSquare,
  'natural-history-museum': naturalHistoryMuseum,
  'buckingham-palace': buckinghamPalace,
  'somerset-house': somersetHouse,
  'mile-end': mileEnd,
  westminster,
  'tower-bridge': towerBridge,
  'tower-hill': towerHill,
  'st-pauls': stPauls,
  bank,
  'liverpool-street': liverpoolStreet,
  waterloo,
  'bond-street': bondStreet,
  battersea,
  holborn,
};
