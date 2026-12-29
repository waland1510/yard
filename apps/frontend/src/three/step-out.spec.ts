// @vitest-environment jsdom
import * as THREE from 'three';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { footingAround, wander } from '../test/on-foot';
import type { Footing } from './footing';
import { type Standing, stepOut } from './step-out';
import { createVehicle } from './vehicle-factory';
import { isWithinHull, type VehicleKind } from './vehicle-kit';
import { createVehiclePicker } from './vehicle-picker';

beforeAll(everyVehicle);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia();
});
afterEach(() => vi.restoreAllMocks());

function parked(kind: VehicleKind, theme = 'classic') {
  const vehicle = createVehicle(kind, 7, theme);
  if (kind === 'underground') vehicle.group.position.set(-7.8, 0, -11.25);
  else vehicle.group.position.set(2.4, 0, -14);
  vehicle.group.rotation.y = kind === 'underground' ? Math.PI / 2 : Math.PI;
  const scene = new THREE.Scene();
  scene.add(vehicle.group, new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2)));
  return { vehicle, scene };
}

const ahead = ({ yaw, pitch }: { yaw: number; pitch: number }) =>
  new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));

it.each([
  ['taxi', 'classic'],
  ['bus', 'classic'],
  ['underground', 'classic'],
  ['taxi', 'barbie'],
  ['bus', 'toronto'],
  ['underground', 'hunger-games'],
  ['bus', 'harry-potter'],
] as const)('stepOut_ofThe_%s_in_%s_standsBesideItFacingTheCrossing', (kind, theme) => {
  const { vehicle, scene } = parked(kind, theme);
  const footing = footingAround(scene, [vehicle], 24);
  const standing = stepOut(vehicle, footing);
  const { position } = standing;
  expect(isWithinHull(vehicle, position)).toBe(false);
  expect(footing.crowding(position.x, position.z, 0)).toBe(0);
  expect(position.y).toBeCloseTo(1.7, 0);
  expect(new THREE.Box3().setFromObject(vehicle.hitMesh).distanceToPoint(position)).toBeLessThan(1.6);
  expect(wander(footing, new THREE.Vector3())(position)).not.toBeNull();
  const toCrossing = new THREE.Vector3(0, position.y, 0).sub(position).normalize();
  expect(ahead(standing).dot(toCrossing)).toBeGreaterThan(0.9);
});

it('stepOut_ofAMagicCircle_leavesTheOneBesideItWithinReachOfTheAim', () => {
  const { vehicle, scene } = parked('taxi', 'harry-potter');
  const beside = createVehicle('taxi', 14, 'harry-potter');
  beside.group.position.set(-2.4, 0, -14);
  scene.add(beside.group);
  const camera = new THREE.PerspectiveCamera(62, 16 / 9);
  camera.position.copy(stepOut(vehicle, footingAround(scene, [vehicle, beside], 24)).position);
  camera.lookAt(beside.hitMesh.getWorldPosition(new THREE.Vector3()));
  camera.updateMatrixWorld(true);
  expect(createVehiclePicker(camera, () => [vehicle, beside]).ahead()).toBe(beside);
});

const wall = (x: number, z: number, wide: number, deep: number) =>
  new THREE.Mesh(new THREE.BoxGeometry(wide, 5, deep).translate(x, 2.5, z));

function roomAhead({ position, ...look }: Standing, things: THREE.Object3D[]) {
  const [seen] = new THREE.Raycaster(position, ahead(look)).intersectObjects(things);
  return seen?.distance ?? Number.POSITIVE_INFINITY;
}

it.each([
  ['a wall in front of the landmark', 'the crossing', (x: number, z: number) => [wall(x + 2.5, z, 0.2, 8)]],
  [
    'a wall in front of the crossing too',
    'the open side',
    (x: number, z: number) => [wall(x + 2, z, 0.2, 4), wall(x, z + 2, 4, 0.2)],
  ],
] as const)('stepOut_with_%s_looksTowards_%s', (_, __, wallsAt) => {
  const { vehicle, scene } = parked('bus');
  const door = stepOut(vehicle, null).position;
  const walls = wallsAt(door.x, door.z);
  scene.add(...walls);
  const standing = stepOut(vehicle, footingAround(scene, [vehicle], 24), { yaw: -Math.PI / 2, pitch: 0.1 });
  expect(standing.position.distanceTo(door)).toBeLessThan(0.3);
  expect(roomAhead(standing, [...walls, vehicle.group])).toBeGreaterThan(6);
});

it('stepOut_withAPostInFrontOfTheLandmark_looksAtTheLandmarkAllTheSame', () => {
  const { vehicle, scene } = parked('taxi');
  const door = stepOut(vehicle, null).position;
  scene.add(wall(door.x + 2, door.z, 0.15, 0.15));
  const standing = stepOut(vehicle, footingAround(scene, [vehicle], 24), { yaw: -Math.PI / 2, pitch: 0.1 });
  expect(ahead(standing).x).toBeGreaterThan(0.9);
});

it('stepOut_ofATaxi_isOnThePavementSide', () => {
  const { vehicle } = parked('taxi');
  expect(stepOut(vehicle, null).position.x).toBeGreaterThan(3.5);
  vehicle.group.position.x = -2.4;
  expect(stepOut(vehicle, null).position.x).toBeLessThan(-3.5);
});

it('stepOut_ontoSomethingInTheWay_findsTheNearestFreeGround', () => {
  const { vehicle } = parked('taxi');
  const door = stepOut(vehicle, null).position;
  const blocked: Footing = {
    ready: true,
    survey: () => undefined,
    headroom: () => Number.POSITIVE_INFINITY,
    floorAt: (x) => (x > door.x + 1 ? 0.1 : null),
    crowding: (x) => (x > door.x + 1.5 ? 0 : 3),
  };
  const { position } = stepOut(vehicle, blocked);
  expect(position.x - door.x).toBeGreaterThan(1.5);
  expect(position.x - door.x).toBeLessThan(1.9);
  expect(position.y).toBeCloseTo(1.8);
});

it('stepOut_atALandmark_looksAtItFromTheVehicle', () => {
  const { vehicle } = parked('taxi');
  const standing = stepOut(vehicle, null, { yaw: Math.PI / 2, pitch: 0.2 });
  const { x, y, z } = ahead(standing);
  expect(x).toBeLessThan(-0.9);
  expect(y).toBeGreaterThan(0.1);
  expect(z).toBeGreaterThan(0.1);
});

it.each(['known', 'not yet known'])('stepOut_ofATaxiInFrontOfALowLandmark_groundIs_%s_looksPastTheTaxi', (ground) => {
  const { vehicle, scene } = parked('taxi');
  const footing = ground === 'known' ? footingAround(scene, [vehicle], 24) : null;
  const standing = stepOut(vehicle, footing, { yaw: Math.PI / 2, pitch: 0.03 });
  expect(roomAhead(standing, [vehicle.group])).toBeGreaterThan(6);
});

it.each(['known', 'not yet known'])('stepOut_ofAStationInFrontOfTheLandmark_groundIs_%s_looksAway', (ground) => {
  const { vehicle, scene } = parked('underground');
  const footing = ground === 'known' ? footingAround(scene, [vehicle], 24) : null;
  const { position } = stepOut(vehicle, footing);
  const back = new THREE.Vector3(0, 0, -1).applyQuaternion(vehicle.group.quaternion);
  const standing = stepOut(vehicle, footing, { yaw: Math.atan2(-back.x, -back.z), pitch: 0.1 });
  const toCrossing = new THREE.Vector3(0, position.y, 0).sub(position).normalize();
  expect(ahead(standing).dot(toCrossing)).toBeGreaterThan(0.9);
});
