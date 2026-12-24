import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GROUND_TILE, type GroundKind, groundMaterial } from './ground-surfaces';
import type { QualityTier } from './post-processing';
import type { Point } from './street-kit';

export interface Patch {
  middle: Point;
  width: number;
  depth: number;
}

export function laidGround(kind: GroundKind, quality: QualityTier, patches: readonly Patch[], tint = 0xffffff) {
  const flats = patches.map(({ middle, width, depth }) =>
    new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(...middle)
  );
  const geometry = mergeGeometries(flats);
  for (const flat of flats) flat.dispose();
  const { position, uv } = geometry.attributes;
  const tile = GROUND_TILE[kind];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / tile, -position.getZ(i) / tile);
  const ground = new THREE.Mesh(geometry, groundMaterial(kind, { quality, wet: true, tint }));
  ground.receiveShadow = true;
  return ground;
}
