// @vitest-environment jsdom
import * as THREE from 'three';
import { BAKER_STREET, KINGS_CROSS, OXFORD_CIRCUS } from '../core/landmark-nodes';
import { allNodes, landmarkScene } from '../core/map-data';
import { SEASONAL_WORLDS, SEASONS, type TimeOfYear } from '../core/seasons';
import { getActiveDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { survey } from '../test/set-contract';
import { DISTRICTS, districtFor } from './districts';
import { growIn, seasonNow } from './foliage-season';
import { atOnce, type Steps } from './in-turns';
import { buildIntersection } from './intersection';
import { LANDMARKS, type LandmarkScenery } from './landmarks';
import type { QualityTier } from './post-processing';
import { landmarkStaging, loadWorld } from './worlds';

/** An ordinary street, then the ones with the least to spare. */
const STOPS = [43, OXFORD_CIRCUS, KINGS_CROSS, BAKER_STREET] as const;
const TIMES: TimeOfYear[] = SEASONS.flatMap((season) => SEASONAL_WORLDS.map((world) => ({ season, world })));
const EVERY = TIMES.flatMap((time) =>
  (['high', 'low'] as const).map((tier) => [time.season, time.world, tier, time] as const)
);
/** Where the season changes every tree. */
const GARDENS = ['regents-park', 'hyde-park', 'notting-hill', 'holborn'] as const;
const DECORATIONS = 25_000;
const ON_PHONE = { draws: 12, triangles: 45_000 };

beforeAll(async () => {
  await loadWorld('toronto');
  installMatchMedia(false);
  installFakeCanvas();
  vi.spyOn(performance, 'now').mockReturnValue(0);
  for (const staging of [...STOPS].flatMap((stop) => landmarkScene(stop) ?? [])) {
    function* emptySet(): Steps<LandmarkScenery> {
      return { group: new THREE.Group(), tick: () => undefined, dispose: () => undefined };
    }
    vi.spyOn(LANDMARKS[staging], 'raise').mockImplementation(emptySet);
    vi.spyOn(landmarkStaging(staging, 'toronto'), 'raise').mockImplementation(emptySet);
  }
}, 60_000);
afterAll(() => vi.restoreAllMocks());

function streetAt(stop: number, theme: string, quality: QualityTier, time: TimeOfYear | null) {
  const group = new THREE.Scene();
  const { dispose } = buildIntersection(
    group,
    stop,
    getActiveDirections(stop),
    new Set(),
    {},
    [],
    landmarkScene(stop),
    { theme, quality, time }
  );
  return survey({ group, dispose });
}

const known = new Map<string, ReturnType<typeof survey>>();
/** Every season is compared with the same street, so it is only built once. */
function usually(name: string, build: () => ReturnType<typeof survey>) {
  const seen = known.get(name) ?? build();
  known.set(name, seen);
  return seen;
}

describe.each(EVERY)('%s in %s on %s', (_, world, tier, time) => {
  it.each(STOPS)('seasonStreet_at%i_isDecoratedWithinItsBudget', (stop) => {
    const usual = usually(`${stop}-${world}-${tier}`, () => streetAt(stop, world, tier, null));
    const seen = streetAt(stop, world, tier, time);
    expect(seen.plan.join()).not.toContain('NaN');
    expect(seen.plan).not.toEqual(usual.plan);
    expect(seen.left).toEqual([]);
    expect(seen.lights).toBe(0);
    if (tier === 'high') {
      expect(seen.draws).toBeLessThanOrEqual(usual.draws + 1);
      expect(seen.triangles - usual.triangles).toBeLessThan(DECORATIONS);
    } else {
      expect(seen.draws).toBeLessThan(ON_PHONE.draws);
      expect(seen.triangles).toBeLessThan(ON_PHONE.triangles);
    }
  });

  it('seasonStreet_builtTwice_isTheSameStreet', () => {
    const [stop] = STOPS;
    expect(streetAt(stop, world, tier, time).plan).toEqual(streetAt(stop, world, tier, time).plan);
  });

  it.each(GARDENS)('seasonGarden_%s_costsAboutTheSame', (garden) => {
    const build = () => atOnce(landmarkStaging(garden, world).raise(tier));
    const usual = usually(`${garden}-${world}-${tier}`, () => survey(build()));
    const seen = survey(growIn(time, build));
    expect(seen.left).toEqual([]);
    expect(seen.draws).toBeLessThanOrEqual(usual.draws + 8);
    expect(seen.triangles).toBeLessThanOrEqual(usual.triangles * 1.1);
  });
});

it.each(SEASONS)('seasonStreet_in_%s_hasRoomOnThePictureSheetOfEveryDistrict', (season) => {
  const time = { season, world: 'classic' } as const;
  for (const district of DISTRICTS) {
    const stop = allNodes().find(({ id }) => landmarkScene(id) === null && districtFor(id, 'classic') === district);
    expect(() => streetAt(stop?.id ?? 0, 'classic', 'low', time)).not.toThrow();
  }
});

it('growIn_afterABuild_forgetsTheSeason', () => {
  const winter: TimeOfYear = { season: 'winter', world: 'classic' };
  expect(growIn(winter, seasonNow)).toEqual(winter);
  expect(() =>
    growIn(winter, () => {
      throw new Error('no');
    })
  ).toThrow('no');
  expect(seasonNow()).toBeNull();
});
