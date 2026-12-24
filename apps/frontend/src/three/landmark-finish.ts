import * as THREE from 'three';
import { carveGround, groundShownBy, groundTexture } from './ground-surfaces';
import type { QualityTier } from './post-processing';
import { detailSurface, surfaceOf } from './surface-detail';

const SMALLEST_CASTER = 0.5;
const LYING = 0.02;
const LEGS = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const PLACED = new THREE.Matrix4();
const EXTENT = new THREE.Vector3();
const BOX = new THREE.Box3();

function longest(matrix: THREE.Matrix4): number {
  matrix.extractBasis(LEGS[0], LEGS[1], LEGS[2]);
  return Math.max(LEGS[0].length() * EXTENT.x, LEGS[1].length() * EXTENT.y, LEGS[2].length() * EXTENT.z);
}

function sizeOf(mesh: THREE.Mesh): number {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  mesh.geometry.boundingBox?.getSize(EXTENT);
  if (!(mesh instanceof THREE.InstancedMesh)) return longest(mesh.matrixWorld);
  let size = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, PLACED);
    size = Math.max(size, longest(PLACED.premultiply(mesh.matrixWorld)));
  }
  return size;
}

function isLying(mesh: THREE.Mesh): boolean {
  if (mesh instanceof THREE.InstancedMesh || !mesh.geometry.boundingBox) return false;
  return BOX.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).getSize(EXTENT).y < LYING;
}

const isLiving = (mesh: THREE.Mesh) =>
  mesh instanceof THREE.InstancedMesh &&
  (mesh.instanceMatrix.usage !== THREE.StaticDrawUsage || mesh.instanceColor !== null);

const isSolid = (material: THREE.Material) =>
  material instanceof THREE.MeshStandardMaterial &&
  !material.transparent &&
  material.alphaTest === 0 &&
  !groundShownBy(material.map, 'low');

const isColourlessGround = (material: THREE.Material): material is THREE.MeshStandardMaterial =>
  material instanceof THREE.MeshStandardMaterial &&
  !material.vertexColors &&
  (groundShownBy(material.map, 'low') ?? groundShownBy(material.map, 'high')) !== undefined;

function whiten(geometry: THREE.BufferGeometry): void {
  const { count } = geometry.getAttribute('position');
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
}

export function finishLandmark(set: THREE.Group, quality: QualityTier): void {
  const sizes = new Map<THREE.Material, number>();
  const grounds = new Set<THREE.MeshStandardMaterial>();
  set.updateMatrixWorld(true);
  set.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const materials: THREE.Material[] = Array.isArray(part.material) ? part.material : [part.material];
    if (quality === 'low') return;
    const size = isLiving(part) ? Number.NaN : sizeOf(part);
    if (size > SMALLEST_CASTER && materials.every(isSolid) && !isLying(part)) part.castShadow = true;
    for (const material of materials) {
      sizes.set(material, Math.max(size, sizes.get(material) ?? 0));
      if (!isColourlessGround(material)) continue;
      whiten(part.geometry);
      grounds.add(material);
    }
  });
  // As on the roads: without it the ground needs a shader of its own, and the first wait grows.
  for (const material of grounds) material.vertexColors = true;
  for (const [material, size] of sizes) {
    if (Number.isNaN(size) || !(material instanceof THREE.MeshStandardMaterial)) continue;
    const ground = groundShownBy(material.map, 'low');
    if (ground) {
      material.map = groundTexture(ground, 'high');
      carveGround(material, ground);
      continue;
    }
    const kind = surfaceOf(material, size);
    if (kind) detailSurface(material, kind);
  }
}
