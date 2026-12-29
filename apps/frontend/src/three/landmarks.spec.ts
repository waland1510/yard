// @vitest-environment jsdom
import type { LandmarkScene } from '../core/map-data';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { survey } from '../test/set-contract';
import { atOnce } from './in-turns';
import { lampsUnder } from './lamp-light';
import { LANDMARKS } from './landmarks';
import type { QualityTier } from './post-processing';

interface Cost {
  draws: number;
  triangles: number;
}

const ON_DESKTOP: Cost = { draws: 110, triangles: 320_000 };
const ON_PHONE: Record<LandmarkScene, Cost> = {
  'tower-bridge': { draws: 30, triangles: 38_000 },
  'somerset-house': { draws: 40, triangles: 86_000 },
  battersea: { draws: 22, triangles: 20_000 },
  'notting-hill': { draws: 100, triangles: 133_000 },
  'natural-history-museum': { draws: 55, triangles: 175_000 },
  chinatown: { draws: 35, triangles: 135_000 },
  'hyde-park': { draws: 65, triangles: 125_000 },
  'buckingham-palace': { draws: 78, triangles: 230_000 },
  'trafalgar-square': { draws: 52, triangles: 190_000 },
  'covent-garden': { draws: 46, triangles: 73_000 },
  'camden-market': { draws: 45, triangles: 63_000 },
  westminster: { draws: 28, triangles: 43_000 },
  'mile-end': { draws: 96, triangles: 63_000 },
  marylebone: { draws: 75, triangles: 118_000 },
  holborn: { draws: 58, triangles: 152_000 },
  'bond-street': { draws: 63, triangles: 88_000 },
  waterloo: { draws: 55, triangles: 225_000 },
  'liverpool-street': { draws: 34, triangles: 81_000 },
  bank: { draws: 69, triangles: 58_000 },
  'st-pauls': { draws: 42, triangles: 118_000 },
  'tower-hill': { draws: 63, triangles: 17_000 },
  'leicester-square': { draws: 37, triangles: 147_000 },
  'piccadilly-circus': { draws: 80, triangles: 99_000 },
  'oxford-circus': { draws: 46, triangles: 76_000 },
  'baker-street': { draws: 17, triangles: 6_500 },
  'regents-park': { draws: 30, triangles: 172_000 },
  'kings-cross': { draws: 22, triangles: 16_600 },
};

const WITHOUT_LAMPS: readonly LandmarkScene[] = ['notting-hill', 'hyde-park'];
const DESKTOP_ONLY = /^(rooms-.+|set-rooms|set-glass|grass-tufts)$/;
const WITHOUT_ROOMS: readonly LandmarkScene[] = ['st-pauls', 'leicester-square'];
const PAINTED_REFLECTIONS = /^(painted-glow|wet-square|twilight-reflections)$/;
const WITH_PAINTED_REFLECTIONS: readonly LandmarkScene[] = [
  'baker-street',
  'camden-market',
  'chinatown',
  'covent-garden',
  'kings-cross',
  'liverpool-street',
  'trafalgar-square',
];

const NAMES = Object.keys(ON_PHONE) as LandmarkScene[];
const EVERY = NAMES.flatMap((name) => (['high', 'low'] as const).map((tier) => [name, tier] as const));

beforeAll(() => {
  installFakeCanvas();
  installMatchMedia(false);
  // The press cameras of Leicester Square flash by this clock, so two builds could differ.
  vi.spyOn(performance, 'now').mockReturnValue(0);
});
afterAll(() => vi.restoreAllMocks());

function visit(name: LandmarkScene, tier: QualityTier) {
  const set = atOnce(LANDMARKS[name].raise(tier));
  const names: string[] = [];
  set.group.traverse((part) => names.push(part.name));
  return { names, lamps: lampsUnder(set.group).length, ...survey(set) };
}

describe.each(EVERY)('%s on %s', (name, tier) => {
  let seen: ReturnType<typeof visit>;
  beforeAll(() => {
    seen = visit(name, tier);
  });

  it('landmark_builtTwice_isTheSamePlace', () => {
    expect(seen.plan.length).toBeGreaterThan(10);
    expect(seen.plan.join()).not.toContain('NaN');
    expect(visit(name, tier).plan).toEqual(seen.plan);
  });

  it('landmark_afterLeaving_holdsNothingOnTheCard', () => {
    expect(seen.left).toEqual([]);
  });

  it('landmark_onThisTier_staysWithinItsBudget', () => {
    const { draws, triangles } = tier === 'low' ? ON_PHONE[name] : ON_DESKTOP;
    expect(seen.draws).toBeLessThanOrEqual(draws);
    expect(seen.triangles).toBeLessThanOrEqual(triangles);
  });

  it('landmark_lampsOfTheSet_areMarkedAndNeverRealLights', () => {
    expect(seen.lamps > 0).toBe(!WITHOUT_LAMPS.includes(name));
    expect(seen.lights).toBe(0);
  });

  it('landmark_roomsGlassAndBladesOfGrass_areForTheDesktopOnly', () => {
    expect(seen.names.some((part) => DESKTOP_ONLY.test(part))).toBe(tier === 'high' && !WITHOUT_ROOMS.includes(name));
  });

  it('landmark_paintedReflections_areForThePhoneOnly', () => {
    expect(seen.names.some((part) => PAINTED_REFLECTIONS.test(part))).toBe(
      tier === 'low' && WITH_PAINTED_REFLECTIONS.includes(name)
    );
  });
});
