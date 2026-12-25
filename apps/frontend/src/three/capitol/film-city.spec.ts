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
import { CAPITOL_CITY } from './film-city';
import { CLEARINGS, DAM, GLOBE, outOfTown, RING_LINE, SITES, SPUR } from './film-map';
import { CROWN, FOX, trace } from './film-pictures';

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

it.each([
  { tier: 'high', fine: true, draws: 281, triangles: 1_003_750 },
  { tier: 'low', fine: false, draws: 60, triangles: 260_000 },
])('capitolCity_onOneTier_staysInItsBudgetAndFreesEverything ($tier)', ({ fine, draws, triangles }) => {
  const city = buildNightCity(CAPITOL_CITY, fine);
  city.tick(12);
  const seen = survey(city);
  expect(seen.lights).toBe(0);
  expect(seen.left).toEqual([]);
  expect(seen.draws).toBeLessThanOrEqual(draws);
  expect(seen.triangles).toBeLessThanOrEqual(triangles);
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

it('sites_everyOne_leaveStopsRoadsAndRiverAlone', () => {
  const crowded = Object.entries(SITES).filter(([, { x, z, radius }]) => {
    const middle = new THREE.Vector3(x, 0, z);
    return (
      toStop(middle) < radius + 1.6 ||
      toRoad(middle) < radius + HALF_A_ROAD - 0.05 ||
      toRiver(middle) < radius + RIVER_HALF_WIDTH
    );
  });
  expect(crowded.map(([name]) => name)).toEqual([]);
});

it.each([
  ['globe', GLOBE],
  ['dam', DAM],
  ['hill', SPUR],
])('surroundings_%s_standsWellOutsideTheStreets', (_, { x, z, radius }) => {
  const middle = new THREE.Vector3(x, 0, z);
  expect(toStop(middle)).toBeGreaterThan(radius + 1.6);
  expect(toRoad(middle)).toBeGreaterThan(radius + HALF_A_ROAD);
});

it('ringLine_onceRoundTheTown_neverCrossesAStreet', () => {
  const track = RING_LINE.getSpacedPoints(400);
  expect(Math.min(...track.map(toStop))).toBeGreaterThan(1.6);
  expect(Math.min(...track.map(toRoad))).toBeGreaterThan(1);
});

it('houses_onTheHighTier_stayOffTheMountainsAndTheRiver', () => {
  const { rows, frontages, blocks, towers, outskirts } = planLondon(CLEARINGS);
  const houses = [rows, frontages, blocks, towers, outskirts].flat();
  expect(houses.length).toBeGreaterThan(3000);
  expect(houses.filter(({ x, z }) => outOfTown(x, z) > 1.12).map(written)).toEqual([]);
  const wet = houses.filter(({ x, z }) => toRiver(new THREE.Vector3(x, 0, z)) < RIVER_HALF_WIDTH);
  expect(wet.map(written)).toEqual([]);
});

it.each([true, false])('sights_whereverTheyAreTall_keepClearOfStopsAndRoads (high: %s)', (fine) => {
  const city = buildNightCity(CAPITOL_CITY, fine);
  city.tick(3);
  city.group.updateMatrixWorld(true);
  const tall = new Map<string, THREE.Vector3>();
  let top = 0;
  for (const name of ['sights', 'parade', 'regent-head', 'winding-key', 'lamplighter']) {
    const part = city.group.getObjectByName(name) as THREE.Mesh;
    const { position } = part.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const at = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld);
      if (Math.abs(at.x) < 53 && Math.abs(at.z) < 40) top = Math.max(top, at.y);
      if (at.y > 1.2) tall.set(written(at), at);
    }
  }
  city.dispose();
  expect(tall.size).toBeGreaterThan(300);
  const crowding = [...tall.values()].filter((at) => toStop(at) < 1.6 || toRoad(at) < HALF_A_ROAD);
  expect(crowding.map(written)).toEqual([]);
  expect(top).toBeLessThan(4.2);
});

it('flyingThings_atAnyMoment_stayHighAndAwayFromTheStreets', () => {
  const city = buildNightCity(CAPITOL_CITY, true);
  const ships = city.group.getObjectByName('airships') as THREE.InstancedMesh;
  const [pose, at] = [new THREE.Matrix4(), new THREE.Vector3()];
  for (let t = 0; t < 120; t += 7) {
    city.tick(t);
    for (let i = 0; i < ships.count; i++) {
      ships.getMatrixAt(i, pose);
      at.setFromMatrixPosition(pose);
      expect(at.y).toBeGreaterThan(9);
      expect(toStop(at)).toBeGreaterThan(12);
    }
  }
  city.dispose();
});

it('trace_ofADrawing_spreadsItsSparksEvenly', () => {
  for (const drawing of [FOX, CROWN]) {
    const sparks = trace(drawing, 120);
    expect(sparks).toHaveLength(120);
    expect(sparks.flat().every(Number.isFinite)).toBe(true);
    expect(Math.max(...sparks.map(([x]) => Math.abs(x)))).toBeLessThan(0.7);
  }
});
