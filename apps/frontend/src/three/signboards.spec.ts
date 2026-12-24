// @vitest-environment jsdom
import { installFakeCanvas } from '../test/fake-canvas';
import { boardSheet, fascia, slice } from './signboards';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const board = (tall: number) => fascia({ text: 'QUAY', ground: '#000', ink: '#fff', tall });

it('boardSheet_severalBoards_stackWithoutOverlap', () => {
  const { rects } = boardSheet({ first: board(100), second: board(60), third: board(40) });
  const rows = [rects.first, rects.second, rects.third];
  for (const [u0, v0, u1, v1] of rows) {
    expect(Math.min(u0, v0)).toBeGreaterThanOrEqual(0);
    expect(Math.max(u1, v1)).toBeLessThanOrEqual(1);
    expect(v1).toBeGreaterThan(v0);
  }
  expect(rows[0][1]).toBeGreaterThan(rows[1][3]);
  expect(rows[1][1]).toBeGreaterThan(rows[2][3]);
});

it('slice_twoHalves_meetInTheMiddle', () => {
  const rect = [0.2, 0.1, 0.8, 0.3] as const;
  expect(slice(rect, 0, 0.5)[2]).toBeCloseTo(0.5);
  expect(slice(rect, 0.5, 1)).toEqual([0.5, 0.1, 0.8, 0.3]);
});
