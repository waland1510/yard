import { gilded, shop, slate } from '../stagecraft/camden-market-signs';
import type { Painter } from '../street-atlas';

const FACE = '#f3d27c';
const EDGE = '#4a1512';

export const CEREMONY_SIGNS: Readonly<Record<string, Painter>> = {
  name: gilded('OPENING CEREMONY', FACE, EDGE, 0.62),
  prices: slate([
    ['THE FEAST', ''],
    ['ROAST GOOSE', 'I'],
    ['PLUM STEW', 'II'],
    ['HONEY CAKES', 'III'],
    ['ICED FANCIES', 'IV'],
  ]),
  apples: gilded('TRIBUTE PARADE', FACE, EDGE, 0.5),
  flowers: gilded('THE FEAST', FACE, EDGE, 0.5),
  'Pippin & Rose': shop('SUGARED PLUMS', '#5a1a1c'),
  'The Tea Loft': shop('ROAST & GLAZE', '#2a2420'),
  'Marlow Prints': shop('PARADE PORTRAITS', '#1f2a3c'),
  'Finch Toys': shop('PLUMES & FEATHERS', '#4a1f3a'),
  'Quill & Co': shop('WIGS & POWDER', '#3c3a44'),
  'Honey & Rye': shop('HONEY CAKES', '#5a3a14'),
  Larkspur: shop('GILDED LAURELS', '#22382c'),
  'Hallam Gloves': shop('CHARIOT POLISH', '#3a1418'),
};
