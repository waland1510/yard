import { ROOM_DICE, roomDice } from './window-dice';

const [WORD, B8, B12, B15] = [0xffffffff, 8, 12, 15].map((n) => BigInt(n));

function onTheCard(x: number, y: number): number[] {
  const [a, b, c, d, e] = [...ROOM_DICE.matchAll(/0x([0-9A-F]{8})u/g)].map(([, hex]) => BigInt(`0x${hex}`));
  return [1, 2, 3, 4].map((i) => {
    let h = (BigInt(x) * a + BigInt(y) * b + BigInt(i) * c) & WORD;
    h = ((h ^ (h >> B15)) * d) & WORD;
    h = ((h ^ (h >> B12)) * e) & WORD;
    h ^= h >> B15;
    return Number(h >> B8) / 16777216;
  });
}

const CELLS = Array.from({ length: 200 }, (_, i) => [(i * 37) % 4096, (i * 71) % 90] as const);

it('roomDice_rolledHere_showsWhatTheGraphicsCardRolls', () => {
  for (const [x, y] of CELLS) expect(roomDice(x, y)).toEqual(onTheCard(x, y));
});

it('roomDice_overManyRooms_favoursNoSide', () => {
  const sides = [0, 0, 0, 0];
  for (let seed = 0; seed < 4096; seed++) sides[Math.floor(roomDice(seed, 17)[2] * 4)]++;
  for (const count of sides) expect(Math.abs(count - 1024)).toBeLessThan(110);
});
