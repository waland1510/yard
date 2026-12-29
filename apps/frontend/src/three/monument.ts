import * as THREE from 'three';
import { bakeFlood, type Dusk, FloodLight, type FloodSpec } from './flood-light';
import { markLamp } from './lamp-light';
import type { QualityTier } from './post-processing';
import { markMaterial } from './street-decals';
import { ironMaterial } from './street-furniture';
import { type Layer, LIT_LAYERS, type StreetKit } from './street-kit';
import type { SurfaceKind } from './surface-detail';
import { carvedWall, type WallRecipe } from './wall-relief';

export interface MonumentLook {
  quality: QualityTier;
  flood?: FloodSpec;
  dusk: Dusk;
  shine: number;
  wall?: WallRecipe;
  roof?: SurfaceKind | 'none';
}

const DARK: FloodSpec = { from: [0, 0, 1], colour: 0, strength: 0, lampLevel: 0, halvesAfter: 1 };

function finish(layer: Layer, { wall, roof = 'slate' }: MonumentLook): THREE.MeshStandardMaterial {
  if (layer === 'iron') return Object.assign(ironMaterial(), { userData: { surface: 'none' } });
  if (layer === 'mark') return Object.assign(markMaterial(), { userData: { surface: 'none' } });
  if (layer === 'wall' && wall) return Object.assign(carvedWall(wall), { userData: { surface: 'none' } });
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: layer === 'solid' ? 0.66 : 0.9 });
  stone.userData.surface = layer === 'solid' ? roof : 'stone';
  return stone;
}

/** The caller frees the meshes; the function it gets back frees the shadows. */
export function raiseMonument(kit: StreetKit, group: THREE.Object3D, look: MonumentLook): () => void {
  const { quality, dusk, shine } = look;
  const flood = look.flood && quality === 'high' ? new FloodLight(look.flood) : null;
  for (const [layer, batch] of kit.layers) {
    const geometry = batch.geometry();
    if (LIT_LAYERS.has(layer) || (quality === 'low' && layer !== 'mark')) {
      if (!LIT_LAYERS.has(layer)) bakeFlood(geometry, look.flood ?? DARK, dusk);
      group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true })));
      continue;
    }
    const stone = new THREE.Mesh(geometry, finish(layer, look));
    stone.receiveShadow = layer !== 'mark';
    if (layer !== 'mark') flood?.light(stone);
    group.add(stone);
  }
  for (const room of kit.glazing.meshes(shine)) {
    room.material.userData.surface = 'none';
    group.add(room);
  }
  for (const { position, ...spec } of kit.lamps) markLamp(group, spec, position);
  return () => flood?.dispose();
}
