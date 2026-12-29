// @vitest-environment jsdom
import { installFakeCanvas } from '../test/fake-canvas';
import type { Carriage } from './interior';
import { lookOf } from './tube-look';
import { TUBE_TUNNEL, type TunnelStyle } from './tunnel';
import { block } from './vehicle-kit';

const CARRIAGE: Carriage = {
  interior: { key: 'look', reach: 1, parts: [] },
  room: { bounds: block(-1, 0, -4, 1, 2, 4), solids: [] },
};
const ELSEWHERE: TunnelStyle = { ...TUBE_TUNNEL, wall: 0x103040, stripe: 0xd02010, carriage: CARRIAGE };

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

describe('lookOf', () => {
  it('lookOf_theTube_isLondon', () => {
    const { london, theme, people } = lookOf(TUBE_TUNNEL);
    expect({ london, theme, people }).toEqual({ london: true, theme: 'classic', people: undefined });
  });

  it('lookOf_aTrainOfItsOwn_takesTheColoursOfItsTunnel', () => {
    const look = lookOf(ELSEWHERE);
    expect(look.london).toBe(false);
    expect([look.foot, look.line]).toEqual([ELSEWHERE.wall, ELSEWHERE.stripe]);
    expect(look.tile).not.toBe(lookOf(TUBE_TUNNEL).tile);
  });

  it('lookOf_aStationWithAStyle_followsIt', () => {
    const look = lookOf({ ...ELSEWHERE, station: { theme: 'toronto', tile: 0xe3bd62, level: true } });
    expect(look).toMatchObject({ theme: 'toronto', tile: 0xe3bd62, line: ELSEWHERE.stripe, level: true });
  });

  it('lookOf_twoStyles_keepsWhatIsMadeForThemApart', () => {
    const keys = [TUBE_TUNNEL, ELSEWHERE, { ...ELSEWHERE, station: { tile: 0xffffff } }].map((s) => lookOf(s).key);
    expect(new Set(keys).size).toBe(3);
    expect(lookOf({ ...ELSEWHERE }).key).toBe(keys[1]);
  });

  it('lookOf_eachWorld_paintsSignsAndPicturesOfItsOwn', () => {
    const [london, other] = [lookOf(TUBE_TUNNEL), lookOf(ELSEWHERE)];
    for (const paint of ['direction', 'wayOut', 'pictures'] as const) {
      expect(other[paint]()).toBe(lookOf(ELSEWHERE)[paint]());
      expect(other[paint]()).not.toBe(london[paint]());
    }
    expect(other.name('Union')).not.toBe(other.name('Union'));
  });
});
