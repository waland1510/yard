// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { createSkimmer } from '../panem-hovercraft';
import type { Room } from '../vehicle-kit';
import { DECK, FLOOR } from './room-skimmer-plan';

const STANDING = 1.7;
const CLOSE = 0.2;
const FOOT = new THREE.Vector3(0, 0.26 + STANDING, -4.45);
const ABOARD = new THREE.Vector3(0, DECK + STANDING, -3.3);
const IN = [
  [0, -3.4],
  [-0.24, -2.5],
  [-0.1, -1.6],
] as const;

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});

const roomOf = (fine: boolean): Room => {
  const { room } = createSkimmer(7, fine);
  if (!room) throw new Error('no room');
  return room;
};
const shut = (room: Room): Room => ({ ...room, solids: [...room.solids, ...(room.gates ?? [])] });

describe.each([true, false])('the saloon of the hovercraft, fine: %s', (fine) => {
  it('skimmer_upTheStepsAndIn_leadsToTheBridgeAndOutAgain', () => {
    const way = walkThrough(roomOf(fine), FOOT, [
      ...IN,
      [0, 1.6],
      [-0.1, 2.75],
      [0, 1.6],
      [-0.1, -1.6],
      [-0.24, -2.5],
      [0, -3.4],
      [0, -4.45],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[0].eye.y - DECK).toBeCloseTo(STANDING, 1);
    for (const inside of way.slice(2, 7)) expect(inside.eye.y - FLOOR).toBeCloseTo(STANDING, 1);
    expect(way[9].eye.y - 0.26).toBeCloseTo(STANDING, 1);
  });

  it.each([
    ['chair by the pavement', [0, 1.2], [0.7, 1.18]],
    ['chair by the road', [0, 0.1], [-0.7, 0.12]],
    ['bench', [-0.1, -0.8], [-0.72, -0.8]],
  ] as const)('skimmer_onThe_%s_sitsDown', (_, beside, seat) => {
    const [stood, sat] = walkThrough(roomOf(fine), ABOARD, [...IN, beside, seat]).slice(-2);
    expect(stood.eye.y - FLOOR).toBeCloseTo(STANDING, 1);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(sat.eye.y - FLOOR).toBeLessThan(1.3);
  });

  it('skimmer_overTheRailing_isNoWayOut', () => {
    for (const side of [1, -1])
      for (const beyond of [
        [side * 2, -3.6],
        [side * 0.9, -5],
      ] as const) {
        const { eye } = walkThrough(roomOf(fine), ABOARD, [[side * 0.75, -3.55], beyond])[1];
        expect(Math.abs(eye.x)).toBeLessThan(0.95);
        expect(eye.z).toBeGreaterThan(-4.0);
      }
  });

  it('skimmer_withItsGateShut_keepsOneAboard', () => {
    const [{ eye }] = walkThrough(shut(roomOf(fine)), ABOARD, [[0, -4.6]]);
    expect(eye.z).toBeGreaterThan(-3.8);
    expect(eye.y - DECK).toBeCloseTo(STANDING, 1);
  });

  it('skimmer_behindTheBar_isForStaffOnly', () => {
    const [, , , end] = walkThrough(roomOf(fine), ABOARD, [...IN, [0.9, -1.4]]);
    expect(end.eye.x).toBeLessThan(0.45);
  });
});

it('createSkimmer_doors_swingTheGatesShutAndOpenAgain', () => {
  const { group, room } = createSkimmer(7);
  const leaves = () => {
    group.updateMatrixWorld(true);
    const spots: number[] = [];
    group.traverse(({ position, rotation }) => {
      if (Math.abs(position.x) === 0.56 && rotation.y) spots.push(rotation.y);
    });
    return spots;
  };
  expect(leaves()).toHaveLength(2);
  room?.doors?.(0);
  expect(leaves()).toHaveLength(0);
  room?.doors?.(1);
  expect(leaves()).toHaveLength(2);
});
