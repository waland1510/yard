// @vitest-environment jsdom
import * as THREE from 'three';
import { everyVehicle } from '../../test/every-vehicle';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { footingAround, wander } from '../../test/on-foot';
import { buildStop } from '../london-stops';
import { markWater } from '../mesh-flags';
import { BERTH } from '../river-pier';
import { liveryFor } from '../stop-liveries';
import { ROAD_HALF } from '../street-plan';
import { createVehicle } from '../vehicle-factory';
import { isInside, type VehicleHandle } from '../vehicle-kit';

const EYE = 1.7;
const THEME = 'harry-potter';
const TIERS = ['high', 'low'] as const;
type Tier = (typeof TIERS)[number];
type Place = readonly [x: number, z: number, stands?: number];

beforeAll(everyVehicle);
beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

function surveyed(scene: THREE.Scene, vehicle: VehicleHandle, from: THREE.Vector3) {
  scene.updateMatrixWorld(true);
  const footing = footingAround(scene, [vehicle], 24);
  const reached = wander(footing, from);
  const place = (x: number, y: number, z: number) => vehicle.group.localToWorld(new THREE.Vector3(x, y, z));
  const at = ([x, z]: Place, within?: number) => reached(place(x, 0, z), within);
  return { vehicle, footing, place, at };
}

function onTheRoad(kind: 'taxi' | 'underground', tier: Tier) {
  const vehicle = createVehicle(kind, 7, THEME, 'standard', tier);
  vehicle.group.position.set(1, 0, -2);
  vehicle.group.rotation.y = 0.5;
  const scene = new THREE.Scene();
  scene.add(vehicle.group, new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2)));
  scene.updateMatrixWorld(true);
  return surveyed(scene, vehicle, vehicle.group.localToWorld(new THREE.Vector3(4, 0, 5)));
}

function atThePier(tier: Tier) {
  const quay = ROAD_HALF + 1;
  const ground = (x: number, y: number) =>
    new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2).translate(x, y, 0));
  const river = ground(quay + 30, -0.1);
  markWater(river);
  const kept = <T>(made: T) => made;
  const pier = buildStop('river', 40, 'east', kept, kept, [], tier === 'high', THEME);
  const scene = new THREE.Scene();
  scene.add(ground(quay - 30, 0), river, pier);
  scene.updateMatrixWorld(true);
  const vehicle = createVehicle('river', 7, THEME, 'standard', tier);
  vehicle.group.position.copy(pier.localToWorld((liveryFor(THEME).pier.berth ?? BERTH).clone()));
  vehicle.group.rotation.y = Math.PI / 2;
  scene.add(vehicle.group);
  return surveyed(scene, vehicle, new THREE.Vector3(3, 0, pier.position.z));
}

function wayIn({ entrance }: VehicleHandle, [x, z, stands = 0]: Place): THREE.Vector3[] {
  const from = new THREE.Vector3(x, stands + EYE, z);
  const corners = [from, ...(entrance?.way(from) ?? []), ...(entrance?.inside(from) ?? [])];
  return corners.slice(1).flatMap((to, i) => {
    const steps = Math.max(1, Math.ceil(corners[i].distanceTo(to) / 0.05));
    return Array.from({ length: steps }, (_, n) => corners[i].clone().lerp(to, (n + 1) / steps));
  });
}

function expectClear({ vehicle, footing, place }: ReturnType<typeof surveyed>, from: Place) {
  let [, , stood = 0] = from;
  for (const { x, y, z } of wayIn(vehicle, from)) {
    const here = place(x, 0, z);
    const floor = footing.floorAt(here.x, here.z, stood);
    expect(floor, `ground at ${x.toFixed(2)} ${z.toFixed(2)}`).not.toBeNull();
    expect(footing.crowding(here.x, here.z, floor ?? 0), `room at ${x.toFixed(2)} ${z.toFixed(2)}`).toBeLessThan(0.1);
    stood = floor ?? 0;
    expect(Math.abs(y - EYE - stood), `height at ${x.toFixed(2)} ${z.toFixed(2)}`).toBeLessThan(0.35);
  }
  expect(isInside(vehicle, place(...(wayIn(vehicle, from).at(-1)?.toArray() ?? [0, 0, 0])))).toBe(true);
}

describe.each(TIERS)('on the %s tier', (tier) => {
  it('heldBoot_beforeAnybodyLeaves_hasItsShaderDrawnWithTheStreet', () => {
    const { group } = createVehicle('river', 7, THEME, 'standard', tier);
    const drawn = new Set<unknown>();
    group.traverseVisible((part) => {
      if (part instanceof THREE.Mesh) drawn.add(part.material);
    });
    const held = group.getObjectByName('held')?.children ?? [];
    expect(held.length).toBeGreaterThan(0);
    for (const part of held) expect(drawn.has((part as THREE.Mesh).material)).toBe(true);
  });

  it('lightCircle_onFoot_isSteppedIntoFromEverySideButNotThroughItsPost', () => {
    const point = onTheRoad('taxi', tier);
    expect(point.at([0, 0])).toBeCloseTo(0, 1);
    expect(point.at([1.9, 0], 0.12)).toBeNull();
    for (const from of [
      [4, 0.2],
      [4, -0.2],
      [-4, 1],
      [0, -4],
      [2, 4],
    ] as const)
      expectClear(point, from);
  });

  it('fireplace_onFoot_isSteppedIntoThroughItsArchAndNotThroughItsWalls', () => {
    const hearth = onTheRoad('underground', tier);
    expect(hearth.at([0, -1.3])).toBeCloseTo(0.25, 1);
    for (const wall of [
      [1.8, -1.5],
      [-1.8, -1.5],
      [0, -3.6],
    ] as const)
      expect(hearth.at(wall, 0.2)).toBeNull();
    for (const from of [
      [0, 4],
      [4, 3],
      [-3.5, 1.2],
      [3.5, 0.6],
    ] as const)
      expectClear(hearth, from);
  });

  it('oldBoot_onFoot_isReachedOverItsGangplankAndNobodyWalksThroughTheBoot', () => {
    const stone = atThePier(tier);
    expect(stone.at([1.13, 0], 0.2)).toBeGreaterThan(0.85);
    expect(stone.at([1.13, 0], 0.2)).toBeLessThan(1.1);
    expect(stone.at([0, 0], 0.25)).toBeNull();
    expect(stone.at([-2, 0], 0.4)).toBeNull();
    for (const from of [
      [3.4, -3.8],
      [3.4, -9],
      [3.2, 1.5],
      [2.2, 0.1, 0.6],
    ] as const)
      expectClear(stone, from);
  });
});
