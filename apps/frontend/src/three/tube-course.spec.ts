import * as THREE from 'three';
import { walkOver } from '../test/walk-through';
import type { Carriage } from './interior';
import { HALL } from './station-hall';
import { ABOARD, ARCH, doorNearest, heightAt, onwardsFrom, tubeGround, WAY_IN, wayOut } from './tube-course';
import { PLATFORM } from './tube-platform';
import { WELL } from './tube-rig';
import { trainOf } from './tube-train';
import { TUBE_TUNNEL } from './tunnel';
import { block } from './vehicle-kit';

const UPRIGHT = 1.7;
const CLOSE = 0.2;
const HALL_LEVEL = WELL.y + HALL.floor;
const FROM_THE_HALL = new THREE.Vector3(WELL.x - 1.4, HALL_LEVEL + UPRIGHT, 0);

const WIDE: Carriage = {
  interior: { key: 'wide', reach: 1, parts: [] },
  room: {
    bounds: block(-1.6, -0.1, -7, 1.6, 2.5, 7),
    solids: [
      block(-1.6, -0.3, -7, 1.6, 0, 7),
      block(-1.7, -0.3, -7, -1.45, 2.5, 7),
      ...[-7, -1.4, 2.6].map((z) => block(1.45, -0.3, z, 1.6, 2.5, z + (z === -7 ? 4.2 : z === 2.6 ? 4.4 : 2.6))),
      ...[-7, 6.9].map((z) => block(-1.6, -0.3, z, 1.6, 2.5, z + 0.1)),
    ],
    gates: [block(1.45, 0, -2.8, 1.6, 2, -1.4), block(1.45, 0, 1.2, 1.6, 2, 2.6)],
  },
};

describe.each([
  ['the tube', trainOf(TUBE_TUNNEL), WAY_IN],
  [
    'a wide train',
    trainOf({ ...TUBE_TUNNEL, carriage: WIDE }),
    [...WAY_IN.slice(0, -2), [2.4, 1.9], [0, 1.9]] as const,
  ],
])('tubeGround of %s', (_, plan, wayIn) => {
  it('tubeGround_fromTheHall_leadsDownIntoTheTrain', () => {
    const way = walkOver(tubeGround(plan, { crowd: 0 }), FROM_THE_HALL, wayIn);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    const { eye } = way[way.length - 1];
    expect(eye.y).toBeCloseTo(UPRIGHT, 1);
    expect(eye.x).toBeLessThan(plan.aside + ABOARD);
  });

  it('tubeGround_outOfAnyDoor_leadsUpIntoTheHall', () => {
    for (const [from, to] of plan.doors) {
      const door = (from + to) / 2;
      const way = walkOver(tubeGround(plan, { crowd: 1 }), new THREE.Vector3(plan.aside, UPRIGHT, door), wayOut(door));
      for (const { off } of way) expect(off).toBeLessThan(CLOSE);
      expect(way[way.length - 1].eye.y).toBeCloseTo(HALL_LEVEL + UPRIGHT, 1);
    }
  });

  it('tubeGround_withTheDoorsShut_keepsOneInTheTrain', () => {
    const [{ eye }] = walkOver(tubeGround(plan, { crowd: 0, shut: true }), new THREE.Vector3(plan.aside, UPRIGHT, 0), [
      [PLATFORM.wall, 0],
    ]);
    expect(eye.x).toBeLessThan(PLATFORM.edge - 0.1);
  });

  it('tubeGround_onThePlatform_letsNobodyOntoTheTrack', () => {
    const past = plan.long / 2 + 1.5;
    const [{ eye }] = walkOver(tubeGround(plan, { crowd: 0 }), new THREE.Vector3(2, UPRIGHT, past), [[0, past]]);
    expect(eye.x).toBeGreaterThan(PLATFORM.edge - 0.1);
  });
});

it('tubeGround_withoutAHall_endsAtTheStreetDoors', () => {
  const start = new THREE.Vector3(ARCH - 1, HALL_LEVEL + UPRIGHT, 0);
  const [{ eye }] = walkOver(tubeGround(trainOf(TUBE_TUNNEL), { crowd: 1, hall: false }), start, [[ARCH + 1.5, 0]]);
  expect(eye.x).toBeLessThan(ARCH);
});

it('heightAt_fromThePlatformToTheHall_risesByTheWell', () => {
  expect(heightAt(PLATFORM.lobby)).toBeCloseTo(0, 5);
  expect(heightAt(ARCH)).toBeCloseTo(HALL_LEVEL, 5);
  const heights = [5, 7, 9, 11, 13].map(heightAt);
  expect(heights).toEqual([...heights].sort((a, b) => a - b));
});

it('doorNearest_alongTheCar_isTheOneBesideIt', () => {
  const plan = trainOf(TUBE_TUNNEL);
  expect([-9, -1, 0.4, 3].map((z) => doorNearest(plan, z))).toEqual([-4.2, 0, 0, 4.2]);
});

describe('onwardsFrom', () => {
  const way = [
    [6, 0],
    [10, 0],
    [10, 4],
  ] as const;

  it('onwardsFrom_onTheWay_looksAheadRoundTheCorner', () => {
    expect(onwardsFrom([9.5, 0], way, 1)).toEqual([10, 0.5]);
  });

  it('onwardsFrom_offTheWay_goesBackToItFirst', () => {
    const [x, z] = onwardsFrom([6.5, 2.5], way, 1) ?? [];
    expect(z).toBe(0);
    expect(x).toBeLessThan(7);
  });

  it('onwardsFrom_alongThePlatform_keepsClearOfItsBenches', () => {
    expect(onwardsFrom([4, 8], way)).toEqual([expect.closeTo(1.85), 8]);
    expect(onwardsFrom([1.9, 8], way)).toEqual([expect.closeTo(1.85), 0]);
  });

  it('onwardsFrom_atItsEnd_isDone', () => {
    expect(onwardsFrom([10, 3.95], way)).toBeNull();
  });
});
