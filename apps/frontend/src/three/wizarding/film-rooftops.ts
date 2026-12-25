import * as THREE from 'three';
import type { CityStage } from '../city-look';
import { makeRng, pickFloat } from '../rng';

const SLATES = [0x34365a, 0x4a2f44, 0x2f4a52, 0x3e3a56] as const;

function gable() {
  const corners = [
    [-0.5, 0, 0.5],
    [0.5, 0, 0.5],
    [0.5, 0, -0.5],
    [-0.5, 0, -0.5],
    [-0.46, 1, 0],
    [0.46, 1, 0],
  ] as const;
  const faces: readonly (readonly [readonly number[], number])[] = [
    [[0, 1, 5, 0, 5, 4], 1.15],
    [[2, 3, 4, 2, 4, 5], 0.62],
    [[1, 2, 5], 0.85],
    [[3, 0, 4], 0.5],
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      faces.flatMap(([face]) => face.flatMap((i) => [...corners[i]])),
      3
    )
  );
  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      faces.flatMap(([face, light]) => face.flatMap(() => [light, light, light])),
      3
    )
  );
  return geometry;
}

/** The plain city is made of flat-topped boxes. A steep roof on each turns it into this town. */
export function raiseRooftops({ group }: CityStage) {
  const blocks: THREE.InstancedMesh[] = [];
  group.traverse((part) => {
    if (part instanceof THREE.InstancedMesh && part.geometry instanceof THREE.BoxGeometry) blocks.push(part);
  });
  const rng = makeRng(0x2f);
  const [at, turn, size, tint] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Color()];
  const [stood, pose] = [new THREE.Matrix4(), new THREE.Object3D()];
  const roofs = new THREE.InstancedMesh(
    gable(),
    new THREE.MeshBasicMaterial({ vertexColors: true }),
    blocks.reduce((sum, { count }) => sum + count, 0)
  );
  let next = 0;
  for (const block of blocks) {
    for (let i = 0; i < block.count; i++) {
      block.getMatrixAt(i, stood);
      stood.decompose(at, turn, size);
      const across = rng() < 0.5;
      pose.position.set(at.x, at.y + size.y / 2 - 0.02, at.z);
      pose.rotation.set(0, across ? Math.PI / 2 : 0, 0);
      pose.scale.set((across ? size.z : size.x) * 1.12, pickFloat(rng, 0.55, 0.95), (across ? size.x : size.z) * 1.16);
      pose.updateMatrix();
      roofs.setMatrixAt(next, pose.matrix);
      roofs.setColorAt(
        next,
        tint.setHex(SLATES[Math.floor(rng() * SLATES.length)]).multiplyScalar(pickFloat(rng, 0.75, 1.2))
      );
      next++;
    }
  }
  roofs.name = 'rooftops';
  roofs.frustumCulled = false;
  group.add(roofs);
}
