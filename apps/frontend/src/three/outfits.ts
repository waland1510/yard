import type { OutfitId } from '../core/wardrobe';
import type { Gesture, Wearer } from './outfit-kit';
import { president } from './outfits-capitol';
import { beefeater, pearly, phoneBox, pink, sweep, witch } from './outfits-costume';
import { astronaut, flamingo, roller, stage } from './outfits-dream';
import { candelabra } from './outfits-panem';
import { weathercock } from './outfits-panem-cockerel';
import { usher } from './outfits-panem-usher';
import { grandWig } from './outfits-panem-wig';
import { gent, jogger, tourist, trench } from './outfits-street';
import { commuter, goalie, greenBin, inspector, stacked } from './outfits-toronto';
import { armour, darkRobes, prisoner, seeker } from './outfits-wizarding';

export const TAILORS: Record<OutfitId, (wearer: Wearer) => Gesture> = {
  trench,
  tourist,
  jogger,
  sweep,
  gent,
  pearly,
  beefeater,
  'phone-box': phoneBox,
  'dark-robes': darkRobes,
  witch,
  prisoner,
  seeker,
  armour,
  stage,
  pink,
  roller,
  astronaut,
  flamingo,
  president,
  usher,
  'grand-wig': grandWig,
  candelabra,
  weathercock,
  commuter,
  goalie,
  inspector,
  'green-bin': greenBin,
  stacked,
};
