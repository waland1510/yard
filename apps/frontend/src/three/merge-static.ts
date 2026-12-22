import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { skipContactShadows } from './mesh-flags';

interface Pile {
  material: THREE.Material;
  geometries: THREE.BufferGeometry[];
  castShadow: boolean;
  receiveShadow: boolean;
}

function piece(mesh: THREE.Mesh, matrix: THREE.Matrix4, start: number, count: number): THREE.BufferGeometry {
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
  for (const [name, size] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ] as const) {
    const from = attributes[name];
    const values = new Float32Array(vertices.length * size);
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
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh) return;
    const { material, geometry, castShadow, receiveShadow } = object;
    const materials: THREE.Material[] = Array.isArray(material) ? material : [material];
    const total = geometry.index?.count ?? geometry.attributes.position.count;
    const groups = Array.isArray(material) ? geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
    const matrix = inverse.clone().multiply(object.matrixWorld);
    for (const { start, count, materialIndex = 0 } of groups) {
      const used = materials[materialIndex];
      const key = `${used.uuid}|${castShadow}|${receiveShadow}`;
      const pile = piles.get(key) ?? { material: used, geometries: [], castShadow, receiveShadow };
      piles.set(key, pile);
      pile.geometries.push(piece(object, matrix, start, count));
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
  for (const { material, geometries, castShadow, receiveShadow } of piles.values()) {
    const geometry = mergeGeometries(geometries);
    for (const g of geometries) g.dispose();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    root.add(mesh);
    meshes.push(mesh);
  }
  return meshes;
}

/**
 * One unseen mesh that casts the shadows of all the solid `meshes`, so those are drawn once a frame
 * rather than once for each pass. The caller owns its geometry and material.
 */
export function shareShadow(meshes: readonly THREE.Mesh[]) {
  const solid = meshes.filter(({ castShadow, material }) => {
    if (Array.isArray(material)) return false;
    return castShadow && material.side === THREE.FrontSide && !material.transparent && material.alphaTest === 0;
  });
  if (solid.length === 0) return null;
  const caster = new THREE.Mesh(
    mergeGeometries(solid.map(({ geometry }) => geometry)),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  );
  caster.castShadow = true;
  for (const mesh of solid) {
    mesh.castShadow = false;
    skipContactShadows(mesh);
  }
  return caster;
}
