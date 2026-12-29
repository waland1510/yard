import { BRASS } from './shop-stand';
import type { StreetKit } from './street-kit';

const LETTERS: Record<string, readonly (readonly [number, number, number, number])[]> = {
  O: [
    [0, 0, 0.24, 1],
    [0.76, 0, 1, 1],
    [0, 0, 1, 0.2],
    [0, 0.8, 1, 1],
  ],
  P: [
    [0, 0, 0.24, 1],
    [0.76, 0.42, 1, 1],
    [0, 0.8, 1, 1],
    [0, 0.4, 1, 0.58],
  ],
  E: [
    [0, 0, 0.24, 1],
    [0, 0, 0.92, 0.2],
    [0, 0.41, 0.8, 0.59],
    [0, 0.8, 0.92, 1],
  ],
  N: [
    [0, 0, 0.24, 1],
    [0.76, 0, 1, 1],
  ],
};

export function openSign(kit: StreetKit) {
  kit.at(0.02, 1.55, 0.05, 0, () => {
    for (const side of [-1, 1]) kit.rod('ware', BRASS, [side * 0.1, 0.07, 0], [0, 0.17, -0.012], 0.0025);
    kit.slab('ware', 0x7d2320, [0, 0, 0], [0.28, 0.15, 0.007]);
    kit.slab('ware', 0xf4eedd, [0, 0, 0.002], [0.262, 0.132, 0.007]);
    for (const [i, letter] of ['O', 'P', 'E', 'N'].entries()) {
      const [left, foot, wide, tall] = [-0.112 + i * 0.059, -0.034, 0.045, 0.068];
      for (const [x0, y0, x1, y1] of LETTERS[letter])
        kit.sheet(
          'ware',
          0x8d2320,
          [left + x0 * wide, foot + y0 * tall, 0.0065],
          [(x1 - x0) * wide, 0, 0],
          [0, (y1 - y0) * tall, 0]
        );
      if (letter === 'N')
        kit.slab(
          'ware',
          0x8d2320,
          [left + wide / 2, foot + tall / 2, 0.006],
          [0.011, tall * 1.06, 0.001],
          [0, 0, 0.42]
        );
    }
  });
}
