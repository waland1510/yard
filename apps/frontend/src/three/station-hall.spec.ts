// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { mergeStatic } from './merge-static';
import { createUnderground } from './station-house';

beforeEach(installFakeCanvas);
afterEach(() => {
  vi.restoreAllMocks();
});

const named = (root: THREE.Object3D, name: RegExp) => {
  const found: THREE.Object3D[] = [];
  root.traverse((part) => name.test(part.name) && found.push(part));
  return found;
};

it('station_highTier_hasRoomsBehindItsWindows', () => {
  expect(named(createUnderground(46, {}, true).group, /^rooms-/).map(({ name }) => name)).toEqual([
    'rooms-office',
    'rooms-shop',
  ]);
  expect(named(createUnderground(46, {}, false).group, /^rooms-/)).toHaveLength(0);
});

it('station_joinedForTheStreet_keepsWhatTheRoomsRead', () => {
  const { group, hitMesh } = createUnderground(46, {}, true);
  mergeStatic(group, (part) => part === hitMesh);
  const rooms = named(group, /^rooms-/) as THREE.Mesh[];
  expect(rooms).toHaveLength(2);
  for (const { geometry } of rooms) expect(geometry.attributes.roomSize).toBeDefined();
});

it.each([true, false])('station_fine%s_bringsNoLights', (fine) => {
  createUnderground(46, {}, fine).group.traverse((part) => expect(part).not.toBeInstanceOf(THREE.Light));
});

it.each([true, false])('station_fine%s_isOpenToWhoeverComesOnFoot', (fine) => {
  const { group, hitMesh, entrance } = createUnderground(46, {}, fine);
  expect(entrance?.solids?.length).toBeGreaterThan(0);
  const [end] = entrance?.inside(new THREE.Vector3(0, 1.7, 6)).slice(-1) ?? [];
  expect(end.z).toBeLessThan(0);

  group.updateMatrixWorld(true);
  const ahead = new THREE.Raycaster(new THREE.Vector3(0.4, 1.4, 3), new THREE.Vector3(0, 0, -1));
  const [first] = ahead.intersectObject(group, true).filter(({ object }) => object !== hitMesh);
  expect(first.point.z).toBeLessThan(-2);
});
