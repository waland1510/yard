// @vitest-environment jsdom
import { SEASONS } from '../core/seasons';
import { installFakeCanvas } from '../test/fake-canvas';
import type { DistrictLook } from './district-look';
import * as market from './east-market';
import { growIn } from './foliage-season';
import { besideTheGate, EAST } from './look-east';
import { TORONTO } from './look-toronto';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';
import { seasonDress } from './street-season';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const [GATE, GATE_RING, WINDOW_RING] = [3.2, 0.24, 0.24];
const LOOKS: readonly (readonly [string, DistrictLook, 'classic' | 'toronto'])[] = [
  ['east', EAST, 'classic'],
  ['toronto', TORONTO, 'toronto'],
];

it('besideTheGate_anyHouseWidth_keepsTheWindowsOffTheGateAndInTheHouse', () => {
  for (let width = 5; width < 13; width += 0.2)
    for (const { x, w } of besideTheGate(width)) {
      expect(Math.abs(x) - w / 2 - WINDOW_RING).toBeGreaterThan(GATE / 2 + GATE_RING);
      expect(Math.abs(x) + w / 2 + WINDOW_RING).toBeLessThan(width / 2 + 0.01);
    }
  expect(besideTheGate(8)).toHaveLength(2);
});

it.each(LOOKS)('brickStreet_%s_hasRoomForThePicturesOfEverySeason', (_, look, world) => {
  for (const season of SEASONS)
    growIn({ season, world } as Parameters<typeof growIn>[0], () => {
      const atlas = new StreetAtlas(2048, look.sheet);
      const dressing = look.dress(atlas, makeRng(11));
      expect(() => seasonDress(atlas)).not.toThrow();
      const kit = new StreetKit(true);
      for (let i = 0; i < 3; i++) expect(() => dressing.court(kit, makeRng(i))).not.toThrow();
    });
});

it.each(LOOKS)('marketCourts_%s_showAnotherPaintingInEachCourtOfACrossing', (_, look) => {
  const built = vi.spyOn(market, 'eastMarket').mockImplementation(() => undefined);
  const dressing = look.dress(new StreetAtlas(2048, look.sheet), makeRng(11));
  const kit = new StreetKit(true);
  for (let i = 0; i < 3; i++) dressing.court(kit, makeRng(i));
  const paintings = built.mock.calls.map(([, , { painting }]) => painting.far.join());
  expect(new Set(paintings).size).toBe(3);
});
