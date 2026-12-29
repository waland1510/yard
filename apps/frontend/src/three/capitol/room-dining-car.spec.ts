// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { furnished } from '../interior';
import { COMET_TUNNEL, createCometStation } from '../panem-station';
import type { Room } from '../vehicle-kit';
import { DINERS, DINING_CAR } from './room-dining-car';

const { interior, room } = DINING_CAR;
const STANDING = 1.7;
const CLOSE = 0.2;
const PLATFORM = new THREE.Vector3(1.4, STANDING, 0);
const ABOARD = new THREE.Vector3(0.2, STANDING, 0);
const shut: Room = { ...room, solids: [...room.solids, ...(room.gates ?? [])] };

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});

it('diningCar_fromThePlatform_isWalkedFromEndToEnd', () => {
  const way = walkThrough(room, PLATFORM, [
    [0.2, 0],
    [0.12, -5.2],
    [0.2, 0],
    [0.1, 4.5],
    [0.36, 5.2],
    [0.1, 4.5],
    [0.2, 0],
    [1.4, 0],
  ]);
  for (const { eye, off } of way) {
    expect(off).toBeLessThan(CLOSE);
    expect(eye.y).toBeCloseTo(STANDING, 1);
  }
});

it.each([
  ['chair at the free table', [0.1, -1.95], [-0.92, -1.62]],
  ['chair at the far table', [0.1, -3.72], [0.92, -3.76]],
  ['armchair', [0.12, 1.55], [0.92, 1.6]],
  ['bench beside the dandy', [0.1, 3.1], [-0.9, 3.05]],
] as const)('diningCar_onThe_%s_sitsDown', (_, beside, seat) => {
  const [stood, sat] = walkThrough(room, ABOARD, [beside, seat]);
  expect(stood.eye.y).toBeCloseTo(STANDING, 1);
  expect(sat.off).toBeLessThan(CLOSE);
  expect(sat.eye.y).toBeLessThan(1.3);
});

it.each([
  ['the couple at dinner', [0.92, -1.62]],
  ['the bar', [-1.0, 0]],
  ['the piano', [-0.7, 4.2]],
] as const)('diningCar_through_%s_isNoWay', (_, [x, z]) => {
  const [, { off }] = walkThrough(room, ABOARD, [
    [0.12, z],
    [x, z],
  ]);
  expect(off).toBeGreaterThan(0.35);
});

it('diningCar_withItsDoorShut_keepsOneAboard', () => {
  const [{ eye }] = walkThrough(shut, ABOARD, [[1.45, 0]]);
  expect(eye.x).toBeLessThan(1.2);
});

it.each([true, false])('diningCar_furnishedFine_%s_staysWithinItsMeans', (fine) => {
  const { inside } = furnished(interior, fine);
  inside.ready();
  let triangles = 0;
  let meshes = 0;
  inside.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const { index, attributes } = part.geometry;
    triangles += (index?.count ?? attributes.position.count) / 3;
    meshes++;
  });
  expect(triangles).toBeLessThan(fine ? 25_200 : 9_000);
  expect(meshes).toBeLessThan(11);
});

it('diningCar_atThePlatform_carriesOthersThanItLeavesBehind', () => {
  const left = new Set((COMET_TUNNEL.station?.people ?? []).slice(0, 5).map(({ coat }) => coat));
  expect(left.size).toBe(5);
  expect(Object.values(DINERS).filter(({ coat }) => left.has(coat))).toEqual([]);
});

it('cometStation_itsTrain_isTheDiningCar', () => {
  expect(createCometStation(7).tunnelStyle?.carriage).toBe(DINING_CAR);
});
