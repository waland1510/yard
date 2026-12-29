// @vitest-environment jsdom
import * as THREE from 'three';
import { walkThrough } from '../../test/walk-through';
import type { Room } from '../vehicle-kit';
import { roadsterDoor } from './room-roadster';
import { ROADSTER_FLOOR } from './room-roadster-plan';

const ROADSIDE = new THREE.Vector3(1.7, 1.7, 0.1);
const CLOSE = 0.2;
const FRONT_SEAT = [0.34, -0.04] as const;
const BACK_SEAT = [0.34, -0.8] as const;

const car = () => roadsterDoor(() => undefined);

function parked() {
  const { room } = car();
  room.doors?.(1);
  return room;
}

describe('roadsterDoor', () => {
  it('room_throughTheOpenDoor_seatsOneInFrontOrBehindAndLetsOneOutAgain', () => {
    const [beside, front, back, again, out] = walkThrough(parked(), ROADSIDE, [
      [1.2, 0.1],
      FRONT_SEAT,
      BACK_SEAT,
      [0.34, 0.08],
      [1.25, 0.1],
    ]);
    for (const { off } of [beside, front, back, again, out]) expect(off).toBeLessThan(CLOSE);
    for (const { eye } of [front, back]) {
      expect(eye.y - ROADSTER_FLOOR).toBeLessThan(1);
      expect(eye.y).toBeGreaterThan(1.2);
    }
    for (const { eye } of [beside, out]) expect(eye.y).toBeCloseTo(1.7, 1);
  });

  it('room_withItsDoorShut_keepsOneOutAndIn', () => {
    const { room } = car();
    const [outside] = walkThrough(room, ROADSIDE, [FRONT_SEAT]);
    expect(outside.eye.x).toBeGreaterThan(1);
    const shut: Room = { ...room, solids: [...room.solids, ...(room.gates ?? [])] };
    const [inside] = walkThrough(shut, new THREE.Vector3(0.34, 1.3, -0.04), [[1.3, 0.1]]);
    expect(inside.eye.x).toBeLessThan(0.7);
  });

  it.each([
    ['driver', FRONT_SEAT, [-0.4, 0]],
    ['poodle', BACK_SEAT, [-0.4, -0.8]],
    ['engine', FRONT_SEAT, [0.34, 1.2]],
    ['boot', BACK_SEAT, [0.34, -1.8]],
  ] as const)('room_intoThe_%s_isStopped', (_, seat, into) => {
    const [, tried] = walkThrough(parked(), ROADSIDE, [seat, into]);
    expect(tried.off).toBeGreaterThan(0.3);
  });

  it('entrance_open_neverSwingsAnOpenDoorShutFirst', () => {
    const { entrance, doorman } = car();
    doorman.hold(0.7);
    entrance.open?.(ROADSIDE)(0.1);
    expect(doorman.opened).toBeCloseTo(0.7);
  });
});

describe('Doorman', () => {
  let now = 0;
  beforeEach(() => {
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function lookOn(doorman: THREE.LOD, x: number, seconds: number) {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(x, 1.7, 0.1);
    camera.updateMatrixWorld(true);
    for (let i = 0; i < seconds * 20; i++) {
      now += 50;
      doorman.update(camera);
    }
  }

  it('Doorman_somebodyComesNear_opensAndShutsBehindThem', () => {
    const { doorman } = car();
    lookOn(doorman, 8, 1);
    expect(doorman.opened).toBe(0);
    lookOn(doorman, 2.6, 1);
    expect(doorman.opened).toBe(1);
    lookOn(doorman, 8, 1);
    expect(doorman.opened).toBe(0);
  });

  it('Doorman_heldByARide_staysAsItIsUntilOneHasGotOut', () => {
    const { doorman, room } = car();
    room.doors?.(0);
    lookOn(doorman, 0.34, 1);
    expect(doorman.opened).toBe(0);
    room.doors?.(1);
    lookOn(doorman, 1.8, 1);
    expect(doorman.opened).toBe(1);
    lookOn(doorman, 8, 1);
    expect(doorman.opened).toBe(0);
  });
});
