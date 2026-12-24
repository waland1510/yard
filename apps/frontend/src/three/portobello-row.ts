import type { Head } from './carved-front';

export type Board = 'books' | 'records' | 'bakery';

export interface House {
  width: number;
  wall: number;
  floors: readonly [number, number, number];
  heads: readonly [Head, Head];
  roof: 'mansard' | 'parapet';
  dress: 'balcony' | 'boxes' | 'wisteria' | 'plain';
  shop?: Board;
  door?: number;
  side?: 1 | -1;
  wide?: boolean;
}

export const TERRACE: readonly House[] = [
  {
    width: 5.1,
    wall: 0x9cc0d2,
    floors: [3.45, 3.1, 2.7],
    heads: ['hood', 'lintel'],
    roof: 'mansard',
    dress: 'boxes',
    door: 0x8c2f3a,
    side: 1,
  },
  {
    width: 5.6,
    wall: 0xb7a8d0,
    floors: [3.45, 3.2, 2.8],
    heads: ['pediment', 'lintel'],
    roof: 'parapet',
    dress: 'balcony',
    door: 0x22394f,
    side: -1,
    wide: true,
  },
  {
    width: 5.278,
    wall: 0xeae2d2,
    floors: [3.45, 3.0, 2.7],
    heads: ['keystone', 'keystone'],
    roof: 'mansard',
    dress: 'boxes',
    door: 0x2f5d4a,
    side: 1,
  },
  {
    width: 5.2,
    wall: 0xefbf6c,
    floors: [3.42, 3.1, 2.7],
    heads: ['hood', 'lintel'],
    roof: 'mansard',
    dress: 'boxes',
    shop: 'bakery',
  },
  {
    width: 4.6,
    wall: 0x7fb9ae,
    floors: [3.45, 3.0, 2.6],
    heads: ['lintel', 'lintel'],
    roof: 'parapet',
    dress: 'plain',
    door: 0xe0b040,
    side: 1,
  },
  {
    width: 5.062,
    wall: 0xf0e7d6,
    floors: [3.45, 3.2, 2.8],
    heads: ['pediment', 'keystone'],
    roof: 'mansard',
    dress: 'balcony',
    door: 0x31586f,
    side: -1,
    wide: true,
  },
  {
    width: 5.2,
    wall: 0xe3a09c,
    floors: [3.42, 3.1, 2.75],
    heads: ['hood', 'lintel'],
    roof: 'parapet',
    dress: 'boxes',
    shop: 'books',
  },
  {
    width: 5.062,
    wall: 0xf2d196,
    floors: [3.45, 3.0, 2.65],
    heads: ['keystone', 'lintel'],
    roof: 'mansard',
    dress: 'wisteria',
    door: 0x3f6b57,
    side: 1,
    wide: true,
  },
  {
    width: 4.6,
    wall: 0xa3bf9f,
    floors: [3.45, 3.2, 2.8],
    heads: ['hood', 'keystone'],
    roof: 'parapet',
    dress: 'balcony',
    door: 0x7a2636,
    side: -1,
  },
  {
    width: 5.2,
    wall: 0x8db1d0,
    floors: [3.42, 3.1, 2.7],
    heads: ['lintel', 'lintel'],
    roof: 'mansard',
    dress: 'boxes',
    shop: 'records',
  },
  {
    width: 5.278,
    wall: 0xdf9f80,
    floors: [3.45, 3.2, 2.7],
    heads: ['pediment', 'lintel'],
    roof: 'parapet',
    dress: 'balcony',
    door: 0x1f3c36,
    side: 1,
    wide: true,
  },
  {
    width: 5.6,
    wall: 0xaed3c1,
    floors: [3.45, 3.0, 2.8],
    heads: ['keystone', 'keystone'],
    roof: 'mansard',
    dress: 'boxes',
    door: 0xc8603f,
    side: -1,
  },
  {
    width: 5.1,
    wall: 0xdcb9c6,
    floors: [3.45, 3.1, 2.7],
    heads: ['hood', 'lintel'],
    roof: 'parapet',
    dress: 'plain',
    door: 0x28324a,
    side: 1,
  },
];

export function rowOf(widths: readonly number[]): number[] {
  let left = -widths.reduce((sum, width) => sum + width, 0) / 2;
  return widths.map((width) => {
    left += width;
    return left - width / 2;
  });
}
