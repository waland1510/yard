import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import { StreetKit } from '../street-kit';
import { heartCushion } from './hyde-park-loft';

const FLIGHTS = [
  { at: [-9, 24.5, -62], size: 6, tint: 0xffffff },
  { at: [12.5, 27, -84], size: 5.6, tint: 0xfff0d8 },
  { at: [2, 47, -122], size: 5.2, tint: 0xf4e6ff },
] as const;

/** Hearts full of hot air, over the bridge. */
export function heartBalloons(group: THREE.Group, fine: boolean) {
  const kit = new StreetKit(fine);
  const silk = heartCushion(fine ? 20 : 12, fine ? 3 : 2, fine ? 14 : 6, [0xff6fb0, 0xfff1e6, 0xff9ccb, 0xfff1e6]);
  kit.shape(silk, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  silk.dispose();
  kit.shape(CONE, 'solid', 0xffc84a, [0, -1.16, 0], [0.13, 0.16, 0.13]);
  for (let i = 0; i < 4; i++) {
    const [x, z] = [Math.cos(i * 1.571 + 0.78), Math.sin(i * 1.571 + 0.78)];
    kit.rod('solid', 0xfff4e6, [x * 0.1, -1.1, z * 0.1], [x * 0.14, -1.46, z * 0.14], 0.008);
  }
  kit.shape(DRUM, 'solid', 0xe0ab68, [0, -1.66, 0], [0.16, 0.2, 0.16]);
  kit.shape(DRUM, 'solid', 0xff5fa8, [0, -1.48, 0], [0.18, 0.045, 0.18]);
  for (const side of [-1, 1]) {
    kit.shape(CONE, 'solid', side > 0 ? 0xffd36e : 0x9fe0d6, [side * 0.06, -1.5, 0], [0.045, 0.13, 0.045]);
    kit.ball('solid', 0xf0c4a0, [side * 0.06, -1.35, 0], [0.032, 0.036, 0.032]);
    kit.rod('solid', 0xf0c4a0, [side * 0.09, -1.42, 0.01], [side * 0.17, -1.33, 0.01], 0.011);
  }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, fog: false });
  material.userData.surface = 'none';
  const balloons = new THREE.InstancedMesh(kit.layer('solid').geometry(), material, FLIGHTS.length);
  balloons.name = 'heart-balloons';
  balloons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  balloons.frustumCulled = false;
  FLIGHTS.forEach(({ tint }, i) => balloons.setColorAt(i, new THREE.Color(tint)));
  group.add(balloons);
  const balloon = new THREE.Object3D();
  return (t: number) => {
    FLIGHTS.forEach(({ at: [x, y, z], size }, i) => {
      balloon.position.set(x + 1.6 * Math.sin(t * 0.06 + i * 2), y + 0.7 * Math.sin(t * 0.17 + i * 1.7), z);
      balloon.rotation.set(0, 0.45 * Math.sin(t * 0.11 + i * 2.4), 0.03 * Math.sin(t * 0.4 + i));
      balloon.scale.setScalar(size);
      balloon.updateMatrix();
      balloons.setMatrixAt(i, balloon.matrix);
    });
    balloons.instanceMatrix.needsUpdate = true;
  };
}
