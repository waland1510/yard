import { lit, type Point, type StreetKit } from '../street-kit';

type Stroke = readonly [x: number, y: number, w: number, h: number, lean?: number];

const DEEP = 0.8;
/** In a box 1 wide and 1 high, standing on its middle: each stroke by its own middle. */
const STROKES: Readonly<Record<string, readonly Stroke[]>> = {
  T: [
    [0, 0.88, 1, 0.24],
    [0, 0.4, 0.34, 0.8],
  ],
  O: [
    [-0.36, 0.5, 0.28, 0.62],
    [0.36, 0.5, 0.28, 0.62],
    [0, 0.9, 0.56, 0.2],
    [0, 0.1, 0.56, 0.2],
    [-0.31, 0.83, 0.3, 0.2, 0.86],
    [0.31, 0.83, 0.3, 0.2, -0.86],
    [-0.31, 0.17, 0.3, 0.2, -0.86],
    [0.31, 0.17, 0.3, 0.2, 0.86],
  ],
  R: [
    [-0.34, 0.5, 0.3, 1],
    [0.02, 0.9, 0.5, 0.2],
    [0.02, 0.47, 0.5, 0.2],
    [0.34, 0.68, 0.28, 0.46],
    [0.26, 0.2, 0.28, 0.5, 0.42],
  ],
  N: [
    [-0.35, 0.5, 0.28, 1],
    [0.35, 0.5, 0.28, 1],
    [0, 0.5, 0.27, 1.06, 0.62],
  ],
};

const TONES = [0xff3b3b, 0xff8a1f, 0xffc928, 0x3ecf5a, 0x22c6c0, 0x3d7bff, 0xb04cff];

interface Word {
  /** Of the left end. */
  at: Point;
  wide: number;
  tall: number;
  gap: number;
}

export const letterAt = ({ at: [x], wide, gap }: Word, i: number) => x + wide / 2 + i * (wide + gap);

/** Big lit letters in a row, facing +z. */
export function bigLetters(kit: StreetKit, text: string, word: Word) {
  const { at, wide, tall } = word;
  [...text].forEach((letter, i) => {
    const tone = TONES[i % TONES.length];
    kit.at(letterAt(word, i), at[1], at[2], 0, () => {
      for (const [x, y, w, h, lean = 0] of STROKES[letter]) {
        const tilt = lean && Math.atan2(Math.tan(lean) * wide, tall);
        const size = [w * wide, h * tall] as const;
        kit.slab('solid', lit(tone, 0.5), [x * wide, y * tall, 0], [size[0], size[1], DEEP], [0, 0, tilt]);
        kit.slab('glow', lit(tone, 1.15), [x * wide, y * tall, DEEP / 2], [size[0], size[1], 0.03], [0, 0, tilt]);
      }
    });
  });
}

/** The letters' colours lying on still water in front of them, down to the water's own colour. */
export function reflections(kit: StreetKit, count: number, word: Word, water: number, [y, near, far]: Point) {
  for (let i = 0; i < count; i++) {
    const x = letterAt(word, i) - word.wide * 0.46;
    kit.sheet(
      'glow',
      water,
      [x, y, near],
      [word.wide * 0.92, 0, 0],
      [0, 0, far - near],
      lit(TONES[i % TONES.length], 0.42)
    );
  }
}
