import * as THREE from 'three';
import { flagstones, setts, terrazzo } from './block-paving';
import { asphaltSkin, gravel, lawn, type Skin } from './ground-skins';
import type { Steps } from './in-turns';
import { patchMaterial } from './material-patch';
import { laterInTurns } from './paint-later';
import type { QualityTier } from './post-processing';
import { driftTexture, EMBOSS, holdTextures } from './relief-shader';
import { tilingTexture } from './surface-noise';

export type GroundKind = 'asphalt' | 'boulevard' | 'paving' | 'setts' | 'terrazzo' | 'gravel' | 'grass';

export interface GroundOptions {
  quality: QualityTier;
  wet?: boolean | number;
  tint?: THREE.ColorRepresentation;
  vertexColors?: boolean;
  /** Metres to one unit of the geometry's `uv`, if not the kind's own `GROUND_TILE`. */
  across?: number;
  place?: number;
}

/** Metres per unit of `uv`: callers lay out their geometry by it. */
export const GROUND_TILE: Readonly<Record<GroundKind, number>> = {
  asphalt: 8,
  boulevard: 8,
  paving: 4,
  setts: 3,
  terrazzo: 4,
  gravel: 2,
  grass: 6,
};

interface Recipe {
  size: number;
  paint: (size: number, tile: number) => Steps<Skin>;
  repeat: number;
  speck: number;
  bump: number;
  roughness: number;
  shuffle: number;
  drains: number;
  moss: number;
}

const TARMAC = { size: 1024, repeat: 5, speck: 1.1, bump: 0.8, roughness: 0.94, shuffle: 1, drains: 1, moss: 0 };
const LAID = { size: 1024, repeat: 1, speck: 0.25, bump: 1, shuffle: 0 };
const LOOSE = { size: 512, bump: 1, roughness: 1, shuffle: 0, drains: 0, moss: 0 };

const RECIPES: Record<GroundKind, Recipe> = {
  asphalt: { ...TARMAC, paint: (size) => asphaltSkin(size, 92, 1) },
  boulevard: { ...TARMAC, paint: (size) => asphaltSkin(size, 141, 0.35), speck: 0.8 },
  paving: { ...LAID, paint: flagstones, roughness: 0.92, drains: 0, moss: 1 },
  setts: { ...LAID, paint: setts, roughness: 0.85, drains: 1, moss: 0.7 },
  terrazzo: { ...LAID, paint: terrazzo, roughness: 0.62, drains: 0, moss: 0 },
  gravel: { ...LOOSE, paint: gravel, repeat: 1, speck: 0 },
  grass: { ...LOOSE, paint: lawn, repeat: 7, speck: 1.3, bump: 0.8 },
};

/** Without puddles to break it up, a low sun would turn a glossier road white. */
const WET_ROUGHNESS: Record<QualityTier, number> = { low: 0.58, high: 0.42 };

const colours = new Map<string, THREE.DataTexture>();
const reliefs = new Map<GroundKind, THREE.DataTexture>();

function make(kind: GroundKind, quality: QualityTier): THREE.DataTexture {
  const { size, paint } = RECIPES[kind];
  const fine = quality === 'high';
  const tiles = laterInTurns(function* () {
    const skin = yield* paint(fine ? size : size / 2, GROUND_TILE[kind]);
    return [{ size: skin.size, data: skin.colour }, ...(fine ? [yield* skin.carve()] : [])];
  });
  const map = tilingTexture(() => tiles()[0], THREE.SRGBColorSpace);
  colours.set(`${kind}-${quality}`, map);
  if (fine)
    reliefs.set(
      kind,
      tilingTexture(() => tiles()[1])
    );
  return map;
}

/** Shared by every street: do not change its repeat. */
export function groundTexture(kind: GroundKind, quality: QualityTier): THREE.DataTexture {
  return colours.get(`${kind}-${quality}`) ?? make(kind, quality);
}

export function groundShownBy(map: THREE.Texture | null, quality: QualityTier): GroundKind | undefined {
  return Object.keys(RECIPES).find((kind): kind is GroundKind => colours.get(`${kind}-${quality}`) === map);
}

const stretched = new Map<string, THREE.Texture>();

function laidOver(kind: GroundKind, quality: QualityTier, across: number): THREE.Texture {
  const texture = groundTexture(kind, quality);
  if (across === GROUND_TILE[kind]) return texture;
  const key = `${kind}-${quality}-${across}`;
  let copy = stretched.get(key);
  if (!copy) {
    copy = texture.clone();
    copy.repeat.setScalar(across / GROUND_TILE[kind]);
    stretched.set(key, copy);
  }
  return copy;
}

export function groundRelief(kind: GroundKind): THREE.DataTexture {
  groundTexture(kind, 'high');
  const relief = reliefs.get(kind);
  if (!relief) throw new Error(`No relief for ${kind}`);
  return relief;
}

/** The material must already show this ground's colour tile as its `map`. */
export function carveGround(material: THREE.MeshStandardMaterial, kind: GroundKind, place = 0): void {
  const relief = groundRelief(kind);
  const { repeat, speck, bump, shuffle, drains, moss } = RECIPES[kind];
  const wide = driftTexture();
  holdTextures(material, { groundRelief: relief, groundDrift: wide });
  const uniforms = {
    groundRelief: { value: relief },
    groundDrift: { value: wide },
    groundScale: { value: new THREE.Vector2(repeat, GROUND_TILE[kind] / 27) },
    groundShow: { value: new THREE.Vector4(speck, bump, shuffle, drains) },
    groundMoss: { value: moss },
    groundPlace: { value: place },
  };
  patchMaterial(material, 'surface:ground', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float groundPlace;\nvoid main() {')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv.y += groundPlace;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `#define GROUND_RELIEF
        uniform sampler2D groundRelief;
        uniform sampler2D groundDrift;
        uniform vec2 groundScale;
        uniform vec4 groundShow;
        uniform float groundMoss;
        ${EMBOSS}
        void main() {`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 groundUv = vMapUv * groundScale.x;
        vec4 groundSkin = texture2D(groundRelief, groundUv);
        vec4 groundWide = texture2D(groundDrift, vMapUv * groundScale.y);
        vec4 groundNear = texture2D(groundDrift, vMapUv.yx * groundScale.y * 6.3 + .37);
        float groundPolish = sampledDiffuseColor.a;
        if (groundShow.z > 0.) {
          vec4 elsewhere = texture2D(map, vMapUv + vec2(0., .437));
          float swap = smoothstep(.44, .56, groundWide.b) * groundShow.z;
          diffuseColor.rgb *= mix(vec3(1.), elsewhere.rgb / max(sampledDiffuseColor.rgb, .002), swap);
          groundPolish = mix(groundPolish, elsewhere.a, swap);
        }
        diffuseColor.a = opacity;
        diffuseColor.rgb *= 1. + (groundSkin.a - .5) * groundShow.x;
        diffuseColor.rgb *= 1. + (groundWide.r - .5) * .5 + (groundNear.r - .5) * .26;
        diffuseColor.rgb *= 1. + (groundWide.g - .5) * vec3(.1, .02, -.12);
        float groundGreen = groundMoss * (1. - smoothstep(.22, .36, groundSkin.a)) * smoothstep(.52, .7, groundWide.b * .7 + groundNear.a * .3);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .1, .03), groundGreen * .8);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = min(1., roughnessFactor * groundSkin.b * groundPolish * (1. + (groundNear.g - .5) * .35));`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float groundFade = groundShow.y * (1. - smoothstep(9., 34., length(vViewPosition)));
        normal = emboss(normal, dFdx(groundUv), dFdy(groundUv), (groundSkin.rg * 2. - 1.) * groundFade);
        vec3 groundTurn = abs(dFdx(normal)) + abs(dFdy(normal));
        roughnessFactor = min(1., sqrt(roughnessFactor * roughnessFactor + min(.2, dot(groundTurn, groundTurn) * .3)));`
      );
  });
}

/** The caller disposes the material only: its maps are shared by every street. */
export function groundMaterial(kind: GroundKind, options: GroundOptions): THREE.MeshStandardMaterial {
  const { quality, wet = false, tint = 0xffffff, vertexColors = false, across = GROUND_TILE[kind], place } = options;
  const material = new THREE.MeshStandardMaterial({
    map: laidOver(kind, quality, across),
    color: tint,
    roughness: wet ? WET_ROUGHNESS[quality] : RECIPES[kind].roughness,
    vertexColors,
  });
  if (quality === 'high') carveGround(material, kind, place);
  return material;
}
