import * as THREE from 'three';
import { HEART } from '../confections';
import type { Point } from '../street-kit';
import type { Stage } from '../world-set';

/** Hearts instead of smoke, in one drawing call. */
export function heartSmoke({ group, onTick }: Stage, pots: readonly Point[], each: number, rise: number, size: number) {
  const count = pots.length * each;
  const hearts = new THREE.InstancedMesh(
    HEART.clone(),
    new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0xff7fb5, emissiveIntensity: 0.25 }),
    count
  );
  hearts.name = 'heart-smoke';
  hearts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hearts.frustumCulled = false;
  const tones = [0xff8fc4, 0xffc4dd, 0xff5fa8].map((tone) => new THREE.Color(tone));
  for (let i = 0; i < count; i++) hearts.setColorAt(i, tones[i % 3]);
  group.add(hearts);
  const spot = new THREE.Object3D();
  onTick((t) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z] = pots[i % pots.length];
      const up = (t * 0.07 + i / count + 0.05) % 1;
      const grown = Math.min(1, up * 5) * Math.min(1, (1 - up) * 4);
      spot.position.set(x + Math.sin(t * 0.7 + i * 2.2) * 0.35 * up + up * 0.9, y + up * rise, z);
      spot.rotation.set(0, Math.sin(t * 0.8 + i) * 0.7, 0.2 * Math.sin(t * 0.9 + i * 1.7));
      spot.scale.setScalar(size * (0.5 + up * 0.8) * grown + 0.001);
      spot.updateMatrix();
      hearts.setMatrixAt(i, spot.matrix);
    }
    hearts.instanceMatrix.needsUpdate = true;
  });
}
