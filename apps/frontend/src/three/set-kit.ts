import * as THREE from 'three';
import { brickwork } from './brickwork';
import { barkMaterial, leafMaterial } from './foliage';
import { markLamp } from './lamp-light';
import { MeshBatch } from './mesh-batch';
import { paintedParts } from './painted-parts';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { StreetAtlas, wallTexture } from './street-atlas';
import { markMaterial } from './street-decals';
import { ironMaterial } from './street-furniture';
import { type Layer, LIT_LAYERS, type Point, StreetKit } from './street-kit';
import { carvedWall, type WallRecipe } from './wall-relief';

interface SetLook {
  seed: number;
  quality: QualityTier;
  wall: WallRecipe;
  shine: number;
  rooms?: number;
  atlas?: readonly [width: number, height: number];
}

export interface SetKit {
  kit: StreetKit;
  atlas: StreetAtlas;
  /** Both tiers must call it equally often; fine-only detail takes `kit.extra()`. */
  rng: () => number;
  glaze(at: Point, size: readonly [width: number, height: number]): void;
  breeze: { value: number };
  /** The caller must dispose the textures it returns. */
  raise(group: THREE.Group): Raised;
}

export interface Raised {
  textures: THREE.Texture[];
  join(part: StreetKit, holder: THREE.Group): void;
}

const STILL = new THREE.Matrix4();
const CLEAR = new THREE.Color(1, 1, 1);
export const INDOORS = 'offbeat' satisfies Layer;
const BARE: ReadonlySet<Layer> = new Set(['mark', 'leaf']);

export function setKit({ seed, quality, wall, shine, rooms = shine, atlas: size = [2048, 1024] }: SetLook): SetKit {
  const fine = quality === 'high';
  const kit = new StreetKit(fine, makeRng(seed * 31 + 7));
  const atlas = new StreetAtlas(size[0], size[1], fine ? 1 : 0.5);
  const glass = new MeshBatch();
  const breeze = { value: 0 };

  function glaze([x, y, z]: Point, [width, height]: readonly [number, number]) {
    if (!fine) return;
    const foot = kit.world(x - width / 2, y, z);
    const across = kit.world(x + width / 2, y, z).sub(foot);
    const up = kit.world(x - width / 2, y + height, z).sub(foot);
    glass.face(STILL, foot.toArray(), across.toArray(), up.toArray(), CLEAR);
  }

  function raise(group: THREE.Group): Raised {
    const { map, glow } = atlas.textures();
    const textures: THREE.Texture[] = [map, glow];
    const finishes = new Map<Layer, THREE.Material>();
    const standard = (options: THREE.MeshStandardMaterialParameters) =>
      new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
    const plainWall = () => {
      if (wall.kind !== 'brick') return standard({ roughness: 0.9 });
      const tile = wallTexture(brickwork(wall.seed, wall.mortar ?? '#a49a8c'));
      textures.push(tile);
      return standard({ map: tile, roughness: 0.9 });
    };
    const made = (layer: Layer): THREE.Material => {
      if (LIT_LAYERS.has(layer)) return new THREE.MeshBasicMaterial({ vertexColors: true, fog: layer !== INDOORS });
      if (layer === 'wall') return fine ? carvedWall(wall) : plainWall();
      if (layer === 'iron') return ironMaterial();
      if (layer === 'mark') return markMaterial();
      if (layer === 'leaf') return leafMaterial(breeze);
      if (layer === 'bark') return barkMaterial();
      if (layer === 'cloth') return standard({ map, roughness: 0.9, alphaTest: 0.5, side: THREE.DoubleSide });
      if (layer === 'cutout') return standard({ map, roughness: 0.8, alphaTest: 0.5 });
      if (layer === 'pane') {
        const light = { emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: shine };
        return standard({ map, roughness: 0.42, alphaTest: 0.5, ...light });
      }
      const parts = standard({ roughness: 0.78 });
      return fine ? paintedParts(parts) : parts;
    };
    const finish = (layer: Layer) => {
      const known = finishes.get(layer) ?? made(layer);
      finishes.set(layer, known);
      return known;
    };
    const add = (holder: THREE.Group, mesh: THREE.Mesh, name: string) => {
      (mesh.material as THREE.Material).userData.surface = 'none';
      mesh.name = name;
      holder.add(mesh);
      return mesh;
    };
    function join(part: StreetKit, holder: THREE.Group) {
      for (const [layer, batch] of part.layers) {
        const mesh = add(holder, new THREE.Mesh(batch.geometry(), finish(layer)), `set-${layer}`);
        mesh.receiveShadow = fine && !LIT_LAYERS.has(layer) && !BARE.has(layer);
      }
      for (const mesh of part.glazing.meshes(rooms)) add(holder, mesh, 'set-rooms');
      for (const { position, ...spec } of part.lamps) markLamp(holder, spec, position);
    }
    join(kit, group);
    if (!glass.empty) {
      const sheen = { color: 0x000000, roughness: 0.07, transparent: true, depthWrite: false, fog: false };
      const pane = new THREE.MeshStandardMaterial({ ...sheen, blending: THREE.AdditiveBlending });
      add(group, new THREE.Mesh(glass.geometry(), pane), 'set-glass');
    }
    return { textures, join };
  }
  return { kit, atlas, rng: makeRng(seed), glaze, breeze, raise };
}
