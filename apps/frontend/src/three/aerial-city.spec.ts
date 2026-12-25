// @vitest-environment jsdom
import { allNodes } from '../core/map-data';
import { installFakeCanvas } from '../test/fake-canvas';
import { survey } from '../test/set-contract';
import { Ground, planLondon } from './aerial-plan';
import { LONDON } from './city-look';
import { buildNightCity } from './night-city';
import { RIVER, RIVER_HALF_WIDTH } from './night-river';
import { cityPosition } from './night-scale';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

const plan = planLondon();

it('planLondon_calledTwice_laysOutTheSameCity', () => {
  expect(planLondon()).toEqual(plan);
});

it('planLondon_everyHouse_standsOutsideTheRoads', () => {
  const middles = plan.roads.flatMap(({ a, b }) => [0.25, 0.5, 0.75].map((t) => a.clone().lerp(b, t)));
  const covered = plan.frontages.filter(({ x, z, turn, wide, deep }) =>
    middles.some((at) => {
      const [dx, dz] = [at.x - x, at.z - z];
      const [u, v] = [dx * Math.cos(turn) - dz * Math.sin(turn), dx * Math.sin(turn) + dz * Math.cos(turn)];
      return Math.abs(u) < wide / 2 && Math.abs(v) < deep / 2;
    })
  );
  expect(covered.length / plan.frontages.length).toBeLessThan(0.01);
});

it('planLondon_roadsOverTheRiver_haveBridges', () => {
  const bridges = plan.roads.filter(({ bridge }) => bridge);
  expect(bridges.length).toBeGreaterThan(5);
  for (const { bridge, length } of bridges) {
    const [from, to] = bridge ?? [0, 0];
    expect(from).toBeGreaterThanOrEqual(0);
    expect(to).toBeGreaterThan(from);
    expect(to).toBeLessThanOrEqual(length);
  }
});

it('river_pastEveryStop_leavesItOnDryLand', () => {
  const course = RIVER.getSpacedPoints(1500);
  const wet = allNodes().filter(({ id }) => {
    const stop = cityPosition(id);
    return course.some((point) => point.distanceTo(stop) < RIVER_HALF_WIDTH);
  });
  expect(wet.map(({ id }) => id)).toEqual([]);
});

it('ground_takenPlot_isNoLongerFree', () => {
  const ground = new Ground();
  expect(ground.free(3, 4, 0.5, 1, 0.6)).toBe(true);
  ground.take(3, 4, 0.5, 1, 0.6);
  expect(ground.free(3, 4)).toBe(false);
  expect(ground.free(3, 6.5, 0.5, 1, 0.6)).toBe(true);
});

it('nightCity_onEitherTier_freesEverythingAndTheLowOneIsHalfTheWork', () => {
  const [high, low] = [survey(buildNightCity(LONDON, true)), survey(buildNightCity(LONDON, false))];
  expect([high.lights, low.lights]).toEqual([0, 0]);
  expect([high.left, low.left]).toEqual([[], []]);
  expect(low.triangles).toBeGreaterThan(0);
  expect(low.triangles).toBeLessThan(high.triangles / 2);
});
