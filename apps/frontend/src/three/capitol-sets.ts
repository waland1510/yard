import type { LandmarkScene } from '../core/map-data';
import { bakerStreet } from './capitol/baker-street';
import { bank } from './capitol/bank';
import { battersea } from './capitol/battersea';
import { bondStreet } from './capitol/bond-street';
import { buckinghamPalace } from './capitol/buckingham-palace';
import { camdenMarket } from './capitol/camden-market';
import { chinatown } from './capitol/chinatown';
import { coventGarden } from './capitol/covent-garden';
import { holborn } from './capitol/holborn';
import { hydePark } from './capitol/hyde-park';
import { kingsCross } from './capitol/kings-cross';
import { leicesterSquare } from './capitol/leicester-square';
import { liverpoolStreet } from './capitol/liverpool-street';
import { marylebone } from './capitol/marylebone';
import { mileEnd } from './capitol/mile-end';
import { naturalHistoryMuseum } from './capitol/natural-history-museum';
import { nottingHill } from './capitol/notting-hill';
import { oxfordCircus } from './capitol/oxford-circus';
import { piccadillyCircus } from './capitol/piccadilly-circus';
import { regentsPark } from './capitol/regents-park';
import { somersetHouse } from './capitol/somerset-house';
import { stPauls } from './capitol/st-pauls';
import { towerBridge } from './capitol/tower-bridge';
import { towerHill } from './capitol/tower-hill';
import { trafalgarSquare } from './capitol/trafalgar-square';
import { waterloo } from './capitol/waterloo';
import { westminster } from './capitol/westminster';
import type { Restyle } from './world-set';

export const CAPITOL_SETS: Record<LandmarkScene, Restyle> = {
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
