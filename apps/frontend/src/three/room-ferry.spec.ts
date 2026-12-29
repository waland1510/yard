// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { walkThrough } from '../test/walk-through';
import { deckAt } from './ferry-plan';
import { mergeStatic } from './merge-static';
import { FERRY_ROOM } from './room-ferry';
import { createFerry } from './vehicle-boats';
import type { Room } from './vehicle-kit';

type Place = readonly [x: number, z: number];

const UPRIGHT = 1.7;
const [DECK, SALOON, BRIDGE] = [0.92, 0.56, 1.2];
const CLOSE = 0.2;

const ABOARD = new THREE.Vector3(1.3, DECK + UPRIGHT, -3.1);
const DOWN: readonly Place[] = [
  [0.1, -3.1],
  [0.07, -2.7],
  [0.07, -1.9],
];
const UP: readonly Place[] = [
  [0, -0.4],
  [-0.44, -0.2],
  [-0.44, 0.95],
];
const FORWARD: readonly Place[] = [
  [-0.5, 1.48],
  [-1.08, 1.5],
  [-1.08, 2.3],
  [0, 3.2],
];

const UNDER_WAY: Room = { ...FERRY_ROOM, solids: [...FERRY_ROOM.solids, ...(FERRY_ROOM.gates ?? [])] };

beforeEach(() => installFakeCanvas());
afterEach(() => vi.restoreAllMocks());

describe('FERRY_ROOM', () => {
  it('ferryRoom_fromTheGangplankToTheBow_canBeWalkedBothWays', () => {
    const there = [...DOWN, ...UP, ...FORWARD];
    const way = walkThrough(FERRY_ROOM, ABOARD, [...there, ...[...there].reverse(), [1.3, -3.1]]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    const high = (step: number) => way[step].eye.y - UPRIGHT;
    expect(high(0)).toBeCloseTo(DECK, 1);
    expect(high(2)).toBeCloseTo(SALOON, 1);
    expect(high(5)).toBeCloseTo(BRIDGE, 1);
    expect(high(9)).toBeCloseTo(deckAt(3.2), 1);
    expect(way.at(-1)?.eye.y).toBeCloseTo(ABOARD.y, 1);
  });

  it.each([
    ['the port bench', [0.88, -1.05], SALOON],
    ['the starboard bench', [-0.88, -0.8], SALOON],
    ['the bench on deck', [-0.88, -3], DECK],
  ] as const)('ferryRoom_on_%s_sitsDown', (_, seat, floor) => {
    const before: readonly Place[] = floor === DECK ? [] : [...DOWN, [0, -0.9]];
    const sat = walkThrough(FERRY_ROOM, ABOARD, [...before, seat]).at(-1);
    expect(sat?.off).toBeLessThan(CLOSE);
    expect((sat?.eye.y ?? 0) - floor).toBeLessThan(1.3);
  });

  it('ferryRoom_onTheBenchAtTheBow_sitsDownWithAViewAhead', () => {
    const sat = walkThrough(FERRY_ROOM, ABOARD, [...DOWN, ...UP, ...FORWARD, [0, 2.4]]).at(-1);
    expect(sat?.off).toBeLessThan(CLOSE);
    expect((sat?.eye.y ?? 0) - deckAt(2.2)).toBeLessThan(1.3);
  });

  it('ferryRoom_whileItMoves_hasAShutGateAcrossTheGangway', () => {
    const [open] = walkThrough(FERRY_ROOM, ABOARD, [[1.9, -3.1]]);
    const [shut] = walkThrough(UNDER_WAY, new THREE.Vector3(0.8, ABOARD.y, -3.1), [[1.9, -3.1]]);
    expect(open.eye.x).toBeGreaterThan(1.4);
    expect(shut.eye.x).toBeLessThan(1.2);
  });

  it.each([
    ['the stern', [0, -3.2], [0, -7]],
    ['the starboard quarter', [-0.2, -2.8], [-4, -2.8]],
    ['the port side deck', [1, -2.75], [1.45, 0]],
    ['the starboard side deck', [-1, -2.75], [-1.45, 0]],
    ['the bow', [0, 3], [0, 7]],
    ['the port bow', [0.5, 3], [4, 3.6]],
    ['the starboard bow', [-0.5, 3], [-4, 3.6]],
    ['the port side of the wheelhouse', [1.1, 1.6], [1.4, -2]],
    ['the starboard side of the wheelhouse', [-1.1, 1.6], [-1.4, -2]],
  ] as const)('ferryRoom_whileItMoves_keepsOneAboardAt_%s', (_, [x, z], place) => {
    const start = new THREE.Vector3(x, deckAt(Math.max(1, z)) + UPRIGHT + 0.02, z);
    const [{ eye }] = walkThrough(UNDER_WAY, start, [place]);
    expect(eye.y).toBeGreaterThan(DECK + 1);
    expect(Math.abs(eye.x)).toBeLessThan(1.35);
    expect(eye.z).toBeGreaterThan(-3.7);
    expect(eye.z).toBeLessThan(3.8);
    if (Math.abs(place[1]) < 3) expect(Math.abs(eye.z - z)).toBeLessThan(0.7);
  });
});

describe('the gate of a ferry', () => {
  const leafOf = (group: THREE.Group) => {
    const made: THREE.Box3[] = [];
    group.updateMatrixWorld(true);
    group.traverse((part) => {
      if (part.name === 'ferry-gate') made.push(new THREE.Box3().setFromObject(part, true));
    });
    return made[0];
  };

  it.each([true, false])('ferryGate_shut_standsAcrossTheGangwayAndOpenOutOfTheWay (fine %s)', (fine) => {
    const ferry = createFerry(7, {}, fine);
    mergeStatic(ferry.group, (object) => object === ferry.hitMesh);
    const [gate] = ferry.room?.gates ?? [];
    ferry.group.updateMatrixWorld(true);
    const beside = new THREE.PerspectiveCamera();
    ferry.group.traverse((part) => {
      if (part instanceof THREE.LOD) part.update(beside);
    });
    const open = leafOf(ferry.group);
    ferry.room?.doors?.(0);
    const shut = leafOf(ferry.group);
    expect(shut.max.z - shut.min.z).toBeGreaterThan(1);
    expect(shut.intersectsBox(gate)).toBe(true);
    expect(open.max.z).toBeLessThan(gate.min.z + 0.15);
    ferry.room?.doors?.(1);
    expect(leafOf(ferry.group).max.z).toBeCloseTo(open.max.z);
  });
});
