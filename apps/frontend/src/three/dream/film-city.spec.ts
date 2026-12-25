// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes } from '../../core/map-data';
import { ALL_EDGES } from '../../game/london-coords';
import { installFakeCanvas } from '../../test/fake-canvas';
import { outline, survey } from '../../test/set-contract';
import { planLondon } from '../aerial-plan';
import { buildNightCity } from '../night-city';
import { RIVER, RIVER_HALF_WIDTH } from '../night-river';
import { cityPosition } from '../night-scale';
import { DREAM_CITY } from './film-city';
import { BACKDROP, CLEARINGS, COAST, offshore, SITES } from './film-map';
import { PIER } from './film-rides';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

const HALF_A_ROAD = 0.25;
const stops = allNodes().map(({ id }) => cityPosition(id));
const roads = ALL_EDGES.filter(({ kind }) => kind === 'taxi' || kind === 'bus').map(
  ({ a, b }) => new THREE.Line3(cityPosition(a), cityPosition(b))
);
const river = RIVER.getSpacedPoints(1500);
const near = new THREE.Vector3();
const apart = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
const toStop = (at: THREE.Vector3) => Math.min(...stops.map((stop) => apart(stop, at)));
const toRoad = (at: THREE.Vector3) =>
  Math.min(...roads.map((road) => apart(road.closestPointToPoint(at, true, near), at)));
const toRiver = (at: THREE.Vector3) => Math.min(...river.map((drop) => apart(drop, at)));
const written = ({ x, z }: { x: number; z: number }) => `${x.toFixed(1)} ${z.toFixed(1)}`;

const sites = Object.entries(SITES).map(([name, { x, z, radius }]) => ({
  name,
  radius,
  middle: new THREE.Vector3(x, 0, z),
}));
const shore = Array.from({ length: 600 }, (_, i) => i / 599).map((share) => ({
  at: COAST.getPointAt(share),
  out: offshore(share, 1).sub(COAST.getPointAt(share)),
}));
/** How far out at sea, by the nearest bit of shore. Negative on land. */
const outAtSea = (house: { x: number; z: number }) => {
  const nearest = shore.reduce((best, bit) =>
    Math.hypot(bit.at.x - house.x, bit.at.z - house.z) < Math.hypot(best.at.x - house.x, best.at.z - house.z)
      ? bit
      : best
  );
  return (house.x - nearest.at.x) * nearest.out.x + (house.z - nearest.at.z) * nearest.out.z;
};
const inTheSea = (houses: readonly { x: number; z: number }[]) =>
  houses.filter((house) => Math.hypot(house.x, house.z) < BACKDROP && outAtSea(house) > 0.5).map(written);

it.each([
  { tier: 'high', fine: true, draws: 281, triangles: 1_003_750 },
  { tier: 'low', fine: false, draws: 60, triangles: 260_000 },
])('dreamCity_onOneTier_staysInItsBudgetAndFreesEverything ($tier)', ({ fine, draws, triangles }) => {
  const city = buildNightCity(DREAM_CITY, fine);
  city.tick(12);
  const seen = survey(city);
  expect(seen.lights).toBe(0);
  expect(seen.left).toEqual([]);
  expect(seen.draws).toBeLessThanOrEqual(draws);
  expect(seen.triangles).toBeLessThanOrEqual(triangles);
});

it('dreamCity_builtTwice_isTheSameCityAtTheSameMoment', () => {
  const [first, second] = [0, 1].map(() => {
    const city = buildNightCity(DREAM_CITY, false);
    city.tick(7.5);
    const lines = outline(city.group);
    city.dispose();
    return lines;
  });
  expect(second).toEqual(first);
});

it('sites_everyOne_leaveStopsRoadsAndRiverAlone', () => {
  const crowded = sites.filter(
    ({ middle, radius }) =>
      toStop(middle) < radius + 1.6 ||
      toRoad(middle) < radius + HALF_A_ROAD - 0.05 ||
      toRiver(middle) < radius + RIVER_HALF_WIDTH
  );
  expect(crowded.map(({ name }) => name)).toEqual([]);
});

it('coast_allAlong_keepsEveryStopAshore', () => {
  expect(Math.min(...shore.map(({ at }) => toStop(at)))).toBeGreaterThan(5);
});

it('clearings_overTheWholeSea_leaveNoGapForAHouse', () => {
  const gaps: { x: number; z: number }[] = [];
  for (let x = -116; x <= 116; x += 2) {
    for (let z = -96; z <= 96; z += 2) {
      if (Math.hypot(x, z) > BACKDROP - 2 || outAtSea({ x, z }) < 1) continue;
      if (!CLEARINGS.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius)) gaps.push({ x, z });
    }
  }
  expect(gaps.map(written)).toEqual([]);
});

it('houses_onTheHighTier_stayOutOfTheSea', () => {
  const { rows, frontages, blocks, towers, outskirts } = planLondon(CLEARINGS);
  expect(inTheSea([rows, frontages, blocks, towers, outskirts].flat())).toEqual([]);
});

it('houses_onTheLowTier_stayOutOfTheSea', () => {
  const city = buildNightCity(DREAM_CITY, false);
  const [boxes, matrix]: [THREE.Vector3[], THREE.Matrix4] = [[], new THREE.Matrix4()];
  city.group.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || !Array.isArray(part.material)) return;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, matrix);
      boxes.push(new THREE.Vector3().setFromMatrixPosition(matrix));
    }
  });
  city.dispose();
  expect(boxes.length).toBeGreaterThan(500);
  expect(inTheSea(boxes)).toEqual([]);
});

it.each([true, false])('toys_whereverTheyAreTall_keepClearOfStopsAndRoads (high: %s)', (fine) => {
  const city = buildNightCity(DREAM_CITY, fine);
  const tall = new Map<string, THREE.Vector3>();
  city.group.updateMatrixWorld(true);
  for (const name of ['toys', 'rides', 'cat']) {
    city.group.traverse((part) => {
      if (part.name !== name || !(part instanceof THREE.Mesh)) return;
      const { position } = part.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const at = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld);
        if (at.y > 1.2) tall.set(written(at), at);
      }
    });
  }
  city.dispose();
  expect(tall.size).toBeGreaterThan(300);
  const crowding = [...tall.values()].filter((at) => toStop(at) < 1.6 || toRoad(at) < HALF_A_ROAD);
  expect(crowding.map(written)).toEqual([]);
});

it('pier_offWaterloo_standsInTheLagoon', () => {
  expect(toRiver(new THREE.Vector3(PIER.x, 0, PIER.z))).toBeLessThan(RIVER_HALF_WIDTH);
});
