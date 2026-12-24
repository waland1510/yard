import * as THREE from 'three';
import { smooth } from './figure-sculpt';

interface Piece {
  at: THREE.Vector3[];
  way: THREE.Vector3[];
  toLocal: THREE.Matrix4;
  normals: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
}

function piece(mesh: THREE.Mesh): Piece {
  mesh.updateWorldMatrix(true, false);
  const spots = mesh.geometry.getAttribute('position');
  const normals = mesh.geometry.getAttribute('normal');
  const turn = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const read = (source: Piece['normals'], i: number) => new THREE.Vector3().fromBufferAttribute(source, i);
  return {
    at: Array.from({ length: spots.count }, (_, i) => read(spots, i).applyMatrix4(mesh.matrixWorld)),
    way: Array.from({ length: spots.count }, (_, i) => read(normals, i).applyMatrix3(turn).normalize()),
    toLocal: mesh.matrixWorld.clone().transpose(),
    normals,
  };
}

function lean(from: Piece, to: Piece, reach: number) {
  const box = new THREE.Box3().setFromPoints(from.at).expandByScalar(reach);
  const near = to.at.flatMap((spot, i) => (box.containsPoint(spot) ? [i] : []));
  return from.at.map((spot, i) => {
    let closest = reach * reach;
    let met = -1;
    for (const j of near) {
      const gap = spot.distanceToSquared(to.at[j]);
      if (gap < closest) [closest, met] = [gap, j];
    }
    const way = from.way[i].clone();
    return met < 0 ? way : way.addScaledVector(to.way[met], smooth(reach, 0, Math.sqrt(closest))).normalize();
  });
}

export function easeSeam(a: THREE.Mesh, b: THREE.Mesh, reach: number) {
  const [first, second] = [piece(a), piece(b)];
  const eased = [lean(first, second, reach), lean(second, first, reach)];
  for (const [k, { normals, toLocal }] of [first, second].entries()) {
    const turn = new THREE.Matrix3().setFromMatrix4(toLocal);
    eased[k].forEach((way, i) => {
      way.applyMatrix3(turn).normalize();
      normals.setXYZ(i, way.x, way.y, way.z);
    });
  }
}
