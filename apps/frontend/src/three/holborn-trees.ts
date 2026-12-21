import * as THREE from 'three';
import type { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';

// Bare plane trees silhouetted against the upper storeys. All forks and twigs
// use the same tapered segment, including the fine branches at the crown.
export function courtTrees({ block }: ReturnType<typeof landmarkDetails>) {
  const rng = makeRng(851);
  const wood = new THREE.MeshStandardMaterial({ color: 0x251820, roughness: 0.96 });
  const bark = new THREE.CylinderGeometry(0.75, 1, 1, 7);
  const leaf = new THREE.OctahedronGeometry();
  const canopy = [0x843219, 0x5d2718, 0x9e5018].map((color) => new THREE.MeshStandardMaterial({ color }));
  function branch(start: THREE.Vector3, yaw: number, lean: number, length: number, radius: number, order: number) {
    const end = new THREE.Vector3(Math.sin(lean) * Math.cos(yaw), Math.cos(lean), -Math.sin(lean) * Math.sin(yaw))
      .multiplyScalar(length)
      .add(start);
    const mid = start.clone().lerp(end, 0.5);
    block(wood, mid.x, mid.y, mid.z, radius, length + radius * 0.39, radius, yaw, bark, -lean);
    if (order === 0) {
      if (rng() > 0.56) {
        for (const mat of canopy) {
          for (let i = 0; i < 3; i++) {
            block(
              mat,
              end.x + rng() * 0.46 - 0.23,
              end.y + rng() * 0.4 - 0.2,
              end.z + rng() * 0.55 - 0.25,
              0.054,
              0.148,
              0.047,
              rng() * Math.PI,
              leaf,
              rng() * Math.PI
            );
          }
        }
      }
      return;
    }
    branch(end, yaw + rng() * 0.99 - 0.495, lean * 0.78 + rng() * 0.54 - 0.16, length * 0.75, radius * 0.69, order - 1);
    branch(
      end,
      yaw + (rng() > 0.5 ? 1 : -1) * (0.91 + rng() * 0.92),
      lean * 0.42 + rng() * 0.85 + 0.3,
      length * 0.69,
      radius * 0.56,
      order - 1
    );
  }
  for (const side of [-1, 1]) {
    const x = side * 10.04;
    block(wood, x, 1.84, -12.67, 0.51, 3.2, 0.51, 0, bark);
    for (let j = 0; j < 7; j++) {
      const yaw = j * 2.39;
      branch(new THREE.Vector3(x, 3.14, -12.67), yaw, 0.18 + j * 0.112, 2.33 + rng() * 0.71, 0.23 + rng() * 0.13, 6);
    }
  }
}
