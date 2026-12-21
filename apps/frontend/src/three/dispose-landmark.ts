import * as THREE from 'three';

// Geometry and materials can be shared across a landmark's batches. Only the
// supplied textures are locally owned. Cached paving and grass survive visits.
export function disposeLandmark(group: THREE.Group, textures: readonly THREE.Texture[]) {
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  group.traverse((child) => {
    if (child instanceof THREE.InstancedMesh) child.dispose();
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
      resources.add(child.geometry);
      if (Array.isArray(child.material)) {
        for (const material of child.material) resources.add(material);
      } else {
        resources.add(child.material);
      }
    }
  });
  for (const resource of resources) resource.dispose();
  for (const texture of textures) texture.dispose();
}
