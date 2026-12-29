import * as THREE from 'three';
import { isLine, sketched } from './goods-sketch';
import { lathed } from './lathe';

const size = (n: number) => new THREE.Vector3(n, n, n);
const trianglesOf = ({ index, attributes }: THREE.BufferGeometry) => (index ?? attributes.position).count / 3;
const boxOf = (geometry: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(positions(geometry));
const positions = ({ attributes }: THREE.BufferGeometry) => attributes.position as THREE.BufferAttribute;

const JAR = lathed(
  [
    [0.4, 0],
    [0.5, 0.1],
    [0.5, 0.7],
    [0.42, 0.8],
    [0.3, 0.82],
    [0.3, 0.95],
    [0, 1],
  ],
  18
);
const CUBE = new THREE.BoxGeometry();

it.each([0.1, 0.2, 0.3, 0.6])('sketched_aJarOf%dMetres_isLighterAndTakesTheSameRoom', (n) => {
  const rough = sketched(JAR, size(n), 13, false);
  expect(rough && trianglesOf(rough)).toBeLessThan(trianglesOf(JAR) / 2);
  const [from, to] = [boxOf(JAR), boxOf(rough ?? JAR)];
  for (const side of ['min', 'max'] as const)
    for (const axis of ['x', 'y', 'z'] as const) expect(to[side][axis]).toBeCloseTo(from[side][axis], 1);
});

it('sketched_furtherAway_isNoHeavier', () => {
  const costs = [5, 13, 20, 40].map((away) => {
    const rough = sketched(JAR, size(0.3), away, false);
    return rough ? trianglesOf(rough) : 0;
  });
  expect(costs).toEqual([...costs].sort((a, b) => b - a));
});

it('sketched_aCrumb_isLeftOut_butAFlameIsNot', () => {
  expect(sketched(JAR, size(0.03), 13, false)).toBeNull();
  expect(sketched(JAR, size(0.03), 13, true)).not.toBeNull();
});

it('sketched_aBox_staysAsItIs', () => {
  expect(sketched(CUBE, size(0.5), 13, false)).toBe(CUBE);
});

it('sketched_theSameShapeAgain_isShared', () => {
  expect(sketched(JAR, size(0.15), 13, false)).toBe(sketched(JAR, size(0.16), 14, false));
});

it('isLine_byItsMiddleMeasure_knowsAWireFromACard', () => {
  expect(isLine(1, 0.01, 0.01, 13)).toBe(true);
  expect(isLine(0.3, 0.2, 0.001, 13)).toBe(false);
  expect(isLine(1, 0.02, 0.02, 13)).toBe(false);
  expect(isLine(1, 0.02, 0.02, 30)).toBe(true);
});
