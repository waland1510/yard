// @vitest-environment jsdom

import { makeAsphaltTexture, makeFacadeTexture } from './canvas-textures';

const facade = (floors: number, variant: number) => makeFacadeTexture(2, floors, '#8a6b54', variant);

describe('canvas textures', () => {
  beforeEach(() => {
    const pen: object = new Proxy({}, { get: () => () => pen, set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
  });
  afterEach(() => vi.restoreAllMocks());

  it('makeFacadeTexture_sameHouse_reusesTheTexture', () => {
    expect(facade(3, 1)).toBe(facade(3, 1));
  });

  it('makeFacadeTexture_manyStreets_freesTheOldestAndKeepsWhatIsStillUsed', () => {
    const asphalt = makeAsphaltTexture();
    const first = facade(1, 100);
    const freed = vi.fn();
    first.addEventListener('dispose', freed);
    for (let i = 0; i < 70; i++) {
      facade(2, 200 + i);
      expect(makeAsphaltTexture()).toBe(asphalt);
    }
    expect(freed).toHaveBeenCalledTimes(1);
    expect(facade(1, 100)).not.toBe(first);
  });
});
