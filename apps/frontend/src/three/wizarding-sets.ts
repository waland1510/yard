import type { LandmarkScene } from '../core/map-data';
import { bakerStreet } from './wizarding/baker-street';
import { bank } from './wizarding/bank';
import { battersea } from './wizarding/battersea';
import { bondStreet } from './wizarding/bond-street';
import { buckinghamPalace } from './wizarding/buckingham-palace';
import { camdenMarket } from './wizarding/camden-market';
import { chinatown } from './wizarding/chinatown';
import { coventGarden } from './wizarding/covent-garden';
import { holborn } from './wizarding/holborn';
import { hydePark } from './wizarding/hyde-park';
import { kingsCross } from './wizarding/kings-cross';
import { leicesterSquare } from './wizarding/leicester-square';
import { liverpoolStreet } from './wizarding/liverpool-street';
import { marylebone } from './wizarding/marylebone';
import { mileEnd } from './wizarding/mile-end';
import { naturalHistoryMuseum } from './wizarding/natural-history-museum';
import { nottingHill } from './wizarding/notting-hill';
import { oxfordCircus } from './wizarding/oxford-circus';
import { piccadillyCircus } from './wizarding/piccadilly-circus';
import { regentsPark } from './wizarding/regents-park';
import { somersetHouse } from './wizarding/somerset-house';
import { stPauls } from './wizarding/st-pauls';
import { towerBridge } from './wizarding/tower-bridge';
import { towerHill } from './wizarding/tower-hill';
import { trafalgarSquare } from './wizarding/trafalgar-square';
import { waterloo } from './wizarding/waterloo';
import { westminster } from './wizarding/westminster';
import type { Restyle } from './world-set';

export const WIZARDING_SETS: Record<LandmarkScene, Restyle> = {
  'somerset-house': somersetHouse,
  battersea,
  'notting-hill': nottingHill,
  'natural-history-museum': naturalHistoryMuseum,
  chinatown,
  'hyde-park': hydePark,
  'buckingham-palace': buckinghamPalace,
  'trafalgar-square': trafalgarSquare,
  'covent-garden': coventGarden,
  'camden-market': camdenMarket,
  westminster,
  'mile-end': mileEnd,
  marylebone,
  holborn,
  'bond-street': bondStreet,
  waterloo,
  'liverpool-street': liverpoolStreet,
  bank,
  'st-pauls': stPauls,
  'tower-bridge': towerBridge,
  'tower-hill': towerHill,
  'leicester-square': leicesterSquare,
  'piccadilly-circus': piccadillyCircus,
  'oxford-circus': oxfordCircus,
  'baker-street': bakerStreet,
  'regents-park': regentsPark,
  'kings-cross': kingsCross,
};
