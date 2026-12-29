// @vitest-environment jsdom
import { installFakeCanvas } from '../test/fake-canvas';
import type { DistrictLook } from './district-look';
import { TORONTO, torontoAround } from './look-toronto';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';
import { ALL_DIRS } from './street-plan';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const ABOVE_THE_CITY = 90;

function endsWithTheTower(look: DistrictLook) {
  const dressing = look.dress(new StreetAtlas(), makeRng(9));
  return ALL_DIRS.filter((_, arm) => {
    const kit = new StreetKit(true, makeRng(1));
    dressing.skyline?.(kit, makeRng(3), arm);
    return [...kit.layers.values()].some((batch) => {
      const geometry = batch.geometry();
      geometry.computeBoundingBox();
      return (geometry.boundingBox?.max.y ?? 0) > ABOVE_THE_CITY;
    });
  });
}

it('torontoStreet_anywhere_showsTheCnTowerOnlyToTheSouth', () => {
  expect(endsWithTheTower(TORONTO)).toEqual(['south']);
  expect(endsWithTheTower(torontoAround('bond-street'))).toEqual(['south']);
});

it('torontoLandmark_withTheCnTowerInItsScene_hasNoSecondOne', () => {
  expect(endsWithTheTower(torontoAround('st-pauls'))).toEqual([]);
});
