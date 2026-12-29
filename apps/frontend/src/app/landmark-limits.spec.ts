// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, landmarkScene } from '../core/map-data';
import { getActiveDirections, getRiverDirections } from '../game/connections';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { roam } from '../test/on-foot';
import { DIRECTION_FORWARD } from '../three/directions';
import { atOnce } from '../three/in-turns';
import { CORDON } from '../three/street-cordon';
import { landmarkStaging, loadWorld } from '../three/worlds';
import { raiseStreet, type StreetOrder } from './street-works';

type Visit = Pick<StreetOrder, 'nodeId' | 'theme' | 'quality'>;

const styles = { taxi: 'standard', bus: 'standard', underground: 'standard', river: 'standard' } as const;
const WORLDS = ['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'] as const;
const STOPS = allNodes().flatMap(({ id }) => (landmarkScene(id) ? [id] : []));
const WESTMINSTER = 115;
const MUSEUM = 93;

const EVERYWHERE = STOPS.map((nodeId, i): Visit => ({ nodeId, theme: WORLDS[i % WORLDS.length], quality: 'low' }));
const OTHERWISE: readonly Visit[] = [
  ...[102, 104, 128, 140, 153].map((nodeId): Visit => ({ nodeId, theme: 'toronto', quality: 'low' })),
  { nodeId: 46, theme: 'classic', quality: 'high' },
  { nodeId: 62, theme: 'harry-potter', quality: 'high' },
  { nodeId: 79, theme: 'hunger-games', quality: 'high' },
  { nodeId: 88, theme: 'classic', quality: 'high' },
  { nodeId: 93, theme: 'classic', quality: 'high' },
  { nodeId: 111, theme: 'classic', quality: 'high' },
  { nodeId: 111, theme: 'toronto', quality: 'high' },
  { nodeId: 199, theme: 'barbie', quality: 'high' },
];

beforeAll(async () => {
  installMatchMedia();
  installFakeCanvas();
  await Promise.all(WORLDS.map(loadWorld));
});

function walkedOver(visit: Visit, river: boolean) {
  const street = atOnce(raiseStreet(new THREE.Scene(), { ...visit, river, time: null, styles }));
  const ground = street.ground();
  while (!ground.ready) ground.survey(1000);
  const places = roam(ground, new THREE.Vector3(0.1, 0.02, 0.1));
  street.dispose();
  const landmark = landmarkScene(visit.nodeId);
  const edge = Math.max(CORDON + 1, (landmark && landmarkStaging(landmark, visit.theme).reach) ?? 0);
  return { places, outside: places.filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > edge - 0.4) };
}

function expectLimits(visit: Visit, river = true) {
  const { places, outside } = walkedOver(visit, river);
  expect(outside.slice(0, 3)).toEqual([]);
  for (const dir of getActiveDirections(visit.nodeId, river)) {
    if (river && getRiverDirections(visit.nodeId).has(dir)) continue;
    const { x, z } = DIRECTION_FORWARD[dir].clone().multiplyScalar(CORDON - 1);
    expect(
      places.some((place) => Math.hypot(place[0] - x, place[1] - z) < 0.5),
      dir
    ).toBe(true);
  }
}

it.each([...EVERYWHERE, ...OTHERWISE].map(({ nodeId, theme, quality }) => [nodeId, theme, quality] as const))(
  'landmark_ofStop%i_in_%s_%s_letsOneWalkAndHopToTheEndsOfItsRoadsAndNoFurther',
  (nodeId, theme, quality) => expectLimits({ nodeId, theme, quality })
);

it.each(WORLDS)('landmark_museumIn_%s_hasNoWayOutBetweenItsStationAndTheSquare', (theme) => {
  const { places } = walkedOver({ nodeId: MUSEUM, theme, quality: 'low' }, true);
  const inTheSquare = places.filter(([x, z]) => Math.abs(x) < 8 && z > 14);
  const behindTheStation = places.filter(([x, z]) => x < -8.3 && z > 12.6);
  expect(inTheSquare.length).toBeGreaterThan(100);
  expect(behindTheStation.slice(0, 3)).toEqual([]);
});

it('landmark_westminsterWithoutItsFerry_isShutWhereTheRoadGoesOn', () =>
  expectLimits({ nodeId: WESTMINSTER, theme: 'classic', quality: 'low' }, false));
