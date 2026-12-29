// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../../test/fake-canvas';
import { installMatchMedia } from '../../test/match-media';
import { walkThrough } from '../../test/walk-through';
import { TubeKit } from '../tube-light';
import { block } from '../vehicle-kit';
import { LOCALS } from './room-company';
import { dots } from './room-dots';
import { subwayCarriage } from './room-subway';
import { CAR, SUBWAY_ROOM } from './room-subway-plan';
import { createSubway, ON_THE_PLATFORM } from './vehicle-subway';

const [UPRIGHT, SEATED] = [1.7, 1.16];
const CLOSE = 0.2;
const eyes = (x: number, z: number) => new THREE.Vector3(x, UPRIGHT, z);
const shut = { ...SUBWAY_ROOM, solids: [...SUBWAY_ROOM.solids, ...(SUBWAY_ROOM.gates ?? [])] };

describe('SUBWAY_ROOM', () => {
  it('SUBWAY_ROOM_throughTheMiddleDoor_leadsFromOneEndToTheOtherAndOutAgain', () => {
    const way = walkThrough(SUBWAY_ROOM, eyes(1.05, 0), [
      [0.1, 0],
      [0.1, 5.1],
      [0.1, 0],
      [0.1, -5.1],
      [0.1, 0],
      [1.05, 0],
    ]);
    for (const { off, eye } of way) {
      expect(off).toBeLessThan(CLOSE);
      expect(eye.y).toBeCloseTo(UPRIGHT, 1);
    }
  });

  it.each(CAR.doors)('SUBWAY_ROOM_whileItsDoorsAreOpen_letsOneOutAt%s', (door) => {
    const way = walkThrough(SUBWAY_ROOM, eyes(0.1, door), [[1.1, door]]);
    expect(way[0].off).toBeLessThan(CLOSE);
  });

  it.each(CAR.doors)('SUBWAY_ROOM_onceItsDoorsAreShut_keepsOneInAt%s', (door) => {
    for (const x of [1.2, -1.2]) {
      const [{ off, eye }] = walkThrough(shut, eyes(0.1, door), [[x, door]]);
      expect(off).toBeGreaterThan(0.1);
      expect(Math.abs(eye.x)).toBeLessThan(CAR.half - 0.1);
    }
  });

  it.each([
    ['the long bench', [0.1, 2.1], [0.84, 2.1]],
    ['a seat that looks ahead', [0.1, 2.5], [-0.7, 2.5]],
    ['a seat that looks back', [0.1, -1.6], [-0.7, -1.6]],
    ['the seat at the end', [0.1, 5.2], [0.84, 5.2]],
  ] as const)('SUBWAY_ROOM_on %s_bringsTheEyesDown', (_, [x, z], seat) => {
    const [stood, sat, left] = walkThrough(shut, eyes(x, z), [[x, z], seat, [x, z]]);
    expect(stood.eye.y).toBeCloseTo(UPRIGHT, 1);
    expect(sat.off).toBeLessThan(CLOSE);
    expect(sat.eye.y).toBeCloseTo(SEATED, 1);
    expect(left.off).toBeLessThan(CLOSE);
    expect(left.eye.y).toBeCloseTo(UPRIGHT, 1);
  });

  it.each([
    ['the raccoon', [0.1, 3.2], [-0.88, 3.2]],
    ['the end of the car', [0.1, 5], [0.1, 6.4]],
    ['the guard', [0.1, -5.2], [1, -5.2]],
  ] as const)('SUBWAY_ROOM_against %s_stopsOne', (_, [x, z], to) => {
    const [end] = walkThrough(shut, eyes(x, z), [to]);
    expect(end.off).toBeGreaterThan(0.3);
  });
});

describe('subwayCarriage', () => {
  it('subwayCarriage_atThePlatform_leavesOthersBehindThanItCarries', () => {
    const carried = new Set(LOCALS.map(({ coat }) => coat));
    expect(ON_THE_PLATFORM).toHaveLength(5);
    expect(ON_THE_PLATFORM.filter(({ coat }) => carried.has(coat))).toEqual([]);
  });

  it.each([
    [true, 38_000],
    [false, 16_000],
  ])('subwayCarriage_fine%s_staysWithinItsShapesAndItsRoom', (fine, most) => {
    const [inside, box] = [block(-1.32, -0.05, -CAR.end - 0.1, 1.32, 2.42, CAR.end + 0.1), new THREE.Box3()];
    let triangles = 0;
    for (const { build } of subwayCarriage.interior.parts) {
      const kit = new TubeKit(fine);
      build(kit, fine);
      for (const shape of kit.geometries()) {
        const { index, attributes } = shape;
        triangles += (index?.count ?? attributes.position?.count ?? 0) / 3;
        if (attributes.position?.count)
          expect(inside.containsBox(box.setFromBufferAttribute(attributes.position as THREE.BufferAttribute))).toBe(
            true
          );
      }
    }
    expect(triangles).toBeLessThan(most);
  });

  it('subwayCarriage_ofAStation_runsInItsTunnel', () => {
    installFakeCanvas();
    installMatchMedia(false);
    for (const fine of [true, false]) expect(createSubway(7, fine).tunnelStyle?.carriage).toBe(subwayCarriage);
  });
});

describe('dots', () => {
  it('dots_ofTwoLetters_lightsTheirLampsInAMiddledRow', () => {
    const made = dots('T:');
    expect(made.attributes.position.count).toBe((11 + 2) * 4);
    made.computeBoundingBox();
    const { min, max } = made.boundingBox ?? new THREE.Box3();
    expect(min.y).toBeCloseTo(-max.y, 5);
  });

  it('dots_ofALetterWithoutLamps_saysSo', () => {
    expect(() => dots('Q')).toThrow('No lamps for "Q"');
  });
});
