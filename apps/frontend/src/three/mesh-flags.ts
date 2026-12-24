import * as THREE from 'three';

/** Anything that moves needs this, or the wet road's one still picture keeps a frozen ghost of it. */
export function markRestless(object: THREE.Object3D) {
  object.userData.restless = true;
}

export function isRestless(object: THREE.Object3D): boolean {
  if (object.userData.restless) return true;
  const drops = object instanceof THREE.Points || object instanceof THREE.LineSegments;
  if (drops && object.parent instanceof THREE.Scene) return true;
  return object instanceof THREE.InstancedMesh && object.instanceMatrix.usage === THREE.DynamicDrawUsage;
}
