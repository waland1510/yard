import * as THREE from 'three';
import { modelled } from '../modelled';
import type { Point } from '../street-kit';

const cork = () =>
  modelled((kit) => {
    kit.ball('solid', 0xe2553a, [0, 0, 0], [0.17, 0.13, 0.17]);
    kit.ball('solid', 0xf1ede4, [0, 0.07, 0], [0.12, 0.08, 0.12]);
  });

/** One drawing call. */
export function netFloats(group: THREE.Group, [x, y, z]: Point, radius: number, count: number) {
  const corks = new THREE.InstancedMesh(
    cork(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    count
  );
  corks.name = 'wharf-net-floats';
  corks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  corks.frustumCulled = false;
  group.add(corks);
  const one = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const turn = (i / count) * Math.PI * 2;
      const reach = radius * (1 + 0.04 * Math.sin(t * 0.5 + i * 1.3));
      one.position.set(
        x + Math.cos(turn) * reach,
        y + 0.035 * Math.sin(t * 1.5 + i * 0.9),
        z + Math.sin(turn) * reach * 0.86
      );
      one.rotation.set(0.2 * Math.sin(t * 1.3 + i * 2.1), i, 0.2 * Math.cos(t * 1.1 + i * 1.7));
      one.updateMatrix();
      corks.setMatrixAt(i, one.matrix);
    }
    corks.instanceMatrix.needsUpdate = true;
  };
}
