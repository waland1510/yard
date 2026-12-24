import type * as THREE from 'three';
import { tideMark } from './tide-mark';

const straight = [
  [-10, -40],
  [10, -40],
] as const;
const corner = [
  [20, -30],
  [20, -20],
  [30, -20],
] as const;

it('tideMark_severalWalls_followsEachFootWithoutJoiningThem', () => {
  const { geometry } = tideMark([straight, corner], 0.05, 1.2);
  const { position, normal } = geometry.attributes;
  expect(geometry.index?.count).toBe(3 * 2 * 3);
  for (let i = 0; i < position.count; i++) {
    expect(position.getY(i)).toBeLessThanOrEqual(1.25 + 1e-6);
    expect(position.getY(i)).toBeGreaterThan(-0.05);
  }
  expect(normal.getZ(0)).toBeCloseTo(1);
  expect(normal.getX(4)).toBeCloseTo(-1);
});

it('tideMark_everyWall_wearsTheSamePicture', () => {
  const [a, b] = [tideMark([straight], 0, 1), tideMark([corner], 0, 1)].map(
    ({ material }) => material as THREE.MeshStandardMaterial
  );
  expect(a).not.toBe(b);
  expect(a.map).toBe(b.map);
  expect(a.transparent).toBe(true);
});
