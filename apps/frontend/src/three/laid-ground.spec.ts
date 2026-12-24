import * as THREE from 'three';
import { GROUND_TILE } from './ground-surfaces';
import { laidGround } from './laid-ground';

const SQUARE = laidGround('paving', 'low', [
  { middle: [-20, 0.06, -8], width: 10, depth: 6 },
  { middle: [20, 0.07, -8], width: 10, depth: 6 },
]);

it('laidGround_twoPatches_faceUpInOneMesh', () => {
  const { position, normal } = SQUARE.geometry.attributes;
  expect(position.count).toBe(8);
  for (let i = 0; i < normal.count; i++) expect(normal.getY(i)).toBeCloseTo(1);
  SQUARE.geometry.computeBoundingBox();
  const { min, max } = SQUARE.geometry.boundingBox ?? new THREE.Box3();
  expect([min.x, max.x, min.z, max.z]).toEqual([-25, 25, -11, -5]);
});

it('laidGround_twoPatches_shareOneGridOfTiles', () => {
  const { position, uv } = SQUARE.geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    expect(uv.getX(i)).toBeCloseTo(position.getX(i) / GROUND_TILE.paving);
    expect(uv.getY(i)).toBeCloseTo(-position.getZ(i) / GROUND_TILE.paving);
  }
});
