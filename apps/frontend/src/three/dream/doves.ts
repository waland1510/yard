import * as THREE from 'three';
import type { Grain } from '../figure-sculpt';
import { modelled } from '../modelled';
import type { Point, Shade } from '../street-kit';
import { SHAPES } from '../street-puppet-shapes';
import type { Stage } from '../world-set';

export type Perch = readonly [x: number, z: number, yaw: number];

const SIZE = 1.25;
const GROUND = 0.05;
const RED = 1.2;

function dove(grain: Grain, wings: Shade) {
  const [bird, wing] = [SHAPES.pigeon(grain), SHAPES.wing(grain)];
  const shape = modelled((kit) => {
    kit.shape(bird, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    for (const side of [-1, 1]) {
      const [at, size]: Point[] = [
        [side * 0.05, 0.126, 0.017],
        [side * 0.26, 0.87, 1.09],
      ];
      kit.shape(wing, 'solid', wings, at, size, [0, 0, -side * 1.25]);
    }
  });
  bird.dispose();
  wing.dispose();
  const { color } = shape.attributes;
  for (let i = 0; i < color.count; i++) {
    const tone = [color.getX(i), color.getY(i), color.getZ(i)] as const;
    if (tone[0] > RED) continue;
    const [r, g, b] = tone.map((value) => Math.min(1, 0.7 + 0.34 * value));
    color.setXYZ(i, r, g, b);
  }
  return shape;
}

export function doves({ group, fine, onTick }: Stage, perches: readonly Perch[], wings: Shade = 0xffffff) {
  const feathers = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
  const birds = new THREE.InstancedMesh(dove(fine ? 'near' : 'far', wings), feathers, perches.length);
  birds.name = 'doves';
  birds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  birds.frustumCulled = false;
  birds.castShadow = fine;
  group.add(birds);
  const bird = new THREE.Object3D();
  bird.rotation.order = 'YXZ';
  bird.scale.setScalar(SIZE);
  onTick((t) => {
    perches.forEach(([x, z, yaw], i) => {
      bird.position.set(x, GROUND, z);
      bird.rotation.set(
        0.75 * Math.max(0, Math.sin(t * 2.2 + i * 4.23)) ** 6,
        yaw + 0.3 * Math.sin(t * 0.4 + i * 2),
        0
      );
      bird.updateMatrix();
      birds.setMatrixAt(i, bird.matrix);
    });
    birds.instanceMatrix.needsUpdate = true;
  });
}
