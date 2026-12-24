import * as THREE from 'three';
import { easeSeam } from './fugitive-seams';

const REACH = 0.2;

function ball(x: number) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32));
  mesh.position.x = x;
  mesh.scale.set(1, 0.8, 1);
  return mesh;
}

const normalNear = (mesh: THREE.Mesh, spot: THREE.Vector3) => {
  mesh.updateMatrixWorld();
  const { position, normal } = mesh.geometry.attributes;
  const at = new THREE.Vector3();
  let [closest, found] = [Number.POSITIVE_INFINITY, 0];
  for (let i = 0; i < position.count; i++) {
    const gap = at.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).distanceTo(spot);
    if (gap < closest) [closest, found] = [gap, i];
  }
  const turn = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  return new THREE.Vector3().fromBufferAttribute(normal, found).applyMatrix3(turn).normalize();
};

it('easeSeam_whereTwoPiecesMeet_bothFaceTheSameWay', () => {
  const [left, right] = [ball(-0.5), ball(0.5)];
  const crease = new THREE.Vector3(0, 0, Math.sqrt(0.75));
  expect(normalNear(left, crease).angleTo(normalNear(right, crease))).toBeGreaterThan(0.9);
  easeSeam(left, right, REACH);
  expect(normalNear(left, crease).angleTo(normalNear(right, crease))).toBeLessThan(0.2);
});

it('easeSeam_awayFromTheSeam_leavesTheClothAlone', () => {
  const [left, right] = [ball(-0.5), ball(0.5)];
  const far = new THREE.Vector3(-1.5, 0, 0);
  const before = normalNear(left, far);
  easeSeam(left, right, REACH);
  expect(normalNear(left, far).angleTo(before)).toBeLessThan(1e-6);
});
