import { installFakeCanvas } from '../test/fake-canvas';
import { EAST } from './look-east';
import { TORONTO } from './look-toronto';
import type { UvRect } from './mesh-batch';
import { mural } from './murals';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';

beforeAll(() => installFakeCanvas());
afterAll(() => vi.restoreAllMocks());

type Sheet = Parameters<StreetKit['sheet']>;

class Watched extends StreetKit {
  readonly painted: { across: number; up: number; picture: UvRect }[] = [];

  override sheet(...sheet: Sheet) {
    const [layer, , , across, up, , picture] = sheet;
    if (layer === 'cutout' && picture) this.painted.push({ across: across[0], up: up[1], picture });
    super.sheet(...sheet);
  }
}

describe.each([
  ['the East End', EAST],
  ['Toronto', TORONTO],
] as const)('%s', (_, look) => {
  it.each([true, false])('brickQuarter_wallsRoundOneCrossing_areAllPaintedDifferently (fine: %s)', (fine) => {
    const rng = makeRng(11);
    const dressing = look.dress(new StreetAtlas(), rng);
    const kit = new Watched(fine);
    for (const turn of [1, 3]) {
      const { house } = dressing.corner(rng, turn);
      const height = house.groundHeight + house.floors * house.floorHeight;
      for (const yaw of [Math.PI / 2, 0]) kit.at(0, 0, 0, yaw, () => house.extra?.(kit, house, height, rng, true));
    }
    expect(kit.painted).toHaveLength(4);
    dressing.court(kit, rng);
    const all = kit.painted.filter(({ up }) => up > 5).map(({ picture: [u, , , v] }) => `${u} ${v.toFixed(2)}`);
    expect(new Set(all).size).toBe(5);
  });
});

it.each([
  [7.1, 9.25],
  [9.8, 9.8],
  [7.1, 6],
  [7.1, 14],
])('mural_onAWallOf_%dBy%d_keepsItsProportionsAndStaysOnTheWall', (w, h) => {
  const kit = new Watched();
  mural(kit, [0, 0, 1, 1], [0, 0, 0], [w, h]);
  const [{ across, up, picture }] = kit.painted;
  expect(across).toBeLessThanOrEqual(w);
  expect(up).toBeLessThanOrEqual(h);
  expect((picture[3] - picture[1]) * 655).toBeCloseTo((500 * up) / across, 3);
});
