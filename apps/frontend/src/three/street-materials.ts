import * as THREE from 'three';
import type { DistrictLook } from './district-look';
import { barkMaterial, leafMaterial } from './foliage';
import { underRoof } from './ground-cover';
import { GROUND_TILE, type GroundKind, groundMaterial } from './ground-surfaces';
import { patchMaterial } from './material-patch';
import { paintedParts } from './painted-parts';
import type { QualityTier } from './post-processing';
import { type StreetAtlas, wallTexture } from './street-atlas';
import { markMaterial } from './street-decals';
import { ironMaterial } from './street-furniture';
import type { Layer } from './street-kit';
import { carvedWall } from './wall-relief';

export interface StreetMaterials {
  materials: Record<Layer, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>;
  textures: THREE.Texture[];
  breeze: { value: number };
}

/** Expects sheets whose first two corners are the bottom ones. */
function breezy(material: THREE.MeshStandardMaterial, time: { value: number }) {
  return patchMaterial(material, 'breezy', (shader) => {
    shader.uniforms.breeze = time;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float breeze;\nvoid main() {').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float hem = gl_VertexID % 4 < 2 ? 1. : 0.;
      float gust = sin(breeze * 1.7 + position.x * .9 + position.z * .7) + .45 * sin(breeze * 3.9 + position.z * 2.3);
      transformed += normal * hem * (.1 + .13 * gust);
      transformed.y += hem * .035 * gust * gust;`
    );
  });
}

/** Custom blending, because normal blending would dim the reflection by `opacity`. */
function shopGlass(): THREE.MeshStandardMaterial {
  const glass = new THREE.MeshStandardMaterial({
    color: 0,
    roughness: 0.04,
    opacity: 0.12,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  return patchMaterial(glass, 'shop-glass', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      `#include <lights_fragment_maps>
      #if defined( USE_ENVMAP ) && defined( STANDARD )
        float shopGlance = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix).y;
        radiance *= mix(.3, 1.9, smoothstep(.06, .5, shopGlance));
      #endif`
    );
  });
}

export function shopWares(material: THREE.MeshStandardMaterial, shine: number) {
  return patchMaterial(material, 'shop-wares', (shader) => {
    shader.uniforms.wareShine = { value: shine };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 wareFace;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwareFace = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float wareShine;\nvarying vec3 wareFace;\nvoid main() {')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float wareLamp = .3 + .26 * max(0., normalize(wareFace).y) + .22 * max(0., normalize(wareFace).z * normalize(wareFace).z);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .84, .64) * wareLamp * wareShine;`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directDiffuse /= 1. + 1.1 * max3(reflectedLight.directDiffuse);`
      );
  });
}

export function streetMaterials(
  look: DistrictLook,
  atlas: StreetAtlas,
  quality: QualityTier,
  place = 0
): StreetMaterials {
  const { map, glow } = atlas.textures();
  const standard = (options: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  const wet = look.wet !== undefined;
  const breeze = { value: 0 };
  const textures = [map, glow];
  const fine = quality === 'high';
  const plainWall = () => {
    const tile = wallTexture(look.wall);
    textures.push(tile);
    return standard({ map: tile, roughness: 0.9 });
  };
  const parts = () => {
    const material = standard({ roughness: 0.78 });
    return fine ? paintedParts(material) : material;
  };
  const ground = (kind: GroundKind, laid: 'asphalt' | 'paving') =>
    groundMaterial(kind, { quality, wet, vertexColors: true, across: GROUND_TILE[laid], place });
  return {
    materials: {
      road: ground(look.roadKind ?? 'asphalt', 'asphalt'),
      paving: ground(look.pavingKind ?? 'paving', 'paving'),
      grass: groundMaterial('grass', { quality, vertexColors: true }),
      wall: fine && look.wall.recipe ? carvedWall(look.wall.recipe) : plainWall(),
      solid: parts(),
      trim: parts(),
      cutout: standard({ map, roughness: 0.8, alphaTest: 0.5 }),
      leaf: fine ? leafMaterial(breeze) : standard({}),
      bark: fine ? barkMaterial() : standard({}),
      iron: ironMaterial(),
      mark: fine ? markMaterial() : standard({}),
      pane: standard({
        map,
        emissiveMap: glow,
        emissive: 0xffffff,
        emissiveIntensity: look.shine,
        roughness: 0.32,
      }),
      ware: underRoof(shopWares(standard({ roughness: 0.6 }), look.shine)),
      glass: shopGlass(),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      pulse: new THREE.MeshBasicMaterial({ vertexColors: true }),
      beat: new THREE.MeshBasicMaterial({ vertexColors: true }),
      offbeat: new THREE.MeshBasicMaterial({ vertexColors: true }),
      cloth: breezy(standard({ map, roughness: 0.85, alphaTest: 0.5, side: THREE.DoubleSide }), breeze),
    },
    textures,
    breeze,
  };
}
