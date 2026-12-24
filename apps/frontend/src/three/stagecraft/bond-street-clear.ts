import * as THREE from 'three';

const wire = (x: number) => 8.36 + 0.505 * (1 - Math.cos(x * 0.55));

/** Takes the crystals down between the lamp posts, as far as `half` metres from the middle, and leaves the chains. */
export function withoutCrystals(london: THREE.Group, half: number) {
  const [place, nowhere, at] = [new THREE.Matrix4(), new THREE.Matrix4().makeScale(0, 0, 0), new THREE.Vector3()];
  for (const part of london.children) {
    if (!(part instanceof THREE.InstancedMesh)) continue;
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, place);
      at.setFromMatrixPosition(place);
      const crystal = Math.abs(at.x) < half && at.y > 5.2 && at.y < wire(at.x) && at.z < -10.1 && at.z > -13;
      if (crystal) part.setMatrixAt(i, nowhere);
    }
    part.instanceMatrix.needsUpdate = true;
  }
}
