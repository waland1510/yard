import * as THREE from 'three';
import { walkThrough } from '../test/walk-through';
import { TUBE_CAR, TUBE_ROOM, tubeCarriage } from './room-tube';
import { TubeKit } from './tube-light';
import { block } from './vehicle-kit';

const [UPRIGHT, SEATED] = [1.7, 1.16];
const CLOSE = 0.2;
const AISLE = -0.08;
const eyes = (x: number, z: number) => new THREE.Vector3(x, UPRIGHT, z);
const shut = { ...TUBE_ROOM, solids: [...TUBE_ROOM.solids, ...(TUBE_ROOM.gates ?? [])] };

describe('TUBE_ROOM', () => {
  it('TUBE_ROOM_throughTheMiddleDoor_leadsFromOneEndToTheOtherAndOutAgain', () => {
    const way = walkThrough(TUBE_ROOM, eyes(1.05, 0), [
      [AISLE, 0],
      [AISLE, 5.1],
      [AISLE, 0],
      [AISLE, -5.1],
      [AISLE, 0],
      [1.05, 0],
    ]);
    for (const { off, eye } of way) {
      expect(off).toBeLessThan(CLOSE);
      expect(eye.y).toBeCloseTo(UPRIGHT, 1);
    }
  });

  it.each(TUBE_CAR.doors)('TUBE_ROOM_whileItsDoorsAreOpen_letsOneOutAt%s', (door) => {
    const [{ off }] = walkThrough(TUBE_ROOM, eyes(AISLE, door), [[1.1, door]]);
    expect(off).toBeLessThan(CLOSE);
  });

  it.each(TUBE_CAR.doors)('TUBE_ROOM_onceItsDoorsAreShut_keepsOneInAt%s', (door) => {
    for (const x of [1.2, -1.2]) {
      const [{ off, eye }] = walkThrough(shut, eyes(AISLE, door), [[x, door]]);
      expect(off).toBeGreaterThan(0.1);
      expect(Math.abs(eye.x)).toBeLessThan(TUBE_CAR.half - 0.1);
    }
  });

  it('TUBE_ROOM_onAFreeSeat_bringsTheEyesDown', () => {
    const free = (TUBE_ROOM.seats ?? []).flatMap(({ min, max }) => {
      const x = (min.x + max.x) / 2;
      const places: number[] = [];
      for (let z = min.z + 0.3; z < max.z - 0.25; z += 0.1)
        if (!TUBE_ROOM.solids.some((box) => box.distanceToPoint(new THREE.Vector3(x, 0.8, z)) < 0.2)) places.push(z);
      return places.slice(0, 1).map((z) => [x, z] as const);
    });
    expect(free.length).toBeGreaterThan(3);
    for (const [x, z] of free) {
      const [stood, sat, left] = walkThrough(shut, eyes(AISLE, z), [
        [AISLE, z],
        [x, z],
        [AISLE, z],
      ]);
      expect(stood.eye.y).toBeCloseTo(UPRIGHT, 1);
      expect(sat.off).toBeLessThan(CLOSE);
      expect(sat.eye.y).toBeCloseTo(SEATED, 1);
      expect(left.off).toBeLessThan(CLOSE);
    }
  });

  it.each([1, -1])('TUBE_ROOM_atTheEndOfTheCar_stopsOne', (end) => {
    const [{ eye }] = walkThrough(shut, eyes(AISLE, end * 5), [[AISLE, end * 6.4]]);
    expect(Math.abs(eye.z)).toBeLessThan(TUBE_CAR.end);
  });
});

describe('tubeCarriage', () => {
  it.each([
    [true, 43_000],
    [false, 21_000],
  ])('tubeCarriage_fine%s_staysWithinItsShapesAndItsRoom', (fine, most) => {
    const [inside, box] = [block(-1.32, -0.05, -TUBE_CAR.end - 0.1, 1.32, 2.42, TUBE_CAR.end + 0.1), new THREE.Box3()];
    let triangles = 0;
    for (const { build } of tubeCarriage.interior.parts) {
      const kit = new TubeKit(fine);
      build(kit, fine);
      for (const { index, attributes } of kit.geometries()) {
        const count = attributes.position?.count ?? 0;
        triangles += (index?.count ?? count) / 3;
        if (count === 0) continue;
        box.setFromBufferAttribute(attributes.position as THREE.BufferAttribute);
        expect(inside.containsBox(box)).toBe(true);
      }
    }
    expect(triangles).toBeGreaterThan(2_000);
    expect(triangles).toBeLessThan(most);
  });
});
