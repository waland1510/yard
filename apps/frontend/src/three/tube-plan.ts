import * as THREE from 'three';

/** In metres; `platform` and `stop` count from where the doors shut. */
export interface TubePlan {
  platform: number;
  stop: number;
  signs: number;
  wall: number;
}

export interface TubeStage {
  group: THREE.Group;
  /** `eye` in the group's own space, `rush` in metres per exposure. */
  see: (eye: THREE.Vector3, rush: number) => void;
}

/**
 * Everything down here is unlit: a lamp changes the scene's number of lights, and every material in the street
 * above would be compiled again in the first frames of the ride.
 */
export function unlit(options: THREE.MeshBasicMaterialParameters, brightness = 1) {
  const material = new THREE.MeshBasicMaterial(options);
  material.color.multiplyScalar(brightness);
  return material;
}
