import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface Pile {
  material: THREE.Material;
  geometries: THREE.BufferGeometry[];
  castShadow: boolean;
  receiveShadow: boolean;
  renderOrder: number;
}

const JOINED = [
  ['position', 3],
  ['normal', 3],
  ['uv', 2],
  ['color', 3],
] as const;

const isPlain = ({ attributes }: THREE.BufferGeometry) =>
  Object.keys(attributes).every((name) => JOINED.some(([joined]) => joined === name));

function piece(
  mesh: THREE.Mesh,
  matrix: THREE.Matrix4,
  start: number,
  count: number,
  tinted: boolean
): THREE.BufferGeometry {
  const { attributes, index } = mesh.geometry;
  const cut = new THREE.BufferGeometry();
  const flipped = matrix.determinant() < 0;
  const corners: number[] = [];
  for (let i = start; i < start + count; i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map((k) => index?.getX(k) ?? k);
    corners.push(a, flipped ? c : b, flipped ? b : c);
  }
  const vertices = [...new Set(corners)];
  const place = new Map(vertices.map((v, i) => [v, i]));
  for (const [name, size] of JOINED) {
    const from = attributes[name];
    if (name === 'color' && !tinted) continue;
    const values = new Float32Array(vertices.length * size).fill(name === 'color' ? 1 : 0);
    if (from) {
      vertices.forEach((v, i) => {
        for (let k = 0; k < size; k++) values[i * size + k] = from.getComponent(v, k);
      });
    }
    cut.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  cut.setIndex(corners.map((v) => place.get(v) ?? 0));
  return cut.applyMatrix4(matrix);
}

/**
 * Joins everything under `root` that never moves on its own into one mesh per material. The
 * replaced geometry is freed, so shared geometry must not be used outside `root`.
 */
export function mergeStatic(root: THREE.Object3D, keep: (object: THREE.Object3D) => boolean = () => false) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const piles = new Map<string, Pile>();
  const joined: THREE.Mesh[] = [];
  const spare = new Set<THREE.BufferGeometry>();

  const visit = (object: THREE.Object3D) => {
    if (keep(object) || !object.visible) {
      object.traverse((child) => {
        const { geometry } = child as THREE.Mesh;
        if (geometry) spare.add(geometry);
      });
      return;
    }
    for (const child of object.children) visit(child);
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh || !isPlain(object.geometry)) return;
    const { material, geometry, castShadow, receiveShadow, renderOrder } = object;
    const materials: THREE.Material[] = Array.isArray(material) ? material : [material];
    const total = geometry.index?.count ?? geometry.attributes.position.count;
    const groups = Array.isArray(material) ? geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
    const matrix = inverse.clone().multiply(object.matrixWorld);
    for (const { start, count, materialIndex = 0 } of groups) {
      const used = materials[materialIndex];
      const key = `${used.uuid}|${castShadow}|${receiveShadow}|${renderOrder}`;
      const pile = piles.get(key) ?? { material: used, geometries: [], castShadow, receiveShadow, renderOrder };
      piles.set(key, pile);
      pile.geometries.push(piece(object, matrix, start, count, used.vertexColors));
    }
    joined.push(object);
  };
  visit(root);

  for (const mesh of joined) {
    for (const child of [...mesh.children]) mesh.parent?.attach(child);
    mesh.removeFromParent();
    if (!spare.has(mesh.geometry)) mesh.geometry.dispose();
  }
  const meshes: THREE.Mesh[] = [];
  for (const { material, geometries, castShadow, receiveShadow, renderOrder } of piles.values()) {
    const geometry = mergeGeometries(geometries);
    for (const g of geometries) g.dispose();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.renderOrder = renderOrder;
    root.add(mesh);
    meshes.push(mesh);
  }
  return meshes;
}
