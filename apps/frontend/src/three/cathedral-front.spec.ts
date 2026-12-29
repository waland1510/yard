// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { buildStPauls } from './st-pauls';

it('cathedral_repeatedPieces_areNeverTurnedInsideOut', () => {
  installMatchMedia(true);
  installFakeCanvas();
  const { group } = buildStPauls();
  const at = new THREE.Matrix4();
  const mirrored = new Set<string>();
  group.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || part.instanceMatrix.usage === THREE.DynamicDrawUsage) return;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, at);
      if (at.determinant() < 0) mirrored.add(part.name || part.geometry.type);
    }
  });
  expect([...mirrored]).toEqual([]);
});
