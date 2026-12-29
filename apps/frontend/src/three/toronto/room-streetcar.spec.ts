// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { visit } from '../../test/room-visit';
import type { VehicleHandle } from '../vehicle-kit';
import { ceilingAt, STREETCAR_ENTRANCE, STREETCAR_ROOM, streetcarInterior } from './room-streetcar';
import { createStreetcar } from './vehicle-streetcar';
import { CAR } from './vehicle-streetcar-shell';

const [FLOOR, AISLE, UPRIGHT] = [0.42, -0.17, 1.7];
const CLOSE = 0.2;
const [KERB, FAR] = [2.2, -2.2];
const outside = (x: number, z: number) => new THREE.Vector3(x, UPRIGHT, z);
const aboard = (z: number) => new THREE.Vector3(AISLE, FLOOR + UPRIGHT, z);

const within = (point: THREE.Vector3, boxes: readonly THREE.Box3[]) => boxes.some((box) => box.containsPoint(point));

describe('createStreetcar', () => {
  let car: VehicleHandle;
  beforeEach(() => {
    installFakeCanvas();
    installMatchMedia(false);
    car = createStreetcar(7);
  });

  it.each([
    ['FrontDoorAtTheKerb', KERB, 2.7],
    ['CentreDoorAtTheKerb', KERB, -0.1],
    ['FrontDoorInTheTraffic', FAR, 2.7],
    ['CentreDoorInTheTraffic', FAR, -0.1],
  ])('createStreetcar_byThe%s_letsOneInDownTheAisleAndOutAgain', (_, side, door) => {
    const places = [
      [side, door],
      [AISLE, door],
      [AISLE, -2.9],
      [AISLE, 2.8],
      [AISLE, door],
      [side, door],
    ] as const;
    const way = visit(car, outside(side * 1.6, door), places);
    for (const { off } of way) expect(off).toBeLessThan(CLOSE);
    for (const { eye } of way.slice(1, 5)) expect(eye.y).toBeCloseTo(FLOOR + UPRIGHT, 1);
    expect(way[5].eye.y).toBeCloseTo(UPRIGHT, 1);
  });

  it.each([
    ['Pair', 0.62, -2.1],
    ['Single', -0.84, -1.3],
    ['Bench', -0.8, 0.9],
    ['LastBench', 0.4, -3.72],
  ])('createStreetcar_ontoThe%s_sitsDown', (_, x, z) => {
    const places = [
      [AISLE, Math.max(z, -3)],
      [x, z],
    ] as const;
    const [stood, sat] = visit(car, aboard(-0.1), places);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(stood.eye.y - FLOOR).toBeGreaterThan(1.6);
    expect(sat.eye.y - FLOOR).toBeLessThan(1.3);
  });

  it('createStreetcar_towardsTheOperator_endsAtTheRail', () => {
    const [end] = visit(car, aboard(2.7), [[AISLE, 4]]);
    expect(end.eye.z).toBeLessThan(3.15);
  });

  it('createStreetcar_onTheWay_keepsOneInAtEveryDoor', () => {
    for (const side of [KERB, FAR])
      for (const door of [2.7, -0.1]) {
        const [end] = visit(car, aboard(door), [[side, door]], { shut: true });
        expect(Math.abs(end.eye.x)).toBeLessThan(0.78);
        expect(end.eye.y).toBeCloseTo(FLOOR + UPRIGHT, 1);
      }
  });

  it('createStreetcar_throughItsWalls_letsNobodyIn', () => {
    for (const z of [-3, 1.3]) {
      const [end] = visit(car, outside(KERB, z), [[0, z]]);
      expect(end.eye.x).toBeGreaterThan(1.2);
    }
  });

  it('createStreetcar_steppingIn_endsWhereOneCanStand', () => {
    for (const from of [outside(5, 3), outside(-4, -8), outside(0.2, -9)]) {
      const door = STREETCAR_ENTRANCE.way(from).at(-1) ?? from;
      expect(Math.abs(door.x)).toBeGreaterThan(1.7);
      const inside = STREETCAR_ENTRANCE.inside(from);
      const spot = inside[inside.length - 1];
      expect(STREETCAR_ROOM.bounds.containsPoint(spot)).toBe(true);
      expect(within(spot, [...STREETCAR_ROOM.solids, ...(STREETCAR_ROOM.seats ?? [])])).toBe(false);
      expect(Math.sign(inside[0].x)).toBe(Math.sign(door.x));
    }
  });
});

describe('streetcarInterior', () => {
  it('streetcarInterior_theCardsOfTheCove_hangUnderTheCeiling', () => {
    installFakeCanvas();
    const [top, foot, spot] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    let hung = 0;
    for (const card of streetcarInterior.parts.flatMap(({ prints }) => prints?.() ?? [])) {
      top.fromBufferAttribute(card.attributes.position, 0);
      foot.fromBufferAttribute(card.attributes.position, 2);
      if (top.y < CAR.eaves) continue;
      hung++;
      for (let i = 0; i <= 8; i++) {
        spot.lerpVectors(foot, top, i / 8);
        expect(ceilingAt(spot.x) - spot.y).toBeGreaterThan(0.004);
      }
    }
    expect(hung).toBeGreaterThan(6);
  });
});
