import type { Stock } from './stock-art';
import type { Goods } from './street-shops';

export interface PiazzaShop {
  name: string;
  stock: Stock;
  goods: Goods;
  paint: string;
}

const shop = (name: string, goods: Goods, paint: string, stock: Stock = goods): PiazzaShop => ({
  name,
  goods,
  paint,
  stock,
});

const [GREEN, WINE, NAVY, OAK] = ['#1f423b', '#5a2230', '#26364a', '#4a3322'];

/** From the arch outwards: four to its left, then four to its right. */
export const ARCADE: readonly PiazzaShop[] = [
  shop('Pippin & Rose', 'flowers', GREEN),
  shop('The Tea Loft', 'tea', WINE),
  shop('Marlow Prints', 'books', NAVY),
  shop('Finch Toys', 'clocks', OAK, 'finds'),
  shop('Quill & Co', 'books', GREEN),
  shop('Honey & Rye', 'cakes', WINE),
  shop('Larkspur', 'flowers', NAVY),
  shop('Hallam Gloves', 'hats', OAK),
];

/** Under the glass roof, from the front to the back: the left side, then the right side. */
export const ROWS: readonly PiazzaShop[] = [
  shop('The Hatbox', 'hats', GREEN),
  shop('Second Edition', 'books', GREEN),
  shop('Jam & Pickle', 'cheese', GREEN, 'sundries'),
  shop('Best Foot', 'shoes', GREEN),
  shop('Tick & Tock', 'clocks', GREEN),
  shop('The Cheese Board', 'cheese', GREEN),
  shop('Long Players', 'records', GREEN),
  shop('Bygones', 'spectacles', GREEN, 'finds'),
];

export const COUNTERS: readonly PiazzaShop[] = [
  shop('Hot Buns', 'cakes', GREEN),
  shop('Fresh Posies', 'flowers', GREEN),
];
