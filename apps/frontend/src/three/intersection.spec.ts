// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, landmarkScene } from '../core/map-data';
import { getActiveDirections, getRiverDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { survey } from '../test/set-contract';
import type { Steps } from './in-turns';
import { buildIntersection } from './intersection';
import { LANDMARKS, type LandmarkScenery } from './landmarks';
import { mergeStatic } from './merge-static';
import type { QualityTier } from './post-processing';
import { ALL_DIRS, armSideQuadrant, FRONTAGE, quadrantDirs, quadrantSign } from './street-plan';
import { STREET_END, terraceFrom } from './street-site';
import type { Corners } from './street-terraces';
import { createVehicle } from './vehicle-factory';
import { addEveningDetails } from './vehicles';

const STOPS = allNodes().flatMap(({ id }) => {
  const landmark = landmarkScene(id);
  return landmark ? [[landmark, id] as const] : [];
});
const RIVER_STOP = 157;

beforeAll(() => {
  installMatchMedia();
  installFakeCanvas();
  for (const staging of Object.values(LANDMARKS)) {
    function* emptySet(): Steps<LandmarkScenery> {
      return { group: new THREE.Group(), tick: () => undefined, dispose: () => undefined };
    }
    vi.spyOn(staging, 'raise').mockImplementation(emptySet);
  }
});
afterAll(() => vi.restoreAllMocks());

interface Options {
  quality?: QualityTier;
  river?: boolean;
  theme?: string;
  stations?: readonly { x: number; z: number }[];
}

function streetAt(id: number, { quality = 'high', river = false, theme = 'classic', stations = [] }: Options = {}) {
  const scene = new THREE.Scene();
  const { tick, dispose } = buildIntersection(
    scene,
    id,
    getActiveDirections(id, river),
    river ? getRiverDirections(id) : new Set(),
    {},
    stations,
    landmarkScene(id),
    { quality, theme }
  );
  const street = scene.getObjectByName(`district-${landmarkScene(id) ?? theme}`);
  const meshes: THREE.Mesh[] = [];
  street?.traverse((part) => {
    if (part instanceof THREE.Mesh) meshes.push(part);
  });
  return { group: scene, meshes, tick, dispose };
}

function corners({ meshes }: { meshes: readonly THREE.Mesh[] }, name: string): THREE.Vector3[] {
  const position = meshes.find((mesh) => mesh.name === name)?.geometry.attributes.position;
  if (!position) return [];
  return Array.from({ length: position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i));
}

function shutsTheStreet({ turns }: { turns?: Corners }, { z }: THREE.Vector3): boolean {
  return Object.values(turns?.shut?.across ?? {}).some((across) => {
    const past = Math.abs(z) - across;
    return past > -0.45 && past < 0.2;
  });
}

const spots = (points: readonly THREE.Vector3[]) =>
  new Set(points.map(({ x, y, z }) => [x, y, z].map(Math.fround).join()));

it('landmarkStops_everyScene_isCovered', () => {
  expect(new Set(STOPS.map(([landmark]) => landmark)).size).toBe(Object.keys(LANDMARKS).length);
});

describe.each(STOPS)('street around %s', (landmark, id) => {
  let walls: THREE.Vector3[];
  let seen: ReturnType<typeof survey>;
  beforeAll(() => {
    const street = streetAt(id);
    walls = corners(street, 'street-wall');
    seen = survey(street);
  });

  it('buildIntersection_besideASet_keepsItsHousesOutOfIt', () => {
    const { corners: taken, terracesFrom } = LANDMARKS[landmark];
    const site = { roads: ALL_DIRS, rivers: new Set<never>(), stations: [], scene: new Set(taken), terracesFrom };
    expect(walls.length).toBeGreaterThan(1000);
    for (const q of taken) {
      const [dir] = quadrantDirs(q);
      const from = terraceFrom(site, dir, armSideQuadrant(dir, 1) === q ? 1 : -1) ?? STREET_END;
      const { sx, sz } = quadrantSign(q);
      const inside = walls.filter(({ x, z }) => x * sx > FRONTAGE - 0.1 && z * sz > FRONTAGE - 0.1);
      const houses = inside.filter((corner) => !shutsTheStreet(LANDMARKS[landmark], corner));
      const nearest = Math.min(...houses.map(({ x, z }) => Math.max(Math.abs(x), Math.abs(z))));
      expect(from).toBeGreaterThan(20);
      expect(nearest).toBeGreaterThan(Math.min(from, STREET_END) - 0.1);
    }
  });

  it('buildIntersection_besideASet_costsNoMoreThanAnOrdinaryStreet', () => {
    const low = survey(streetAt(id, { quality: 'low' }));
    expect(seen.draws).toBeLessThan(20);
    expect(seen.triangles).toBeLessThan(200_000);
    expect(low.draws).toBeLessThan(12);
    expect(low.triangles).toBeLessThan(45_000);
    expect([seen.lights, low.lights]).toEqual([0, 0]);
    expect([...seen.left, ...low.left]).toEqual([]);
  });
});

it.each([87, 153, 118])('buildIntersection_landmarkStop%i_laysOutTheSameStreetOnBothTiers', (id) => {
  const [high, again, low] = [streetAt(id), streetAt(id), streetAt(id, { quality: 'low' })];
  const fine = spots(corners(high, 'street-wall'));
  expect(spots(corners(again, 'street-wall'))).toEqual(fine);
  expect([...spots(corners(low, 'street-wall'))].filter((spot) => !fine.has(spot))).toEqual([]);
});

it('buildIntersection_twoStationsInARow_leavesTheirPlotsFree', () => {
  const plots = [11.2, 17.9].map((along) => ({ x: 7.8, z: along }));
  const onThePlots = (stations: typeof plots) =>
    corners(streetAt(100, { stations, theme: 'barbie' }), 'street-wall').filter(
      ({ x, z }) => x > 7.9 && x < 12.3 && z > 8.3 && z < 21
    );
  expect(onThePlots([])).not.toEqual([]);
  expect(onThePlots(plots)).toEqual([]);
});

it.each(['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'])(
  'buildIntersection_riverStopIn%s_hasWaterAndFreesIt',
  (theme) => {
    const id = theme === 'classic' ? 115 : RIVER_STOP;
    const street = streetAt(id, { river: true, theme });
    expect(street.meshes.filter(({ name }) => name === 'street-river')).not.toHaveLength(0);
    street.tick(3);
    expect(survey(street).left).toEqual([]);
    expect(street.group.children).toEqual([]);
  }
);

it('buildIntersection_marksOnTheRoad_areDrawnUnderTheShadowOfATaxi', () => {
  const taxi = createVehicle('taxi', 7, 'classic');
  addEveningDetails(taxi);
  const shadow = mergeStatic(taxi.group, (mesh) => mesh === taxi.hitMesh).find(
    ({ material }) => material instanceof THREE.ShaderMaterial
  );
  const marks = streetAt(57).group.getObjectByName('street-mark');
  expect(shadow?.renderOrder).toBeGreaterThan(marks?.renderOrder ?? Number.NaN);
});

it('buildIntersection_groundOfEveryShape_facesUp', () => {
  const { meshes } = streetAt(RIVER_STOP, { river: true, theme: 'barbie' });
  for (const name of ['street-road', 'street-paving']) {
    const points = corners({ meshes }, name);
    const index = meshes.find((mesh) => mesh.name === name)?.geometry.index;
    expect(index?.count).toBeGreaterThan(30);
    for (let i = 0; i < (index?.count ?? 0); i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => points[index?.getX(i + k) ?? 0]);
      const up = b.clone().sub(a).cross(c.clone().sub(a)).y;
      expect(up).toBeGreaterThanOrEqual(-1e-3);
    }
  }
});
