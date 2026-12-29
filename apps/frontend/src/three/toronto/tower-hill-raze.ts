import * as THREE from 'three';
import { isAlive } from '../repaint';
import { WindowKeeper } from '../window-keeper';

/** Says of a piece, by its middle in the frame of the set, whether it has to go. */
type Doomed = (middle: THREE.Vector3, name: string) => boolean;

const GONE = new THREE.Matrix4().makeScale(0, 0, 0);

/** Clears London's masonry in place, triangle by triangle, and drops the meshes that nothing is left of. */
export function raze(london: THREE.Group, doomed: Doomed) {
  london.updateMatrixWorld(true);
  const home = london.matrixWorld.clone().invert();
  const [place, own, middle, corner] = [
    new THREE.Matrix4(),
    new THREE.Matrix4(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  const empty: THREE.Object3D[] = [];
  london.traverse((mesh) => {
    if (mesh instanceof WindowKeeper) {
      place.multiplyMatrices(home, mesh.matrixWorld);
      mesh.forget((sill) => doomed(sill.applyMatrix4(place), mesh.parent?.name ?? ''));
    }
    if (!(mesh instanceof THREE.Mesh) || Array.isArray(mesh.material) || isAlive(mesh)) return;
    place.multiplyMatrices(home, mesh.matrixWorld);
    let left = 0;
    if (mesh instanceof THREE.InstancedMesh) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, own);
        if (doomed(middle.setFromMatrixPosition(own).applyMatrix4(place), mesh.name)) mesh.setMatrixAt(i, GONE);
        else left++;
      }
    } else {
      const { geometry }: { geometry: THREE.BufferGeometry } = mesh;
      const { index, attributes } = geometry;
      const count = index?.count ?? attributes.position.count;
      const kept: number[] = [];
      for (let i = 0; i < count; i += 3) {
        const corners = [0, 1, 2].map((k) => index?.getX(i + k) ?? i + k);
        middle.set(0, 0, 0);
        for (const at of corners) middle.add(corner.fromBufferAttribute(attributes.position, at));
        if (!doomed(middle.divideScalar(3).applyMatrix4(place), mesh.name)) kept.push(...corners);
      }
      left = kept.length;
      if (left === count) return;
      const fresh = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(attributes)) fresh.setAttribute(name, attribute);
      mesh.geometry = fresh.setIndex(kept);
    }
    if (left === 0) empty.push(mesh);
  });
  for (const mesh of empty) mesh.removeFromParent();
}
