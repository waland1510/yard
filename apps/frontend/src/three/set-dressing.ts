import * as THREE from 'three';
import { leafMaterial } from './foliage';
import { paintedParts } from './painted-parts';
import { ironMaterial } from './street-furniture';
import type { Layer, StreetKit } from './street-kit';

const finishOf = (layer: Layer): THREE.Material => {
  if (layer === 'leaf') return leafMaterial({ value: 0 });
  if (layer === 'iron') return ironMaterial();
  if (layer === 'glow') return new THREE.MeshBasicMaterial({ vertexColors: true });
  return paintedParts(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));
};

export function raiseDressing(kit: StreetKit, group: THREE.Group): void {
  for (const [layer, batch] of kit.layers) {
    const mesh = new THREE.Mesh(batch.geometry(), finishOf(layer));
    mesh.material.userData.surface = 'none';
    mesh.receiveShadow = layer !== 'glow';
    group.add(mesh);
  }
}
