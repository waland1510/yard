// @vitest-environment jsdom
import { installFakeCanvas } from '../../test/fake-canvas';
import { torso } from '../painted-people';
import { librarySeen } from './room-library-windows';

vi.mock('../painted-people', async (original) => {
  const real = await original<typeof import('../painted-people')>();
  return { ...real, torso: vi.fn(real.torso) };
});

const canvas = () => {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) throw new Error('no canvas to paint on');
  return ctx;
};

describe('librarySeen', () => {
  beforeEach(() => {
    installFakeCanvas();
    vi.mocked(torso).mockClear();
  });

  it.each([0, 1, 2, 3])('librarySeen_fromTheEnd_%s_showsNobodyBecauseTheDecksShareIt', (view) => {
    librarySeen.end(canvas(), view);
    expect(torso).not.toHaveBeenCalled();
  });

  it.each([
    [0, 2],
    [1, 0],
    [2, 3],
  ])('librarySeen_fromTheSide_deck_%s_shows_%s_people', (deck, people) => {
    librarySeen.side(canvas(), deck);
    expect(torso).toHaveBeenCalledTimes(people);
  });
});
