import * as THREE from 'three';
import { landseerLion } from './landseer-lion';
import { clay, sculpt } from './sculpture';

const BALL = sculpt(clay([{ at: [0, 1, 0], size: [0.8, 0.8, 0.8] }], 0.1), {
  low: [-1, 0, -1],
  high: [1, 2, 1],
  cell: 0.13,
  colour: new THREE.Color(0xffffff),
  patina: new THREE.Color(0x000000),
});

function tears({ index, attributes: { position } }: THREE.BufferGeometry, foot: number): string[] {
  const sides = new Set<string>();
  for (let i = 0; i < (index?.count ?? 0); i += 3) {
    const corners = [0, 1, 2].map((k) => index?.getX(i + k) ?? 0);
    corners.forEach((from, k) => {
      const to = corners[(k + 1) % 3];
      if (Math.min(position.getY(from), position.getY(to)) > foot) sides.add(`${from}>${to}`);
    });
  }
  return [...sides].filter((side) => !sides.has(side.split('>').reverse().join('>')));
}

it('sculpt_ball_hasOneClosedSkin', () => {
  expect(tears(BALL, -1)).toEqual([]);
});

it.each([0.066, 0.13, 0.15])('landseerLion_facetsOf_%s_leaveNoHoleAboveThePlinth', (cell) => {
  expect(tears(landseerLion(cell), cell)).toEqual([]);
});

it('sculpt_ball_keepsItsSizeAndFacesOutwards', () => {
  const { position, normal } = BALL.attributes;
  const [at, facing] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i).sub(new THREE.Vector3(0, 1, 0));
    expect(Math.abs(at.length() - 0.8)).toBeLessThan(0.05);
    expect(at.normalize().dot(facing.fromBufferAttribute(normal, i))).toBeGreaterThan(0.9);
  }
});

it('landseerLion_copyMovedByOneStreet_leavesTheNextWhereItWas', () => {
  const before = landseerLion(0.15).attributes.position.array.slice();
  landseerLion(0.15).translate(0, 9, 0);
  expect(landseerLion(0.15).attributes.position.array).toEqual(before);
});

it('landseerLion_castTwice_isTheSameAndLiesOnItsPlinth', () => {
  const [first, second] = [landseerLion(0.15), landseerLion(0.15)];
  expect(first.attributes.position.array).toEqual(second.attributes.position.array);
  first.computeBoundingBox();
  const { min, max } = first.boundingBox ?? new THREE.Box3();
  expect(min.y).toBeGreaterThan(-0.2);
  expect(max.y).toBeGreaterThan(2.4);
  expect(max.z - min.z).toBeGreaterThan(5);
});
