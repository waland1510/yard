// @vitest-environment jsdom
import * as THREE from 'three';
import { walkThrough } from '../../test/walk-through';
import type { Room } from '../vehicle-kit';
import { CAMPER_ENTRANCE, CAMPER_ROOM } from './room-camper';
import { CAMPER } from './room-camper-plan';

const { floor } = CAMPER;
const DOORMAT = new THREE.Vector3(0.1, floor + 1.7, -0.5);
const CLOSE = 0.2;
const shut: Room = { ...CAMPER_ROOM, solids: [...CAMPER_ROOM.solids, ...(CAMPER_ROOM.gates ?? [])] };

describe('CAMPER_ROOM', () => {
  it('CAMPER_ROOM_fromTheDoorToEitherEnd_letsOneWalkUpright', () => {
    const way = walkThrough(CAMPER_ROOM, DOORMAT, [
      [0, -2.4],
      [0, 0.6],
      [0, 2.3],
      [0, -0.5],
      [1.15, -0.6],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    for (const { eye } of way) expect(eye.y - floor).toBeGreaterThan(1.55);
  });

  it.each([
    ['bed', [0, -2.4], [0, -2.85]],
    ['sofa', [0, 0.6], [0.66, 0.6]],
    ['dinette', [-0.2, 0.33], [-0.75, 0.33]],
    ['cab', [0, 2.35], [0.56, 2.35]],
  ] as const)('CAMPER_ROOM_%sSeat_sitsDownAndGetsUpAgain', (_, beside, on) => {
    const [stood, sat, up] = walkThrough(CAMPER_ROOM, DOORMAT, [beside, on, beside]);
    for (const { off } of [stood, sat, up]) expect(off).toBeLessThan(CLOSE);
    expect(sat.eye.y - floor).toBeLessThan(1.3);
    for (const { eye } of [stood, up]) expect(eye.y - floor).toBeGreaterThan(1.4);
  });

  it.each([
    ['stove', -1.05, -1],
    ['wardrobe', 1, -1.7],
    ['otherPassengers', 0.7, 1.35],
    ['driver', -0.5, 2.35],
  ] as const)('CAMPER_ROOM_intoThe_%s_isStopped', (_, x, z) => {
    const [, tried] = walkThrough(CAMPER_ROOM, DOORMAT, [
      [0, z],
      [x, z],
    ]);
    expect(tried.off).toBeGreaterThan(0.3);
  });

  it('CAMPER_ROOM_withItsDoorsShut_keepsOneIn', () => {
    const [out] = walkThrough(shut, DOORMAT, [[1.6, -0.6]]);
    expect(out.eye.x).toBeLessThan(1);
  });
});

describe('CAMPER_ENTRANCE', () => {
  it.each([
    [2.4, 1],
    [-2.4, 1],
    [-2.4, -1],
    [0.2, 5],
    [0.2, -5],
  ])('CAMPER_ENTRANCE_from_%d_%d_leadsAroundTheBodyToTheDoorstep', (x, z) => {
    const from = new THREE.Vector3(x, 1.7, z);
    const way = [from, ...CAMPER_ENTRANCE.way(from)];
    const end = way[way.length - 1];
    expect(end.x).toBeGreaterThan(1.7);
    expect(end.z).toBeCloseTo((CAMPER.door.rear + CAMPER.door.front) / 2, 5);
    const body = new THREE.Box3(new THREE.Vector3(-1.4, 0, -3.8), new THREE.Vector3(1.4, 3, 3.7));
    for (let i = 0; i + 1 < way.length; i++)
      for (let t = 0; t <= 1; t += 0.05) expect(body.containsPoint(way[i].clone().lerp(way[i + 1], t))).toBe(false);
  });
});
