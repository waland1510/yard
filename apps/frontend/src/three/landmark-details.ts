import * as THREE from 'three';

// Collect static architectural details in one draw call per shape and finish.
export function landmarkDetails() {
  const cube = new THREE.BoxGeometry();
  const round = new THREE.CylinderGeometry(1, 1, 1, 24);
  const batches = new Map<THREE.BufferGeometry, Map<THREE.Material, THREE.Matrix4[]>>();
  const part = new THREE.Object3D();
  function block(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    geometry: THREE.BufferGeometry = cube,
    roll = 0
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(0, yaw, roll, 'YXZ');
    part.updateMatrix();
    let finishes = batches.get(geometry);
    if (!finishes) {
      finishes = new Map();
      batches.set(geometry, finishes);
    }
    const list = finishes.get(mat) ?? [];
    list.push(part.matrix.clone());
    finishes.set(mat, list);
  }

  function addTo(group: THREE.Group) {
    for (const [geometry, finishes] of batches) {
      for (const [mat, parts] of finishes) {
        const batch = new THREE.InstancedMesh(geometry, mat, parts.length);
        parts.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
        batch.receiveShadow = true;
        group.add(batch);
      }
    }
  }
  return { block, round, cube, addTo };
}
