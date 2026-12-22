import type * as THREE from 'three';

/**
 * The contact-shadow pass draws everything as solid, which leaves a grey
 * box around each cut-out. It leaves out anything flagged as a line, and nothing else in the renderer
 * reads this flag.
 */
export function skipContactShadows(mesh: THREE.Mesh) {
  Object.assign(mesh, { isLine2: true });
}
