// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { visit } from '../../test/room-visit';
import { isInside } from '../vehicle-kit';
import { timetable } from './room-station-hall';
import { createSubway } from './vehicle-subway';

const [FLOOR, UPRIGHT] = [0.2, 1.7];
const CLOSE = 0.2;
const indoors = (x: number, z: number) => new THREE.Vector3(x, FLOOR + UPRIGHT, z);

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});

describe.each([
  ['high', true],
  ['low', false],
] as const)('createSubway at %s quality', (_, fine) => {
  it('createSubway_fromThePavement_leadsThroughTheGatesToTheStairsAndOutAgain', () => {
    const places = [
      [0, 1.2],
      [-0.3, -0.6],
      [-0.9, -1.8],
      [-0.9, -3.8],
      [-0.9, -1.8],
      [0, -0.6],
      [0, 3],
    ] as const;
    const way = visit(createSubway(7, fine), new THREE.Vector3(0, UPRIGHT, 3), places);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[3].eye.y).toBeCloseTo(FLOOR + UPRIGHT, 1);
    expect(way[6].eye.y).toBeCloseTo(UPRIGHT, 1);
  });

  it('createSubway_behindTheGates_leadsRoundTheBarrierToTheElevator', () => {
    const way = visit(createSubway(7, fine), indoors(0.3, -1.6), [
      [0.3, -3.4],
      [1.7, -3.4],
      [1.8, -3.7],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
  });
});

it.each([
  ['the gate that rests', [1.3, -2], [1.3, -3.4]],
  ['the emergency exit', [2.3, -2.3], [2.3, -3.4]],
  ['the booth of the collector', [-2.1, -2.3], [-2.1, -3.4]],
  ['the barrier', [0.5, -3.4], [0.5, -5]],
  ['the way down, which one rides', [-0.9, -3.4], [-0.9, -5]],
  ['the wall beside the doors', [2.3, 1.3], [2.3, -1]],
] as const)('createSubway_against %s_letsNobodyThrough', (_, [x, z], to) => {
  const [start, end] = visit(createSubway(7), indoors(x, z), [[x, z], to]);
  expect(start.off).toBeLessThan(CLOSE);
  expect(end.off).toBeGreaterThan(0.4);
});

it('createSubway_onceSteppedInside_leavesOneWhereOneCanStand', () => {
  const station = createSubway(7);
  const spot = station.entrance?.inside(new THREE.Vector3()).at(-1);
  if (!spot) throw new Error('nowhere to stand');
  const [stood] = visit(station, spot, [[spot.x, spot.z]]);
  expect(stood.off).toBeLessThan(CLOSE);
  expect(stood.eye.y).toBeCloseTo(FLOOR + UPRIGHT, 1);
  expect(isInside(station, station.group.localToWorld(stood.eye.clone()))).toBe(true);
});

it('createSubway_bothTiers_blockTheSameSpots', () => {
  const solids = (fine: boolean) => createSubway(7, fine).entrance?.solids;
  expect(solids(true)).toEqual(solids(false));
});

describe('timetable', () => {
  const [OUTSIDE, STAIRS, BENCH] = [
    [0, 2],
    [-0.9, -3.8],
    [2, -1],
  ].map(([x, z]) => new THREE.Vector3(x, 1.9, z));

  it('timetable_whileNobodyIsAtTheStairs_keepsTheTrainWaiting', () => {
    const due = timetable();
    for (const [now, eye] of [
      [0, OUTSIDE],
      [60_000, BENCH],
    ] as const)
      expect(due(now, eye)).toBe(0);
  });

  it('timetable_onceSomebodyReachesTheStairs_leavesWithoutThem', () => {
    const due = timetable();
    due(1000, STAIRS);
    const [soon, later] = [due(3000, STAIRS), due(6000, STAIRS)];
    expect(soon).toBeGreaterThan(0);
    expect(later).toBeGreaterThan(soon ?? 0);
    due(9000, STAIRS);
    expect(due(30_000, STAIRS)).toBeNull();
  });

  it('timetable_onceTheyHaveGivenUp_bringsTheNextTrain', () => {
    const due = timetable();
    due(0, STAIRS);
    due(8000, STAIRS);
    due(20_000, BENCH);
    const coming = due(21_000, BENCH);
    expect(coming).toBeLessThan(0);
    due(27_000, BENCH);
    expect(due(28_000, BENCH)).toBe(0);
  });
});
