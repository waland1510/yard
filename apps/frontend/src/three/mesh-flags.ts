import * as THREE from 'three';

export const isGlass = (material: THREE.Material): boolean =>
  material instanceof THREE.MeshStandardMaterial && !material.depthWrite && !material.map && material.roughness < 0.1;

export const isClearGlass = (material: THREE.Material): boolean =>
  material instanceof THREE.MeshStandardMaterial &&
  material.blending === THREE.AdditiveBlending &&
  material.color.getHex() === 0;

/** Anything that moves needs this, or the wet road's one still picture keeps a frozen ghost of it. */
export function markRestless(object: THREE.Object3D) {
  object.userData.restless = true;
}

/** Water that lies as flat as a road needs this, or people walk on it. */
export function markWater(surface: THREE.Object3D) {
  surface.userData.water = true;
}

export const isWater = (object: THREE.Object3D): boolean => object.userData.water === true;

/** Not a mark in `userData`: three.js copies that to every clone, and nobody would free those. */
const shared = new WeakSet<THREE.BufferGeometry>();

export function markShared(shape: THREE.BufferGeometry) {
  shared.add(shape);
}

export const isShared = (shape: THREE.BufferGeometry): boolean => shared.has(shape);

export function isRestless(object: THREE.Object3D): boolean {
  if (object.userData.restless) return true;
  const drops = object instanceof THREE.Points || object instanceof THREE.LineSegments;
  if (drops && object.parent instanceof THREE.Scene) return true;
  return object instanceof THREE.InstancedMesh && object.instanceMatrix.usage === THREE.DynamicDrawUsage;
}

/** Render orders: rooms may lie behind a way down, so they must come after it. */
export const BEFORE_THE_STREET = { wayDown: -60, rooms: -40 } as const;
