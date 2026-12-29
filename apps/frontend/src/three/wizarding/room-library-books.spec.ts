// @vitest-environment jsdom
import { installFakeCanvas } from '../../test/fake-canvas';
import { TubeKit } from '../tube-light';
import { bookcase } from './room-library-bookcase';
import { Dealer, pile, shelfOfBooks } from './room-library-books';
import { Alcove, Press } from './room-library-kit';
import { COVERED, type Cover } from './room-library-spines';

const alcove = (fine: boolean) => new Alcove(new TubeKit(fine), new Press(), fine);

describe('bookcase', () => {
  beforeEach(() => {
    installFakeCanvas();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('bookcase_filledWithBooks_neverRepeatsARunOfThree', () => {
    const dealt = vi.spyOn(Dealer.prototype, 'book');
    bookcase(alcove(true), 0);
    const titles = dealt.mock.results.map(({ value }) => `${value.cloth} ${value.title} ${value.from}`);
    const runs = titles.slice(2).map((_, i) => titles.slice(i, i + 3).join(', '));
    expect(titles.length).toBeGreaterThan(100);
    expect(new Set(runs).size).toBe(runs.length);
    for (const [i, title] of titles.entries()) expect(titles.slice(i + 1, i + 9)).not.toContain(title);
  });

  it('bookcase_paintedPlainly_showsDifferentBooksSideBySide', () => {
    const drawn = vi.spyOn(Alcove.prototype, 'quad');
    bookcase(alcove(false), 0);
    const rows = drawn.mock.calls.flatMap(([name, [[, y]], crop]) =>
      name.startsWith('spines') && crop ? [{ name, y, from: crop[0], to: crop[2] }] : []
    );
    expect(rows.length).toBeGreaterThan(15);
    for (const [i, a] of rows.entries())
      for (const b of rows.slice(i + 1)) {
        const isBeside = a.name === b.name && Math.abs(a.y - b.y) < 0.06;
        if (isBeside) expect(Math.min(a.to, b.to), `${a.name} at ${a.y}`).toBeLessThanOrEqual(Math.max(a.from, b.from));
      }
  });
});

describe('pile', () => {
  it.each(Object.entries(COVERED) as [Cover, string][])(
    'pile_coveredWith_%s_hasTheSameTitleOnItsSpine',
    (cover, title) => {
      installFakeCanvas();
      const books = pile(alcove(true), new Dealer(3), [0, 0, 0], 4, 8, { cover });
      expect(books).toHaveLength(4);
      expect(books.at(-1)?.title).toBe(title);
    }
  );
});

it('shelfOfBooks_standingFree_coversBothOfItsEnds', () => {
  installFakeCanvas();
  const drawn = vi.spyOn(Alcove.prototype, 'quad');
  const row = { from: 0, to: 0.4, y: 0, room: 0.3, z: 0, filling: 'full', seed: 6, free: true } as const;
  shelfOfBooks(alcove(true), new Dealer(70), row);
  const covers = drawn.mock.calls.flatMap(([name, [[x]]]) => (name === 'cloths' ? [x] : []));
  const spines = drawn.mock.calls.flatMap(([name, [[x], [r]]]) => (name.startsWith('spines') ? [[x, r]] : [])).flat();
  expect(covers).toContain(Math.min(...spines));
  expect(covers).toContain(Math.max(...spines));
});
