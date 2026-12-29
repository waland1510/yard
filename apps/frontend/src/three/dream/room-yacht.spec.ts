// @vitest-environment jsdom
import * as THREE from 'three';
import { walkThrough } from '../../test/walk-through';
import type { Room } from '../vehicle-kit';
import { YACHT_ENTRANCE, YACHT_ROOM } from './room-yacht';
import { YACHT } from './room-yacht-plan';

const { deck, floor, sundeck } = YACHT;
const [ABOARD] = YACHT_ENTRANCE.inside(new THREE.Vector3(3.2, 1.96, -3.2)).slice(-1);
const CLOSE = 0.2;
const shut: Room = { ...YACHT_ROOM, solids: [...YACHT_ROOM.solids, ...(YACHT_ROOM.gates ?? [])] };

const LOUNGE = [
  [-0.02, -2.85],
  [0, -1.3],
] as const;
const SUNDECK = [
  [-0.86, -2.85],
  [-0.86, -1.25],
] as const;

describe('YACHT_ROOM', () => {
  it('YACHT_ROOM_downToTheLoungeAndBack_letsOneWalkUpright', () => {
    const way = walkThrough(YACHT_ROOM, ABOARD, [...LOUNGE, [0.15, 0.4], ...[...LOUNGE].reverse(), [1.4, -3.15]]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    const [, inside, along, , , ashore] = way;
    for (const { eye } of [inside, along]) expect(eye.y - floor).toBeCloseTo(1.7, 1);
    expect(ashore.eye.y).toBeGreaterThan(deck + 1.5);
  });

  it('YACHT_ROOM_upToTheSundeckAndBack_climbsItsStairs', () => {
    const [aft, above, fore, , down] = walkThrough(YACHT_ROOM, ABOARD, [
      ...SUNDECK,
      [-0.6, 0.6],
      SUNDECK[1],
      SUNDECK[0],
    ]);
    for (const { off } of [aft, above, fore, down]) expect(off).toBeLessThan(CLOSE);
    for (const { eye } of [above, fore]) expect(eye.y).toBeCloseTo(sundeck + 1.7, 1);
    for (const { eye } of [aft, down]) expect(eye.y).toBeCloseTo(deck + 1.7, 1);
  });

  it.each([
    ['sternSofa', deck, [[-0.6, -2.85]], [-0.6, -3.45]],
    ['lounger', sundeck, [...SUNDECK, [-0.45, -0.1]], [0.15, -0.1]],
    ['loungeSofa', floor, [...LOUNGE, [0.2, 0]], [0.75, 0]],
    ['barStool', floor, [...LOUNGE, [0.15, 0.06]], [-0.19, 0.06]],
  ] as const)('YACHT_ROOM_%s_sitsDownAndGetsUpAgain', (_, under, beside, on) => {
    const seen = walkThrough(YACHT_ROOM, ABOARD, [...beside, on, beside[beside.length - 1]]);
    for (const { off } of seen) expect(off).toBeLessThan(CLOSE);
    const [sat, up] = seen.slice(-2);
    expect(sat.eye.y - under).toBeLessThan(1.45);
    expect(up.eye.y - under).toBeGreaterThan(1.55);
  });

  it.each([
    ['stern', [[0.75, -2.95]], [0.75, -4.6]],
    ['starboard', [[-0.7, -2.9]], [-2.2, -2.9]],
    ['portSide', [...SUNDECK, [-0.5, 0.75]], [2.2, 0.75]],
    ['sundeckRail', [...SUNDECK], [-2.2, -1.2]],
    ['sundeckStern', [...SUNDECK, [0, -1.35]], [0, -3]],
    ['bow', [...SUNDECK, [-0.5, 0.6]], [-0.5, 3]],
  ] as const)('YACHT_ROOM_overTheRailing_%s_isStopped', (_, beside, over) => {
    const seen = walkThrough(YACHT_ROOM, ABOARD, [...beside, over]);
    const [here, tried] = seen.slice(-2);
    expect(tried.off).toBeGreaterThan(0.6);
    expect(tried.eye.y).toBeGreaterThan(here.eye.y - 0.1);
  });

  it.each([
    ['barKeeper', [-0.83, 0]],
    ['guest', [0.84, 0.98]],
  ] as const)('YACHT_ROOM_intoThe_%s_isStopped', (_, place) => {
    const seen = walkThrough(YACHT_ROOM, ABOARD, [...LOUNGE, [0.15, place[1]], place]);
    expect(seen[seen.length - 1].off).toBeGreaterThan(0.3);
  });

  it('YACHT_ROOM_withItsGateShut_keepsOneAboard', () => {
    const [out] = walkThrough(shut, ABOARD, [[2.6, -3.15]]);
    expect(out.eye.x).toBeLessThan(1.25);
  });
});

describe('YACHT_ENTRANCE', () => {
  it('YACHT_ENTRANCE_fromTheShore_leadsOverThePier', () => {
    const [first, ...rest] = YACHT_ENTRANCE.way(new THREE.Vector3(1, 1.7, -14));
    expect(first.x).toBeGreaterThan(2);
    expect(rest[rest.length - 1].x).toBeCloseTo(3.2, 5);
  });
});
