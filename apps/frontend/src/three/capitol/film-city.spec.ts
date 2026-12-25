// @vitest-environment jsdom
import { installFakeCanvas } from '../../test/fake-canvas';
import { outline, survey } from '../../test/set-contract';
import { LONDON } from '../city-look';
import { buildNightCity } from '../night-city';
import { CAPITOL_CITY } from './film-city';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

it.each([
  { tier: 'high', fine: true },
  { tier: 'low', fine: false },
])('capitolCity_onOneTier_addsLittleToLondonAndFreesEverything ($tier)', ({ fine }) => {
  const london = buildNightCity(LONDON, fine);
  const budget = survey(london);
  const city = buildNightCity(CAPITOL_CITY, fine);
  city.tick(12);
  const seen = survey(city);
  expect(seen.lights).toBe(0);
  expect(seen.left).toEqual([]);
  expect(seen.draws).toBeLessThanOrEqual(budget.draws + 3);
  expect(seen.triangles).toBeLessThanOrEqual(budget.triangles + 4_000);
});

it('capitolCity_builtTwice_isTheSameCityAtTheSameMoment', () => {
  const [first, second] = [0, 1].map(() => {
    const city = buildNightCity(CAPITOL_CITY, false);
    city.tick(7.5);
    const lines = outline(city.group);
    city.dispose();
    return lines;
  });
  expect(second).toEqual(first);
});

it('capitolCity_overLondon_fliesItsOwnPatrolsUnderItsOwnSky', () => {
  const city = buildNightCity(CAPITOL_CITY, false);
  for (const name of ['capitol-hovercraft', 'capitol-searchlights', 'force-field'])
    expect(city.group.getObjectByName(name)).toBeDefined();
  expect(CAPITOL_CITY.paint.haze).not.toBe(LONDON.paint.haze);
  city.dispose();
});
