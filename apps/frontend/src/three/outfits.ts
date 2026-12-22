import type { OutfitId } from '../core/wardrobe';
import type { Gesture, Wearer } from './outfit-kit';
import { beefeater, pearly, phoneBox, pink, sweep, witch } from './outfits-costume';
import { gent, jogger, tourist, trench } from './outfits-street';

export const TAILORS: Record<OutfitId, (wearer: Wearer) => Gesture> = {
  trench,
  tourist,
  jogger,
  sweep,
  gent,
  pearly,
  beefeater,
  'phone-box': phoneBox,
  witch,
  pink,
};
