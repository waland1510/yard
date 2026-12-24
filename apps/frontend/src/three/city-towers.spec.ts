import * as THREE from 'three';
import { cityTowers, type Tower } from './city-towers';

const TOWERS: readonly Tower[] = [
  { x: -10, z: -60, size: [6, 30, 5], yaw: 0.2, tint: 0xffffff },
  { x: 12, z: -80, size: [8, 24, 5], yaw: 0, tint: 0x88aacc, slant: 4 },
];

it('cityTowers_severalTowers_shareOneDrawCall', () => {
  const mesh = cityTowers(TOWERS, new THREE.Texture());
  const { min, max } = new THREE.Box3().setFromObject(mesh);
  expect(min.y).toBeCloseTo(0);
  expect(max.y).toBeCloseTo(30);
  expect(mesh.geometry.attributes.position.count).toBe(48);
});

it('cityTowers_slantedRoof_risesToTheRight', () => {
  const { position } = cityTowers(TOWERS.slice(1), new THREE.Texture()).geometry.attributes;
  const heights = Array.from({ length: position.count }, (_, i) => [position.getX(i), position.getY(i)]);
  const top = (x: number) => Math.max(...heights.filter(([at]) => Math.abs(at - x) < 1e-3).map(([, y]) => y));
  expect(top(16) - top(8)).toBeCloseTo(4);
});

it('cityTowers_everyFront_hasOfficesOfOneSize', () => {
  const mesh = cityTowers(TOWERS, new THREE.Texture());
  const { position, uv, normal } = mesh.geometry.attributes;
  const storeys = TOWERS.map((_, tower) => {
    const corners = Array.from({ length: 24 }, (_, i) => tower * 24 + i).filter((i) => normal.getZ(i) > 0.9);
    const [ys, vs] = [corners.map((i) => position.getY(i)), corners.map((i) => uv.getY(i))];
    return (Math.max(...vs) - Math.min(...vs)) / (Math.max(...ys) - Math.min(...ys));
  });
  expect(storeys[0]).toBeCloseTo(storeys[1]);
});
