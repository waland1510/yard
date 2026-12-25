// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes } from '../../core/map-data';
import { ALL_EDGES } from '../../game/london-coords';
import { installFakeCanvas } from '../../test/fake-canvas';
import { outline, survey } from '../../test/set-contract';
import { buildNightCity } from '../night-city';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';
import { cityPosition } from '../night-scale';
import { WIZARDING_CITY } from './film-city';
import { CLEARINGS, LANDMARKS } from './film-site';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

const stops = allNodes().map(({ id }) => cityPosition(id));
const roads = ALL_EDGES.filter(({ kind }) => kind === 'taxi' || kind === 'bus').map(
  ({ a, b }) => new THREE.Line3(cityPosition(a), cityPosition(b))
);
const near = new THREE.Vector3();
const toStop = (at: THREE.Vector3) => Math.min(...stops.map((stop) => Math.hypot(stop.x - at.x, stop.z - at.z)));
const toRoad = (at: THREE.Vector3) =>
  Math.min(
    ...roads.map((road) => {
      road.closestPointToPoint(at, true, near);
      return Math.hypot(near.x - at.x, near.z - at.z);
    })
  );

it.each([
  { tier: 'high', fine: true, draws: 281, triangles: 1_003_000 },
  { tier: 'low', fine: false, draws: 60, triangles: 260_000 },
])('wizardingCity_onOneTier_staysInItsBudgetAndFreesEverything ($tier)', ({ fine, draws, triangles }) => {
  const city = buildNightCity(WIZARDING_CITY, fine);
  city.tick(12);
  const seen = survey(city);
  expect(seen.lights).toBe(0);
  expect(seen.left).toEqual([]);
  expect(seen.draws).toBeLessThanOrEqual(draws);
  expect(seen.triangles).toBeLessThanOrEqual(triangles);
});

it('wizardingCity_builtTwice_isTheSameCityAtTheSameMoment', () => {
  const [first, second] = [0, 1].map(() => {
    const city = buildNightCity(WIZARDING_CITY, false);
    city.tick(7.5);
    const lines = outline(city.group);
    city.dispose();
    return lines;
  });
  expect(second).toEqual(first);
});

it('clearings_everyOne_leavesTheStopsAndRoadsAlone', () => {
  for (const { x, z, radius } of CLEARINGS) {
    const middle = new THREE.Vector3(x, 0, z);
    expect(toStop(middle)).toBeGreaterThan(radius);
    expect(toRoad(middle)).toBeGreaterThan(radius);
  }
});

it('landmarks_everyOne_standsOnDryLand', () => {
  const course = RIVER.getSpacedPoints(1500);
  for (const { x, z, radius } of LANDMARKS) {
    const away = Math.min(...course.map((at) => Math.hypot(at.x - x, at.z - z)));
    expect(away).toBeGreaterThan(radius + RIVER_HALF_WIDTH);
  }
});

it.each([true, false])('stonework_whereverItIsTall_keepsClearOfStopsAndRoads(high: %s)', (fine) => {
  const city = buildNightCity(WIZARDING_CITY, fine);
  const stones = city.group.getObjectByName('stonework') as THREE.Mesh;
  const { position } = stones.geometry.attributes;
  const tall = new Map<string, THREE.Vector3>();
  let top = 0;
  for (let i = 0; i < position.count; i++) {
    const at = new THREE.Vector3().fromBufferAttribute(position, i);
    if (Math.abs(at.x) < 53 && Math.abs(at.z) < 40) top = Math.max(top, at.y);
    if (at.y > 1.2) tall.set(`${at.x.toFixed(1)}:${at.z.toFixed(1)}`, at);
  }
  city.dispose();
  const crowding = [...tall.values()].filter((at) => toStop(at) < 1.6 || toRoad(at) < 0.25);
  expect(crowding.map(({ x, y, z }) => [x, y, z].map((n) => n.toFixed(1)).join(' '))).toEqual([]);
  expect(top).toBeLessThan(4.2);
});
