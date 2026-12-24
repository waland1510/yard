import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import { coat, coats } from '../stagecraft/tower-bridge-craft';
import type { StreetKit } from '../street-kit';
import { RIVER_LEVEL } from '../tower-bridge-ships';
import { anyDoll, doll } from './tower-bridge-dolls';

const PLUME = 0xffffff;
const NECK = new THREE.CatmullRomCurve3(
  [
    [0, 0.6, 1.1],
    [0, 1.2, 1.75],
    [0, 1.95, 1.55],
    [0, 2.55, 1.32],
    [0, 2.95, 1.62],
    [0, 2.82, 1.98],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
);

function swan(kit: StreetKit) {
  kit.shape(new THREE.SphereGeometry(1, 16, 10), 'solid', PLUME, [0, 0.42, 0], [1.02, 0.66, 1.72]);
  const neck = new THREE.TubeGeometry(NECK, kit.fine ? 18 : 9, 0.19, kit.fine ? 9 : 6);
  kit.shape(neck, 'solid', PLUME, [0, 0, 0], [1, 1, 1]);
  neck.dispose();
  kit.ball('solid', PLUME, [0, 2.84, 1.98], [0.25, 0.24, 0.32]);
  kit.shape(CONE, 'solid', 0xff8f4d, [0, 2.78, 2.2], [0.12, 0.46, 0.09], [1.75, 0, 0]);
  kit.shape(DRUM, 'solid', 0xffc84a, [0, 3.03, 1.92], [0.16, 0.12, 0.16]);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    kit.shape(
      CONE,
      'solid',
      0xffc84a,
      [Math.sin(angle) * 0.14, 3.13, 1.92 + Math.cos(angle) * 0.14],
      [0.05, 0.14, 0.05]
    );
  }
  for (const side of [-1, 1]) {
    kit.ball('solid', 0x1c1418, [side * 0.21, 2.88, 2.12], [0.045, 0.06, 0.05]);
    for (let i = 0; i < 4; i++)
      kit.shape(
        new THREE.SphereGeometry(1, 8, 6),
        'solid',
        i % 2 ? 0xffe3ef : PLUME,
        [side * (0.98 + i * 0.03), 0.72 + i * 0.2, -0.1 - i * 0.24],
        [0.13, 0.36, 1.25 - i * 0.16],
        [-0.28 - i * 0.06, side * 0.12, side * 0.3]
      );
  }
  kit.shape(CONE, 'solid', PLUME, [0, 0.6, -1.4], [0.5, 1.15, 0.34], [-0.95, 0, 0]);
  kit.slab('solid', 0xff6fb0, [0, 0.98, -0.1], [1.4, 0.16, 0.9]);
  kit.slab('solid', 0xff6fb0, [0, 1.35, -0.6], [1.4, 0.8, 0.18], [-0.2, 0, 0]);
  for (const side of [-1, 1])
    doll(kit, [side * 0.34, 1.02, -0.25], {
      ...anyDoll(side + 2),
      seated: true,
      arms: side > 0 ? [0.4, 2.7] : [0.5, 0.4],
    });
}

export interface Glide {
  centre: readonly [x: number, z: number];
  reach: readonly [across: number, deep: number];
  speed: number;
  from: number;
}

export function swanBoats(group: THREE.Group, fine: boolean, glides: readonly Glide[]) {
  const { body, lamps } = coats(fine, swan);
  lamps.dispose();
  const flock = new THREE.InstancedMesh(body, coat(0.1, { roughness: 0.45, side: THREE.DoubleSide }), glides.length);
  flock.name = 'swan-boats';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  group.add(flock);
  const boat = new THREE.Object3D();
  return (t: number) => {
    glides.forEach(({ centre: [x, z], reach: [across, deep], speed, from }, i) => {
      const angle = from + t * speed;
      boat.position.set(
        x + Math.cos(angle) * across,
        RIVER_LEVEL + 0.06 * Math.sin(t * 1.5 + i),
        z + Math.sin(angle) * deep
      );
      const way = Math.atan2(-Math.sin(angle) * across, Math.cos(angle) * deep) + (speed < 0 ? Math.PI : 0);
      boat.rotation.set(0.04 * Math.sin(t * 1.9 + i), way, 0.04 * Math.sin(t * 1.4 + i * 2), 'YXZ');
      boat.scale.setScalar(1.15);
      boat.updateMatrix();
      flock.setMatrixAt(i, boat.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
}
