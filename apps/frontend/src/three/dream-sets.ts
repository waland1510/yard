import type { LandmarkScene } from '../core/map-data';
import { bakerStreet } from './dream/baker-street';
import { bank } from './dream/bank';
import { battersea } from './dream/battersea';
import { bondStreet } from './dream/bond-street';
import { buckinghamPalace } from './dream/buckingham-palace';
import { camdenMarket } from './dream/camden-market';
import { chinatown } from './dream/chinatown';
import { coventGarden } from './dream/covent-garden';
import { holborn } from './dream/holborn';
import { hydePark } from './dream/hyde-park';
import { kingsCross } from './dream/kings-cross';
import { leicesterSquare } from './dream/leicester-square';
import { liverpoolStreet } from './dream/liverpool-street';
import { marylebone } from './dream/marylebone';
import { mileEnd } from './dream/mile-end';
import { naturalHistoryMuseum } from './dream/natural-history-museum';
import { nottingHill } from './dream/notting-hill';
import { oxfordCircus } from './dream/oxford-circus';
import { piccadillyCircus } from './dream/piccadilly-circus';
import { regentsPark } from './dream/regents-park';
import { somersetHouse } from './dream/somerset-house';
import { stPauls } from './dream/st-pauls';
import { towerBridge } from './dream/tower-bridge';
import { towerHill } from './dream/tower-hill';
import { trafalgarSquare } from './dream/trafalgar-square';
import { waterloo } from './dream/waterloo';
import { westminster } from './dream/westminster';
import type { Restyle } from './world-set';

export const DREAM_SETS: Record<LandmarkScene, Restyle> = {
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
