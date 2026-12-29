// @vitest-environment jsdom
import * as THREE from 'three';
import { THEME_NAMES } from '../core/theme-registry';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { footingAround, wander } from '../test/on-foot';
import { exitOf, stepInside } from './boarding';
import { createVehicle } from './vehicle-factory';
import { isInside, type VehicleKind } from './vehicle-kit';

const EYE = 1.7;
const AT_ONCE = AbortSignal.abort();
const WALKED_INTO = ['bus', 'underground'] as const;

beforeAll(everyVehicle);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

function parked(kind: VehicleKind, quality: 'high' | 'low' = 'high', theme = 'classic') {
  const vehicle = createVehicle(kind, 7, theme, 'standard', quality);
  vehicle.group.position.set(1, 0, -2);
  vehicle.group.rotation.y = 0.5;
  const scene = new THREE.Scene();
  scene.add(vehicle.group, new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2)));
  scene.updateMatrixWorld(true);
  const place = (x: number, y: number, z: number) => vehicle.group.localToWorld(new THREE.Vector3(x, y, z));
  return { vehicle, scene, place };
}

function standingAt(at: THREE.Vector3) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(at);
  return camera;
}

it.each(WALKED_INTO)('walkingInto_the_%s_reachesItsInsideOnFoot', (kind) => {
  const { vehicle, scene, place } = parked(kind);
  const { entrance } = vehicle;
  const outside = place(kind === 'bus' ? 3 : 0, 0, kind === 'bus' ? -6.5 : 4);
  const reached = wander(footingAround(scene, [vehicle], 14), outside);
  const from = vehicle.group.worldToLocal(outside.clone());
  const inside = entrance?.inside(from).at(-1) ?? new THREE.Vector3();
  const floor = reached(place(inside.x, 0, inside.z));
  expect(floor).toBeGreaterThan(0.1);
  expect(isInside(vehicle, place(inside.x, (floor ?? 0) + EYE, inside.z))).toBe(true);
  expect(isInside(vehicle, outside.setY(EYE))).toBe(false);
});

it.each(WALKED_INTO)('walkingInto_the_%s_neverComesOutThroughAWall', (kind) => {
  const { vehicle, scene, place } = parked(kind);
  const reached = wander(footingAround(scene, [vehicle], 14), place(3, 0, kind === 'bus' ? -6.5 : 4));
  const walls = kind === 'bus' ? [place(0, 0, 0), place(-0.6, 0, -3.6), place(0, 0, 3)] : [place(0, 0, -4.4)];
  for (const wall of walls) expect(reached(wall)).toBeNull();
});

it('walkingInto_theWizardingBus_reachesItsPlatform', () => {
  const { vehicle, scene, place } = parked('bus', 'high', 'harry-potter');
  const reached = wander(footingAround(scene, [vehicle], 14), place(3, 0, -6.5));
  const floor = reached(place(0.66, 0, -3.5));
  expect(floor).toBeGreaterThan(0.1);
  expect(isInside(vehicle, place(0.66, (floor ?? 0) + EYE, -3.5))).toBe(true);
  expect(reached(place(0, 0, 0))).toBeNull();
});

it.each(['taxi', 'bus', 'underground', 'river'] as const)(
  'stepInside_the_%s_endsWithinIt_facingAhead',
  async (kind) => {
    const { vehicle, place } = parked(kind);
    for (const [x, z] of [
      [4, 2],
      [-4, 1],
      [2, -9],
    ]) {
      const camera = standingAt(place(x, EYE, z));
      await stepInside(camera, vehicle, AT_ONCE);
      const [end] = vehicle.entrance?.inside(new THREE.Vector3(x, EYE, z)).slice(-1) ?? [];
      expect(camera.position.distanceTo(place(end.x, end.y, end.z))).toBeLessThan(0.01);
      const ahead = vehicle.rideForwardLocal.clone().applyQuaternion(vehicle.group.quaternion);
      expect(camera.getWorldDirection(new THREE.Vector3()).dot(ahead)).toBeCloseTo(1, 3);
    }
  }
);

it('stepInside_withReducedMotionBeforeARideOnFoot_isThereAtOnce', async () => {
  installMatchMedia(true);
  const { vehicle, place } = parked('bus');
  const camera = standingAt(place(4, EYE, -3));
  const walking = stepInside(camera, vehicle, new AbortController().signal);
  expect(isInside(vehicle, camera.position)).toBe(true);
  await walking;
  const ahead = vehicle.rideForwardLocal.clone().applyQuaternion(vehicle.group.quaternion);
  expect(camera.getWorldDirection(new THREE.Vector3()).dot(ahead)).toBeCloseTo(1, 3);
});

it('stepInside_withReducedMotionBeforeAFilmedRide_staysWhereThePlayerStands', async () => {
  installMatchMedia(true);
  const { vehicle, place } = parked('taxi');
  const camera = standingAt(place(4, EYE, 2));
  const before = camera.position.clone();
  await stepInside(camera, { ...vehicle, room: undefined }, AT_ONCE);
  expect(camera.position).toEqual(before);
});

it('exitOf_aTaxiThatHasArrived_isBesideTheDoorThatStandsOpen', () => {
  const { vehicle } = parked('taxi');
  vehicle.room?.doors?.(0);
  vehicle.room?.doors?.(1);
  const leaf = vehicle.group.getObjectByName('taxi-door')?.children.find(({ rotation }) => rotation.y !== 0);
  const exit = vehicle.group.worldToLocal(exitOf(vehicle));
  expect(Math.sign(exit.x)).toBe(Math.sign(leaf?.position.x ?? 0));
  expect(isInside(vehicle, exitOf(vehicle))).toBe(false);
});

it('stepInside_fromEitherSideOfATaxi_opensTheDoorOfThatSide', async () => {
  for (const side of [1, -1]) {
    const { vehicle, place } = parked('taxi');
    await stepInside(standingAt(place(side * 4, EYE, 1)), vehicle, AT_ONCE);
    const door = vehicle.group.getObjectByName('taxi-door');
    const leaf = door?.children.find(({ rotation }) => rotation.y !== 0);
    expect(Math.sign(leaf?.position.x ?? 0)).toBe(side);
    vehicle.group.updateMatrixWorld(true);
    const swung = new THREE.Box3().setFromObject(leaf ?? new THREE.Group(), true);
    const middle = place(0, 0.98, 0);
    expect(swung.distanceToPoint(place(side * 1.6, 0.98, -0.35))).toBeLessThan(0.1);
    expect(swung.distanceToPoint(middle)).toBeGreaterThan(0.6);
  }
});

it.each(THEME_NAMES)('createVehicle_in_%s_keepsItsWaysInFree', (theme) => {
  for (const kind of ['taxi', 'bus', 'underground', 'river'] as const) {
    const { entrance, hitMesh } = createVehicle(kind, 7, theme);
    const { boundingBox } = hitMesh.geometry;
    if (!entrance || !boundingBox) continue;
    const from = new THREE.Vector3(4, EYE, 3);
    const seat = entrance.inside(from).at(-1) ?? from;
    expect(entrance.solids?.some((solid) => solid.containsPoint(seat)) ?? false).toBe(false);
  }
});
