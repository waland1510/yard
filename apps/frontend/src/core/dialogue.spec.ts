import { shuffledLine } from './dialogue';

const take = (lines: readonly string[], turns: number, seed: string) =>
  Array.from({ length: turns }, (_, turn) => shuffledLine(lines, turn, seed));

describe('shuffledLine', () => {
  it.each([1, 2, 3, 4, 7])('shuffledLine_deckOf%s_playsEveryLineBeforeAnyComesBack', (size) => {
    const lines = Array.from({ length: size }, (_, i) => `line ${i}`);
    for (const seed of ['a', 'b', 'c', 'd']) {
      const heard = take(lines, size * 12, seed);
      for (let cycle = 0; cycle < 12; cycle++) {
        expect(new Set(heard.slice(cycle * size, (cycle + 1) * size)).size).toBe(size);
      }
      if (size > 1) expect(heard.some((line, i) => line === heard[i - 1])).toBe(false);
    }
  });

  it('shuffledLine_anotherGame_startsSomewhereElse', () => {
    const lines = ['a', 'b', 'c', 'd', 'e', 'f'];
    const orders = Array.from({ length: 20 }, (_, game) => take(lines, 6, `game ${game}`).join(''));
    expect(new Set(orders).size).toBeGreaterThan(15);
    expect(take(lines, 6, 'game 1')).toEqual(take(lines, 6, 'game 1'));
  });

  it('shuffledLine_translation_getsTheSameSlot', () => {
    const slot = shuffledLine([0, 1, 2, 3, 4], 8, 'seed');
    expect(shuffledLine(['nul', 'een', 'twee', 'drie', 'vier'], 8, 'seed')).toBe(
      ['nul', 'een', 'twee', 'drie', 'vier'][slot]
    );
  });

  it('shuffledLine_noLines_saysSo', () => {
    expect(() => shuffledLine([], 0, 'seed')).toThrow('Missing dialogue');
  });
});
