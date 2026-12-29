import * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { barkMaterial, leafMaterial } from './foliage';
import { underRoof } from './ground-cover';
import { patchMaterial } from './material-patch';
import { markMaterial } from './street-decals';
import type { Layer, Point, Shade, StreetKit } from './street-kit';
import { shopWares } from './street-materials';
import type { WallRecipe } from './wall-relief';

interface SetFinish {
  recipe: WallRecipe;
  shine: number;
  breeze?: { value: number };
  signs?: THREE.Texture;
}

/** `raiseSet` turns this layer into clear glass, so its sets can have no cutouts. */
export const CLEAR: Layer = 'cutout';

function clearGlass(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x000000,
    roughness: 0.06,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** uv.x is how loosely a sheet hangs; uv.y runs from its free edge, 0, to where it is tied, 1. */
function sailcloth(breeze: { value: number }): THREE.MeshStandardMaterial {
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.86 });
  return patchMaterial(cloth, 'sailcloth', (shader) => {
    shader.uniforms.sailBreeze = breeze;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float sailBreeze;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float sailGust = sin(sailBreeze * 1.9 + position.x * 1.3 + position.z * .7) + .5 * sin(sailBreeze * 4.3 + position.x * 3.1);
        transformed += normal * uv.x * (1. - uv.y) * (.05 + .07 * sailGust);`
      )
      .replace(
        '#include <shadowmap_vertex>',
        `#ifdef USE_SHADOWMAP
          vec4 sailProud = vec4(inverseTransformDirection(transformedNormal, viewMatrix) * .06, 0.);
          worldPosition += sailProud;
        #endif
        #include <shadowmap_vertex>
        #ifdef USE_SHADOWMAP
          worldPosition -= sailProud;
        #endif`
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += .3 * saturate(dot(-normal, directionalLights[0].direction)) * directionalLights[0].color * diffuseColor.rgb;
      #endif`
    );
  });
}

/** About the inverse of BARK_LIFT, by which `growTree` brightens its wood for the bark picture. */
const BARE_WOOD = 0xbcbcbc;

export function drape(
  kit: StreetKit,
  colour: Shade,
  origin: Point,
  across: Point,
  up: Point,
  loose = 0,
  top: Shade = colour
) {
  kit.sheet('cloth', colour, origin, across, up, top, [loose, 0, loose, 1]);
}

export function raiseSet(
  kit: StreetKit,
  { recipe, shine, breeze = { value: 0 }, signs }: SetFinish,
  group: THREE.Group
) {
  const plain = (color = 0xffffff) => new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.8 });
  const simple = kit.fine ? undefined : () => plain();
  const own: Partial<Record<Layer, () => THREE.Material>> = {
    solid: simple,
    trim: simple,
    leaf: () => leafMaterial(breeze),
    bark: kit.fine ? barkMaterial : () => plain(BARE_WOOD),
    mark: markMaterial,
    cloth: () => sailcloth(breeze),
    pane: () => new THREE.MeshStandardMaterial({ map: signs, vertexColors: true, roughness: 0.55 }),
    ware: () => underRoof(shopWares(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), shine)),
    [CLEAR]: clearGlass,
  };
  for (const [layer, batch] of [...kit.layers]) {
    const finish = own[layer];
    if (!finish) continue;
    kit.layers.delete(layer);
    const material = finish();
    material.userData.surface = 'none';
    const mesh = new THREE.Mesh(batch.geometry(), material);
    mesh.name = `set-${layer}`;
    mesh.castShadow = layer === 'bark' || layer === 'cloth';
    mesh.receiveShadow = layer !== CLEAR;
    group.add(mesh);
  }
  if (kit.layers.size > 0) raiseFronts(kit, { recipe, shine }, group);
}
