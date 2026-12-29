// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { createSunwheel } from '../panem-chariot';
import type { Room, VehicleHandle } from '../vehicle-kit';
import { CAR, FLOOR, STEPS } from './room-sunwheel-plan';

const STANDING = 1.7;
const CLOSE = 0.2;
const ON_THE_ROAD = new THREE.Vector3(0, STANDING, STEPS[1].z0 + 0.02);
const BEHIND = new THREE.Vector3(0, FLOOR + STANDING, -1.1);

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});
afterEach(() => vi.restoreAllMocks());

const roomOf = (fine: boolean): Room => {
  const { room } = createSunwheel(7, fine);
  if (!room) throw new Error('no room');
  return room;
};
const shut = (room: Room): Room => ({ ...room, solids: [...room.solids, ...(room.gates ?? [])] });

describe.each([true, false])('the back of the Sunwheel, fine: %s', (fine) => {
  it('sunwheel_upItsTwoSteps_leadsBehindTheCharioteerAndDownAgain', () => {
    const way = walkThrough(roomOf(fine), ON_THE_ROAD, [
      [0, -1.4],
      [0, -0.9],
      [0.2, -1.1],
      [-0.2, -1.1],
      [0, -1.4],
      [0, STEPS[1].z0 + 0.03],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[1].eye.y - FLOOR).toBeCloseTo(STANDING, 1);
    expect(way[5].eye.y).toBeLessThan(STEPS[1].y + STANDING + 0.1);
  });

  it.each([
    ['left', 2, -1.1],
    ['right', -2, -1.1],
    ['front', 0, 1],
  ] as const)('sunwheel_overThe_%s_nobodyFalls', (_, x, z) => {
    const [{ eye }] = walkThrough(roomOf(fine), BEHIND, [[x, z]]);
    expect(Math.abs(eye.x)).toBeLessThan(0.42);
    expect(eye.z).toBeLessThan(CAR.z + 0.55);
    expect(eye.y - FLOOR).toBeCloseTo(STANDING, 1);
  });

  it('sunwheel_withItsRopeUp_keepsOneInTheCar', () => {
    const [{ eye }] = walkThrough(shut(roomOf(fine)), BEHIND, [[0, -3]]);
    expect(eye.z).toBeGreaterThan(-1.5);
  });

  it('sunwheel_overItsCharioteersHead_showsTheRoad', () => {
    const { group, hitMesh } = createSunwheel(7, fine);
    group.updateMatrixWorld(true);
    const ahead = new THREE.Raycaster(BEHIND, new THREE.Vector3(0, -2.3, 14).normalize(), 0, 20);
    const met = ahead.intersectObject(group, true).filter(({ object }) => object !== hitMesh);
    expect(met).toEqual([]);
  });
});

const ropeOf = ({ group }: VehicleHandle) =>
  group.children.find(({ position }) => position.y > 1.4 && position.z < -1.5);

it('sunwheel_doors_hookTheRopeAcrossTheBackAndLetItHang', () => {
  const vehicle = createSunwheel(7);
  const reach = () => {
    vehicle.group.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(ropeOf(vehicle) ?? new THREE.Group(), true).getSize(new THREE.Vector3());
  };
  expect(reach().y).toBeGreaterThan(0.8);
  vehicle.room?.doors?.(0);
  expect(reach().x).toBeGreaterThan(0.8);
  expect(reach().y).toBeLessThan(0.4);
});

it('sunwheel_whileSomebodyMovesIt_turnsItsWheels', () => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const { group } = createSunwheel(7);
  const silk = group.getObjectByName('streamers');
  const wheels = group.getObjectByName('wheels');
  const draw = () => {
    now += 16;
    silk?.onBeforeRender(...([] as unknown as Parameters<THREE.Object3D['onBeforeRender']>));
  };
  draw();
  draw();
  expect(wheels?.rotation.x).toBe(0);
  for (let i = 0; i < 60; i++) {
    group.position.z += 0.1;
    draw();
  }
  expect(wheels?.rotation.x).toBeCloseTo(6 / 0.62, 1);
});

it('sunwheel_withReducedMotion_leavesHorsesAndSilksInPeaceButRolls', () => {
  installMatchMedia(true);
  const { group, room } = createSunwheel(7);
  const silk = group.getObjectByName('streamers');
  expect(silk && Object.hasOwn(silk, 'onBeforeRender')).toBe(false);
  room?.roll?.(3.1);
  expect(group.getObjectByName('wheels')?.rotation.x).toBeCloseTo(5, 5);
});
