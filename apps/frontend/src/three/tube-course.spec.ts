import * as THREE from 'three';
import { walkOver } from '../test/walk-through';
import type { Carriage } from './interior';
import { HALL } from './station-hall';
import {
  ABOARD,
  ARCH,
  besideTheRail,
  doorNearest,
  heightAt,
  onwardsFrom,
  type Spot,
  tubeGround,
  WAY_IN,
  wayOut,
} from './tube-course';
import { PLATFORM } from './tube-platform';
import { WELL } from './tube-rig';
import { BELT_SPEED, beltAt } from './tube-shaft';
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

describe.each([
  ['in', WAY_IN, 1],
  ['out', wayOut(0), -1],
] as const)('the way %s', (_, way, against) => {
  const ground = tubeGround(trainOf(TUBE_TUNNEL), { crowd: 0 });
  const [FOOT, TOP] = [PLATFORM.lobby + 0.3, ARCH - 0.6];
  const from = [0, 0.25, 0.5, 0.75, 1].flatMap((share) =>
    [-0.95, -0.72, -0.5, -0.1, 0.1, 0.5, 0.72, 0.95].map((z): Spot => [FOOT + (TOP - FOOT) * share, z])
  );
  const free = from.filter(([x, z]) => ground.crowding(x, z, heightAt(x) + 0.02) === 0);

  it('besideTheRail_fromAnywhereOnTheEscalators_leadsPastItsRails', () => {
    expect(free.length).toBeGreaterThan(20);
    for (const start of free) {
      let at = start;
      let [deepest, steps] = [0, 0];
      const isThere = () => (against > 0 ? at[0] < FOOT - 0.2 : at[0] > TOP + 0.2);
      for (; steps < 900 && !isThere(); steps++) {
        const next = onwardsFrom(at, way);
        if (!next) break;
        const to = besideTheRail(at, next);
        const far = Math.hypot(to[0] - at[0], to[1] - at[1]);
        const step = Math.min(2.9, far * 5) / 60 / far;
        const belt = (beltAt(-at[1], at[0] - WELL.x) * BELT_SPEED) / 60;
        at = [at[0] + (to[0] - at[0]) * step + belt, at[1] + (to[1] - at[1]) * step];
        deepest = Math.max(deepest, ground.crowding(at[0], at[1], heightAt(at[0]) + 0.02));
      }
      expect({ start, there: isThere() }).toEqual({ start, there: true });
      expect(deepest).toBeLessThan(0.17);
    }
  });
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
