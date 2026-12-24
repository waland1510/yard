import * as THREE from 'three';
import { Oddments } from './street-oddments';

const shape = (vertices: number) => {
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(vertices * 3).fill(1), 3));
  }
  return geometry;
};
const red = new THREE.Color(1, 0, 0);
const blue = new THREE.Color(0, 0, 1);

function build() {
  const [cloth, hair] = [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()];
  const oddments = new Oddments([
    { geometry: shape(3), material: cloth, colours: [red, blue] },
    { geometry: shape(6), material: hair, colours: [red] },
    { geometry: shape(9), material: cloth, colours: [blue] },
  ]);
  return { oddments, cloth, hair };
}

it('oddments_threeShapesInTwoMaterials_needTwoMeshes', () => {
  const { oddments, cloth, hair } = build();
  expect(oddments.meshes.map(({ material }) => material)).toEqual([cloth, hair]);
  expect(oddments.meshes.map(({ geometry }) => geometry.getAttribute('position').count)).toEqual([15, 6]);
});

it('oddments_matrices_belongToTheSlotTheirVerticesRead', () => {
  const { oddments } = build();
  const slots = oddments.meshes.map(({ geometry }) => [...new Set(geometry.getAttribute('slot').array)]);
  expect(slots).toEqual([[0, 1, 2], [3]]);
  expect(oddments.matrices.map(({ length }) => length)).toEqual([32, 16, 16]);
  const firstSlot = oddments.matrices.map(({ byteOffset }) => byteOffset / 4 / 16);
  expect(firstSlot).toEqual([0, 3, 2]);
});

it('oddments_dispose_freesMeshesShadowAndMatrices', () => {
  const { oddments } = build();
  const freed = vi.fn();
  for (const { geometry, customDepthMaterial } of oddments.meshes) {
    geometry.addEventListener('dispose', freed);
    customDepthMaterial?.addEventListener('dispose', freed);
  }
  const texture = vi.spyOn(THREE.Texture.prototype, 'dispose');
  oddments.dispose();
  expect(freed).toHaveBeenCalledTimes(3);
  expect(texture).toHaveBeenCalledTimes(1);
  texture.mockRestore();
});
