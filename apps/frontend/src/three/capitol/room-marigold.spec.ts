// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { createMarigold } from '../panem-boat';
import type { Room } from '../vehicle-kit';
import { deckAt, GATE, WELL } from './room-marigold-plan';

const STANDING = 1.7;
const CLOSE = 0.2;
const DECK = deckAt(-3);
const PLANK = new THREE.Vector3(1.25, 1 + STANDING, -3.12);
const AFT = new THREE.Vector3(0.35, DECK + STANDING, -2.95);
const DOWN = [
  [0.34, -2.6],
  [0.34, -2.2],
  [-0.08, -1.85],
] as const;

beforeEach(() => {
  installFakeCanvas();
  installMatchMedia(false);
});

const roomOf = (fine: boolean): Room => {
  const { room } = createMarigold(7, fine);
  if (!room) throw new Error('no room');
  return room;
};
const shut = (room: Room): Room => ({ ...room, solids: [...room.solids, ...(room.gates ?? [])] });

describe.each([true, false])('the deck of the Marigold, fine: %s', (fine) => {
  it('marigold_overTheGangplank_leadsToTheBowAndBackAshore', () => {
    const ahead = [
      [0.35, -2.95],
      [1.05, -2.6],
      [1.06, -0.7],
      [0.4, 0.2],
      [0.36, 2.5],
    ] as const;
    const way = walkThrough(roomOf(fine), PLANK, [...ahead, ...[...ahead].reverse().slice(1), [1.25, -3.12]]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[0].eye.y - DECK).toBeCloseTo(STANDING, 1);
    expect(way[4].eye.y - deckAt(2.5)).toBeCloseTo(STANDING, 1);
    expect(way[4].eye.y).toBeGreaterThan(way[0].eye.y + 0.1);
  });

  it('marigold_roundTheWheelhouse_isAWayToo', () => {
    const way = walkThrough(roomOf(fine), AFT, [
      [-0.35, -2.68],
      [-1.05, -2.42],
      [-1.06, -0.8],
      [-0.9, 0.1],
      [0.2, 0.1],
    ]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
  });

  it('marigold_throughTheHalfDoor_leadsDownToTheSkipperAndUpAgain', () => {
    const way = walkThrough(roomOf(fine), AFT, [...DOWN, [0.34, -2.2], [0.34, -2.9]]);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    expect(way[2].eye.y - WELL.floor).toBeCloseTo(STANDING, 1);
    expect(way[4].eye.y - deckAt(-2.9)).toBeCloseTo(STANDING, 1);
  });

  it('marigold_onTheLocker_sitsDownBesideTheCat', () => {
    const [, , , sat] = walkThrough(roomOf(fine), AFT, [...DOWN, [-0.5, -1.62]]);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(sat.eye.y - WELL.floor).toBeLessThan(1.3);
  });

  it('marigold_onTheFirstClassBench_sitsDownAndLooksAhead', () => {
    const [, , , sat] = walkThrough(roomOf(fine), AFT, [
      [1.05, -2.6],
      [1.06, -0.7],
      [0.4, 0.2],
      [0.34, -0.4],
    ]);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(sat.eye.y - deckAt(-0.4)).toBeLessThan(1.3);
  });

  it.each([
    ['stern', [0.35, -2.95], [0.35, -4.6]],
    ['starboard rail', [1.06, -1.6], [2.4, -1.6]],
    ['port rail', [-1.05, -1.6], [-2.4, -1.6]],
    ['bow', [0.36, 2.5], [0.2, 4.4]],
  ] as const)('marigold_overThe_%s_nobodyFalls', (_, beside, beyond) => {
    const start = new THREE.Vector3(beside[0], deckAt(beside[1]) + STANDING, beside[1]);
    const [{ eye }] = walkThrough(roomOf(fine), start, [beyond]);
    expect(Math.abs(eye.x)).toBeLessThan(1.3);
    expect(eye.z).toBeGreaterThan(GATE.from);
    expect(eye.z).toBeLessThan(3);
    expect(eye.y).toBeGreaterThan(2.4);
  });

  it('marigold_withItsGateShut_keepsOneAboard', () => {
    const [{ eye }] = walkThrough(shut(roomOf(fine)), AFT, [[2, -3.1]]);
    expect(eye.x).toBeLessThan(1.1);
  });
});

it('marigold_whatStandsOnDeck_isInTheWay', () => {
  const start = new THREE.Vector3(0.4, deckAt(0.2) + STANDING, 0.2);
  for (const place of [
    [0.95, 0.95],
    [-0.2, 1.62],
    [0.85, 1.8],
  ] as const) {
    expect(walkThrough(roomOf(true), start, [place])[0].off, `${place}`).toBeGreaterThan(0.2);
  }
});

it('marigold_doors_swingTheGateAcrossTheGapAndBack', () => {
  const { group, room } = createMarigold(7);
  const reach = () => {
    group.updateMatrixWorld(true);
    const across = new THREE.Box3();
    group.traverse((part) => {
      if (part.position.z === GATE.from + 0.02) across.setFromObject(part, true);
    });
    return across.getSize(new THREE.Vector3());
  };
  expect(reach().x).toBeGreaterThan(0.8);
  room?.doors?.(0);
  expect(reach().z).toBeGreaterThan(0.8);
  expect(reach().x).toBeLessThan(0.2);
});
