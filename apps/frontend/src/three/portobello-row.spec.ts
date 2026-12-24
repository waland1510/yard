import { rowOf, TERRACE } from './portobello-row';

it('rowOf_anyWidths_standsTheHousesWallToWall', () => {
  const widths = TERRACE.map(({ width }) => width);
  const middles = rowOf(widths);
  for (let i = 1; i < widths.length; i++)
    expect(middles[i] - middles[i - 1]).toBeCloseTo((widths[i] + widths[i - 1]) / 2);
});

it('terrace_neighbours_neverShareAColourOrADoor', () => {
  for (let i = 1; i < TERRACE.length; i++) {
    const [one, two] = [TERRACE[i - 1], TERRACE[i]];
    expect(one.wall).not.toBe(two.wall);
    if (one.door && two.door) expect(one.door).not.toBe(two.door);
  }
});
