// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, landmarkScene } from '../core/map-data';
import { LONDON_STREETS } from '../core/street-names';
import { getActiveDirections, getConnections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { outline, survey } from '../test/set-contract';
import { atmosphereNamed } from './atmospheres';
import type { Direction } from './directions';
import { atmosphereFor, DISTRICTS, districtFor } from './districts';
import { buildIntersection } from './intersection';
import type { StopKind } from './london-stops';
import type { QualityTier } from './post-processing';
import { THEME_LOOKS } from './theme-looks';

const UNNAMED = allNodes()
  .map(({ id }) => id)
  .filter((id) => landmarkScene(id) === null);

const THEMES = Object.keys(THEME_LOOKS);
const STREETS = [
  ...DISTRICTS.map(
    (district) => [district, UNNAMED.find((id) => districtFor(id, 'classic') === district) ?? 0] as const
  ),
  ...THEMES.flatMap((theme) => [2, 100, 157].map((id) => [theme, id] as const)),
];

beforeAll(() => {
  installMatchMedia();
  installFakeCanvas();
});
afterAll(() => vi.restoreAllMocks());

function street(theme: string, id: number, quality: QualityTier = 'high') {
  const stops: Partial<Record<Direction, StopKind>> = {};
  for (const { direction, kind } of getConnections(id)) {
    if (kind === 'bus' || kind === 'taxi') stops[direction] = kind;
  }
  const scene = new THREE.Scene();
  const build = buildIntersection(scene, id, getActiveDirections(id), undefined, stops, undefined, null, {
    theme,
    life: true,
    quality,
  });
  build.tick(4);
  return { group: scene, dispose: build.dispose };
}

it('districtFor_everyUnnamedStop_hasADistrictAndEveryDistrictHasStops', () => {
  const found = UNNAMED.map((id) => districtFor(id, 'classic'));
  expect(found).not.toContain(null);
  for (const district of DISTRICTS) expect(found.filter((each) => each === district).length).toBeGreaterThan(12);
});

it('districtFor_namedPlacesAndOtherThemes_keepTheirOwnLook', () => {
  const named = allNodes().find(({ id }) => landmarkScene(id) !== null)?.id ?? 0;
  expect(districtFor(named, 'classic')).toBeNull();
  expect(atmosphereFor(named, 'classic')).toBe(landmarkScene(named));
  for (const theme of ['harry-potter', 'barbie', 'hunger-games', 'toronto'])
    expect(districtFor(UNNAMED[0], theme)).toBeNull();
  for (const theme of ['harry-potter', 'barbie', 'toronto']) expect(atmosphereFor(UNNAMED[0], theme)).toBe(theme);
});

it('atmosphereFor_hungerGames_keepsDaylightForItsStreetsAndTheEveningForItsLandmarks', () => {
  const named = allNodes().find(({ id }) => landmarkScene(id) !== null)?.id ?? 0;
  expect(atmosphereFor(UNNAMED[0], 'hunger-games')).toBe('hunger-games-street');
  expect(atmosphereFor(named, 'hunger-games')).toBe('hunger-games');
  expect(atmosphereNamed('hunger-games-street')).not.toBe(atmosphereNamed('hunger-games'));
  expect(atmosphereNamed('hunger-games-street').sunIntensity).toBeGreaterThan(
    atmosphereNamed('hunger-games').sunIntensity
  );
});

it.each(['classic', ...THEMES])('intersection_twoCrossroadsAlikeIn_%s_haveHousesOfTheirOwn', (theme) => {
  const [a, b] = UNNAMED.filter(
    (id) => districtFor(id, 'classic') === 'kensington' && getActiveDirections(id).size === 4
  );
  const houses = (id: number) =>
    outline(street(theme, id, 'low').group).filter((line) => line.startsWith('street-wall'));
  expect(houses(a)).toHaveLength(1);
  expect(houses(a)).not.toEqual(houses(b));
});

describe.each(STREETS)('%s street at stop %i', (look, id) => {
  const visit = (quality: QualityTier) => {
    const place = street(THEMES.includes(look) ? look : 'classic', id, quality);
    return { ...survey(place), leftStanding: place.group.children };
  };
  let seen: ReturnType<typeof visit>;
  beforeAll(() => {
    seen = visit('high');
  });

  it('intersection_builtTwice_isTheSameStreet', () => {
    expect(visit('high').plan).toEqual(seen.plan);
  });

  it('intersection_afterLeaving_holdsNothing', () => {
    expect(seen.left).toEqual([]);
    expect(seen.leftStanding).toEqual([]);
  });

  it('intersection_onADesktop_drawsInAHandfulOfBatchesWithoutRealLights', () => {
    expect(seen.draws).toBeLessThan(70);
    expect(seen.triangles).toBeLessThan(350_000);
    expect(seen.lights).toBe(0);
  });

  it('intersection_onAPhone_staysLight', () => {
    const { draws, triangles, lights } = visit('low');
    expect(draws).toBeLessThan(55);
    expect(triangles).toBeLessThan(70_000);
    expect(lights).toBe(0);
  });
});

describe('street names', () => {
  it('londonStreets_everyName_suitsItsDistrict', () => {
    for (const [district, streets] of Object.entries(LONDON_STREETS)) {
      for (const [id, name] of Object.entries(streets)) {
        const actual = districtFor(Number(id), 'classic');
        if (actual) expect(actual, `${name} #${id}`).toBe(district);
      }
    }
  });
});
