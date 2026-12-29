// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { walkThrough } from '../../test/walk-through';
import { createDreamSlide } from '../dream-slide';
import { createRoomFooting } from '../room-footing';
import { FLOOR, MAT, PODIUM, SLIDE_ENTRANCE, SLIDE_ROOM } from './room-slide-plan';

const GATE = new THREE.Vector3(0, 1.8, 0.1);
const CLOSE = 0.2;
const DOOR = [0, -0.6] as const;
const INSIDE = [0, -2.1] as const;

describe('SLIDE_ROOM', () => {
  it('solids_throughTheDoor_leadToTheEdgeOfTheSlideAndOutAgain', () => {
    const [door, inside, edge, again, out] = walkThrough(SLIDE_ROOM, GATE, [DOOR, INSIDE, [0, -2.8], INSIDE, DOOR]);
    for (const { off } of [door, inside, edge, again, out]) expect(off).toBeLessThan(CLOSE);
    expect(inside.eye.y).toBeCloseTo(FLOOR + 1.7, 1);
    expect(edge.eye.y).toBeCloseTo(PODIUM.top + 1.7, 1);
  });

  it('solids_fromTheDoorToTheMat_letOneStandOnIt', () => {
    const [, mat] = walkThrough(SLIDE_ROOM, GATE, [
      [0.5, 0.1],
      [MAT.x, MAT.z],
    ]);
    expect(mat.off).toBeLessThan(CLOSE);
    expect(mat.eye.y).toBeCloseTo(MAT.top + 1.7, 1);
  });

  it('solids_ofTheQueue_letOnePastItToTheBackOfTheYard', () => {
    const places = [
      [-1.42, 0.24],
      [-1.42, -0.5],
      [-2.24, -0.72],
      [-2.24, -3.5],
    ] as const;
    for (const { off } of walkThrough(SLIDE_ROOM, GATE, places)) expect(off).toBeLessThan(CLOSE);
  });

  it.each([
    ['wall of the tower', [-1.6, -2.2]],
    ['mats', [-1, -2.02]],
    ['doll', [0.95, -2.02]],
    ['wall round the slide', [0, -3.6]],
  ] as const)('solids_fromInsideIntoThe_%s_stopOne', (_, into) => {
    const [, , tried] = walkThrough(SLIDE_ROOM, GATE, [DOOR, INSIDE, into]);
    expect(tried.off).toBeGreaterThan(0.3);
  });

  it.each([
    ['rope', [-1.2, -0.5], [-0.3, -0.5]],
    ['tower', [0.7, -2.4], [0.7, 0]],
    ['trough', [1.56, -1.6], [1.56, -0.3]],
  ] as const)('solids_fromTheYardIntoThe_%s_stopOne', (_, into, from) => {
    const [, tried] = walkThrough(SLIDE_ROOM, GATE, [from, into]);
    expect(tried.off).toBeGreaterThan(0.3);
  });
});

it('solids_ofTheSlide_areNotClimbedFromTheMat', () => {
  const places = [
    [0.5, 0.1],
    [MAT.x, MAT.z],
    [MAT.x, -1.6],
    [1.4, -3.1],
  ] as const;
  for (const { eye } of walkThrough(SLIDE_ROOM, GATE, places)) expect(eye.y).toBeLessThan(MAT.top + 1.75);
});

describe('SLIDE_ENTRANCE', () => {
  it.each([
    [0.3, 4],
    [-4, 1.5],
    [3.4, 0.6],
    [1.56, -0.3],
  ])('way_from_%d_%d_endsAtTheOpenDoor', (x, z) => {
    const way = SLIDE_ENTRANCE.way(new THREE.Vector3(x, 1.8, z));
    const [ahead] = way.slice(-1);
    expect(Math.abs(ahead.x)).toBeLessThan(0.1);
    expect(ahead.z).toBeLessThan(0);
    for (const { x: aside } of way) expect(Math.abs(aside)).toBeLessThan(0.6);
  });

  it('inside_allTheWay_hasAFloorToStandOn', () => {
    const footing = createRoomFooting(SLIDE_ROOM.solids);
    for (const { x, y, z } of SLIDE_ENTRANCE.inside(GATE)) expect(footing.floorAt(x, z, y - 1.7)).toBeCloseTo(y - 1.7);
  });
});

it('createDreamSlide_onEitherTier_canBeWalkedIntoAndTakesOneDownItself', () => {
  installFakeCanvas();
  for (const fine of [true, false]) {
    const { entrance, room, travel } = createDreamSlide(9, fine);
    expect([entrance, room]).toEqual([SLIDE_ENTRANCE, SLIDE_ROOM]);
    expect(travel).toBeTypeOf('function');
  }
});
