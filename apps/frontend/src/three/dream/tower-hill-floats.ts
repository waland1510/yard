import * as THREE from 'three';
import { CONE, DISC } from '../front-shapes';
import { coat, coats } from '../stagecraft/tower-bridge-craft';
import type { StreetKit } from '../street-kit';
import { anyDoll, doll } from './tower-bridge-dolls';

const RING = new THREE.TorusGeometry(0.86, 0.36, 10, 26).rotateX(Math.PI / 2);
const NECK = new THREE.CatmullRomCurve3(
  [
    [0, 0.35, 0.95],
    [0, 1, 1.3],
    [0, 1.7, 1.02],
    [0, 2.15, 1.12],
    [0, 2.2, 1.45],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
);

function flamingo(kit: StreetKit) {
  const [pink, deep] = [0xff6fb0, 0xf0388c];
  kit.shape(RING, 'solid', pink, [0, 0.2, 0], [1, 1, 1.12]);
  const neck = new THREE.TubeGeometry(NECK, kit.fine ? 16 : 8, 0.19, kit.fine ? 10 : 6);
  kit.shape(neck, 'solid', pink, [0, 0, 0], [1, 1, 1]);
  neck.dispose();
  kit.ball('solid', pink, [0, 2.17, 1.46], [0.26, 0.25, 0.3]);
  kit.shape(CONE, 'solid', 0xffffff, [0, 2.1, 1.66], [0.13, 0.3, 0.12], [1.9, 0, 0]);
  kit.shape(CONE, 'solid', 0x2a1a22, [0, 2.02, 1.86], [0.09, 0.26, 0.08], [2.5, 0, 0]);
  for (const side of [-1, 1]) {
    kit.ball('solid', 0xffffff, [side * 0.21, 2.24, 1.56], [0.07, 0.08, 0.07]);
    kit.ball('solid', 0x1c1418, [side * 0.25, 2.24, 1.59], [0.04, 0.05, 0.04]);
    for (let i = 0; i < 3; i++)
      kit.ball(
        'solid',
        i % 2 ? pink : deep,
        [side * (1.14 - i * 0.03), 0.5 + i * 0.13, -0.16 - i * 0.2],
        [0.14, 0.24, 0.52 - i * 0.1]
      );
  }
  kit.shape(CONE, 'solid', deep, [0, 0.35, -1.12], [0.3, 0.75, 0.2], [-0.9, 0, 0]);
  kit.shape(DISC, 'solid', 0xffd9e8, [0, 0.24, 0], [0.66, 0.72, 1], [-Math.PI / 2, 0, 0]);
  doll(kit, [0, 0.3, -0.42], { ...anyDoll(1), seated: true, arms: [2.4, 0.9] });
}

/** Metres across, and metres back from the player. */
export type Mooring = readonly [x: number, z: number, turn: number];

export function flamingoFloats(group: THREE.Group, fine: boolean, moorings: readonly Mooring[]) {
  const { body, lamps } = coats(fine, flamingo);
  lamps.dispose();
  const flock = new THREE.InstancedMesh(body, coat(0.1, { roughness: 0.32, side: THREE.DoubleSide }), moorings.length);
  flock.name = 'flamingo-floats';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  group.add(flock);
  const float = new THREE.Object3D();
  return (t: number) => {
    moorings.forEach(([x, z, turn], i) => {
      const drift = t * 0.16 + i * 2.1;
      float.position.set(
        x + Math.sin(drift) * 0.9,
        0.03 + Math.sin(t * 1.3 + i) * 0.05,
        z + Math.cos(drift * 0.8) * 0.5
      );
      float.rotation.set(
        Math.sin(t * 1.1 + i) * 0.04,
        turn + Math.sin(drift * 0.7) * 0.6,
        Math.sin(t * 0.9 + i) * 0.05,
        'YXZ'
      );
      float.updateMatrix();
      flock.setMatrixAt(i, float.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
}
