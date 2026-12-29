import * as THREE from 'three';
import type { Steps } from './in-turns';
import { patchMaterial } from './material-patch';
import { laterInTurns } from './paint-later';
import { driftTexture, EMBOSS, holdTextures } from './relief-shader';
import { makeRng } from './rng';
import { addNoise, clouds, courses, eachTexel, packRelief, pebbles, tilingTexture } from './surface-noise';
import { carvedInTurns, WALL_TEXELS, type WallRecipe } from './wall-relief';

export type SurfaceKind = 'stone' | 'brick' | 'stucco' | 'slate' | 'metal' | 'timber';

interface Finish {
  tile: number;
  bump: number;
  tone: number;
  cloud: number;
  soot: number;
  spread: number;
  carve: () => Steps<Uint8Array>;
}

const SIZE = 512;

function* weathered(): Steps<Uint8Array> {
  const rng = makeRng(1066);
  const height = yield* clouds(SIZE, 5, 7, rng, 0.62);
  const tone = yield* clouds(SIZE, 9, 6, rng, 0.66);
  const rough = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < height.length; i++) {
    tone[i] = 0.5 + tone[i] * 0.2 + height[i] * 0.08;
    rough[i] = 0.9 + height[i] * 0.1;
    height[i] *= 0.75;
  }
  yield* pebbles(SIZE, 900, [1, 3.2], rng, (i, dome) => {
    height[i] -= dome * 0.7;
    tone[i] -= dome * 0.1;
  });
  return yield* packRelief(height, SIZE, rough, tone);
}

function* tiled(): Steps<Uint8Array> {
  const rng = makeRng(1834);
  const height = new Float32Array(SIZE * SIZE);
  const tone = new Float32Array(SIZE * SIZE);
  const rough = new Float32Array(SIZE * SIZE);
  const face = yield* clouds(SIZE, 10, 5, rng, 0.6);
  for (const slate of courses(SIZE, 10, [SIZE / 9, SIZE / 7], 0, rng)) {
    const [shade, polish, lean] = [0.36 + rng() * 0.28, 0.72 + rng() * 0.28, rng() * 0.8];
    let n = 0;
    eachTexel(SIZE, slate, (i, dx) => {
      const up = Math.floor(n++ / slate.w) / slate.h;
      const gap = dx < 1 || up < 0.04 ? 1 : 0;
      height[i] = (1 - up) * 2.6 + lean + face[i] * 0.4 - gap * 1.6;
      tone[i] = gap ? 0.18 : shade + face[i] * 0.08;
      rough[i] = polish;
    });
  }
  return yield* packRelief(height, SIZE, rough, tone);
}

function* hammered(): Steps<Uint8Array> {
  const rng = makeRng(1851);
  const height = yield* clouds(SIZE, 6, 4, rng, 0.5);
  const grime = yield* clouds(SIZE, 8, 6, rng, 0.68);
  const rough = new Float32Array(SIZE * SIZE);
  const tone = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < height.length; i++) {
    height[i] = height[i] * 0.7 + grime[i] * 0.18;
    rough[i] = 0.78 + grime[i] * 0.3;
    tone[i] = 0.5 - grime[i] * 0.16;
  }
  return yield* packRelief(height, SIZE, rough, tone);
}

function* planked(): Steps<Uint8Array> {
  const rng = makeRng(1666);
  const height = new Float32Array(SIZE * SIZE);
  const rough = new Float32Array(SIZE * SIZE);
  const tone = new Float32Array(SIZE * SIZE);
  const grain = new Float32Array(SIZE * SIZE);
  addNoise(grain, SIZE, 64, 3, 0.6, rng);
  addNoise(grain, SIZE, 128, 5, 0.5, rng);
  const boards = 8;
  for (let b = 0; b < boards; b++) {
    const [shade, slide] = [0.42 + rng() * 0.18, Math.floor(rng() * SIZE)];
    eachTexel(SIZE, { x: (b * SIZE) / boards, y: 0, w: SIZE / boards, h: SIZE }, (i, dx) => {
      const gap = dx < 1 ? 1 : 0;
      const line = grain[(i + slide * SIZE) % grain.length];
      height[i] = line * 0.55 - gap * 2;
      tone[i] = gap ? 0.12 : shade + line * 0.15;
      rough[i] = 0.86 + line * 0.14;
    });
  }
  return yield* packRelief(height, SIZE, rough, tone);
}

function* reliefOf(recipe: WallRecipe): Steps<Uint8Array> {
  const { relief } = yield* carvedInTurns(recipe);
  return relief;
}

const FINISHES: Record<SurfaceKind, Finish> = {
  stone: { tile: 2.4, bump: 0.85, tone: 0.75, cloud: 0.34, soot: 0.5, spread: 1, carve: weathered },
  brick: {
    tile: 3,
    bump: 0.8,
    tone: 1.5,
    cloud: 0.36,
    soot: 0.4,
    spread: 1,
    carve: () => reliefOf({ kind: 'brick', seed: 5 }),
  },
  stucco: {
    tile: 3,
    bump: 0.8,
    tone: 0.5,
    cloud: 0.26,
    soot: 0.42,
    spread: 1,
    carve: () => reliefOf({ kind: 'stucco', seed: 5 }),
  },
  slate: { tile: 2.6, bump: 0.8, tone: 0.9, cloud: 0.3, soot: 0.15, spread: 1, carve: tiled },
  metal: { tile: 1.7, bump: 0.28, tone: 0.5, cloud: 0.2, soot: 0.12, spread: 0.9, carve: hammered },
  timber: { tile: 1.3, bump: 0.55, tone: 0.8, cloud: 0.22, soot: 0.12, spread: 0.8, carve: planked },
};

const made = new Map<SurfaceKind, THREE.DataTexture>();

function skinOf(kind: SurfaceKind): THREE.DataTexture {
  const known = made.get(kind);
  if (known) return known;
  const size = kind === 'brick' || kind === 'stucco' ? WALL_TEXELS : SIZE;
  const data = laterInTurns(FINISHES[kind].carve);
  const skin = tilingTexture(() => ({ size, data: data() }));
  made.set(kind, skin);
  return skin;
}

export function detailSurface(material: THREE.MeshStandardMaterial, kind: SurfaceKind): void {
  const { tile, bump, tone, cloud, soot, spread } = FINISHES[kind];
  const [skin, wide] = [skinOf(kind), driftTexture()];
  holdTextures(material, { detailSkin: skin, detailDrift: wide });
  const uniforms = {
    detailSkin: { value: skin },
    detailDrift: { value: wide },
    detailLook: { value: new THREE.Vector4(1 / tile, bump, tone, spread) },
    detailWear: { value: new THREE.Vector2(cloud, soot) },
  };
  patchMaterial(material, 'surface:detail', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        'void main() {',
        'varying vec3 detailSpot;\nvarying vec3 detailFace;\nvarying float detailLift;\nvoid main() {'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 whole = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        detailSpot = transformed;
        detailFace = normal;
        vec4 lifted = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          vec3 each = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), vec3(1e-4));
          mat3 facing = mat3(instanceMatrix[0].xyz / each.x, instanceMatrix[1].xyz / each.y, instanceMatrix[2].xyz / each.z);
          detailSpot = transformed * each + instanceMatrix[3].xyz * facing;
          detailFace = normal / each;
          lifted = instanceMatrix * lifted;
        #endif
        detailSpot *= whole;
        detailLift = (modelMatrix * lifted).y;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `uniform sampler2D detailSkin;
        uniform sampler2D detailDrift;
        uniform vec4 detailLook;
        uniform vec2 detailWear;
        varying vec3 detailSpot;
        varying vec3 detailFace;
        varying float detailLift;
        ${EMBOSS}
        void main() {`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 side = abs(detailFace);
        vec3 spotX = dFdx(detailSpot) * detailLook.x;
        vec3 spotY = dFdy(detailSpot) * detailLook.x;
        vec2 detailAt = detailSpot.xy * detailLook.x;
        vec2 detailX = spotX.xy;
        vec2 detailY = spotY.xy;
        if (side.x > side.y && side.x > side.z) {
          detailAt = detailSpot.zy * detailLook.x;
          detailX = spotX.zy;
          detailY = spotY.zy;
        } else if (side.y > side.z) {
          detailAt = detailSpot.xz * detailLook.x;
          detailX = spotX.xz;
          detailY = spotY.xz;
        }
        float detailFar = length(vViewPosition);
        float detailFade = 1. - smoothstep(22., 75., detailFar);
        vec4 detailSkinned = textureGrad(detailSkin, detailAt, detailX, detailY);
        float along = detailSpot.x + detailSpot.z * .81;
        vec4 detailWide = texture2D(detailDrift, vec2(along, detailSpot.y + detailSpot.z * .37) * .043);
        vec4 detailRain = texture2D(detailDrift, vec2(along * .21, detailSpot.y * .017 + detailSpot.z * .05));
        float sooty = smoothstep(.45, .8, detailRain.b * .65 + detailWide.a * .35) * (1. - side.y / (side.x + side.y + side.z));
        float dank = 1. - smoothstep(.1, 1.4, detailLift + detailWide.g - .5);
        diffuseColor.rgb *= 1. + (detailSkinned.a - .5) * detailLook.z * detailFade;
        diffuseColor.rgb *= 1. + (detailWide.r - .5) * detailWear.x + (detailWide.g - .5) * vec3(.08, 0., -.1);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .6, .63), min(1., sooty + dank * .5) * detailWear.y);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor *= mix(1., detailSkinned.b + (detailWide.b - .5) * .3, detailLook.w);
        roughnessFactor = clamp(roughnessFactor, .08, 1.);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal = emboss(normal, detailX, detailY, (detailSkinned.rg * 2. - 1.) * detailLook.y * detailFade);`
      );
  });
}

function isSurfaceKind(name: unknown): name is SurfaceKind {
  return typeof name === 'string' && name in FINISHES;
}

const HSL = { h: 0, s: 0, l: 0 };

/** A set overrides this guess with `material.userData.surface`: a `SurfaceKind`, or 'none' to stay clean. */
export function surfaceOf(material: THREE.Material, size: number): SurfaceKind | null {
  const said: unknown = material.userData.surface;
  if (said !== undefined) return isSurfaceKind(said) ? said : null;
  if (!(material instanceof THREE.MeshStandardMaterial)) return null;
  const { color, emissive, emissiveIntensity, emissiveMap, normalMap, map, roughness, metalness } = material;
  if (material.transparent || material.alphaTest > 0 || material.vertexColors || emissiveMap || normalMap) return null;
  if (Math.max(emissive.r, emissive.g, emissive.b) * emissiveIntensity > 0.36) return null;
  if (roughness < 0.25 || size < 1) return null;
  if (map) return roughness > 0.85 && size > 8 ? 'stucco' : null;
  if (metalness > 0.2) return size < 1.6 ? null : 'metal';

  const { h, s, l } = color.getHSL(HSL, THREE.SRGBColorSpace);
  const hue = h * 360;
  const leafy = hue > 15 && hue < 175 && s > (hue < 60 ? 0.65 : 0.2) && l < 0.66;
  if (leafy && roughness > 0.8) return null;
  if (l < 0.17) return 'metal';
  const cool = s < 0.12 || (hue > 170 && hue < 310);
  if (s < 0.36 && l < 0.4 && cool) return roughness > 0.65 ? 'slate' : 'metal';
  if ((hue < 34 || hue > 340) && s > 0.12 && s < 0.65 && l < 0.6) {
    if (size < 10) return 'timber';
    return l > 0.3 ? 'brick' : 'stone';
  }
  if (size < 1.6) return null;
  const cream = hue > 15 && hue < 60 && l > 0.66;
  if (s < 0.45 || (cream && l > 0.76)) return 'stone';
  return l > 0.66 && size > 9 ? 'stucco' : 'metal';
}
