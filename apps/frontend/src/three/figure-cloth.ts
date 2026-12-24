import * as THREE from 'three';
import { BONES } from './figure-bones';
import { patchMaterial } from './material-patch';

/** The shader below tests these numbers. */
export const WEAVES = { plain: 0, stripes: 1, check: 2, hiVis: 3, quilt: 4, fur: 5 } as const;
export type Weave = keyof typeof WEAVES;

export const DYE_SLOTS = 7;
/** Texels per figure: three rows of each bone's matrix, its dyes, then the weave. */
export const LEDGER_WIDTH = BONES * 3 + DYE_SLOTS + 1;

const POSE = /* glsl */ `
attribute vec4 bones;
attribute vec4 pulls;
attribute float dye;
attribute float row;
uniform highp sampler2D ledger;
mat4 figureBone(float bone) {
  ivec2 at = ivec2(int(bone + 0.5) * 3, int(row + 0.5));
  vec4 a = texelFetch(ledger, at, 0);
  vec4 b = texelFetch(ledger, at + ivec2(1, 0), 0);
  vec4 c = texelFetch(ledger, at + ivec2(2, 0), 0);
  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
}
mat4 figurePose() {
  vec4 pull = pulls / dot(pulls, vec4(1.0));
  mat4 pose = figureBone(bones.x) * pull.x;
  if (pull.y > 0.0) pose += figureBone(bones.y) * pull.y;
  if (pull.z > 0.0) pose += figureBone(bones.z) * pull.z;
  if (pull.w > 0.0) pose += figureBone(bones.w) * pull.w;
  return pose;
}
`;

const NOISE = /* glsl */ `
float clothHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float clothNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(clothHash(i), clothHash(i + o.yxx), f.x), mix(clothHash(i + o.xyx), clothHash(i + o.yyx), f.x), f.y),
    mix(mix(clothHash(i + o.xxy), clothHash(i + o.yxy), f.x), mix(clothHash(i + o.xyy), clothHash(i + o.yyy), f.x), f.y),
    f.z
  );
}
vec3 clothBump(vec3 normal, vec3 surface, float height) {
  vec3 across = dFdx(surface);
  vec3 along = dFdy(surface);
  vec3 r1 = cross(along, normal);
  vec3 r2 = cross(normal, across);
  float det = dot(across, r1);
  vec3 slope = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
  return normalize(abs(det) * normal - slope);
}
`;

const FOLDS = /* glsl */ `
varying vec3 vCut;
varying vec2 vCloth;
float clothBand(float off) {
  return exp(-off * off);
}
float clothFolds(vec3 p) {
  float sleeve = smoothstep(0.13, 0.17, abs(p.x)) * step(0.88, p.y);
  float elbow = clothBand((p.y - 1.115) / 0.07) * sleeve;
  float knee = clothBand((p.y - 0.5) / 0.09) + 0.8 * clothBand((p.y - 0.12) / 0.07);
  float legs = step(1.5, vCloth.x) * step(vCloth.x, 2.5);
  float loose = clothNoise(vec3(p.x * 13.0, p.y * 4.5, p.z * 13.0)) * 0.012;
  float pulled = clothNoise(vec3(p.x * 16.0, p.y * 34.0 + p.z * 16.0, p.z * 9.0));
  return loose + pulled * (0.0035 + 0.011 * max(elbow, legs * knee));
}
`;

function posed<T extends THREE.Material>(material: T, ledger: THREE.DataTexture, lit: boolean, fine: boolean) {
  return patchMaterial(material, `figure:${lit ? (fine ? 'fine' : 'plain') : 'shadow'}`, (shader) => {
    shader.uniforms.ledger = { value: ledger };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${POSE}${fine ? 'varying vec3 vCut;\nvarying vec2 vCloth;' : ''}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\ntransformed = (${lit ? 'pose' : 'figurePose()'} * vec4(transformed, 1.0)).xyz;`
      );
    if (!lit) return;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nmat4 pose = figurePose();\nobjectNormal = mat3(pose) * objectNormal;'
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
         ivec2 dyeAt = ivec2(${BONES * 3} + int(dye + 0.5), int(row + 0.5));
         vColor.rgb *= texelFetch(ledger, dyeAt, 0).rgb;
         ${fine ? `vCut = position;\nvCloth = vec2(dye, texelFetch(ledger, ivec2(${LEDGER_WIDTH - 1}, dyeAt.y), 0).x);` : ''}`
      );
    if (!fine) return;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}${FOLDS}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float cloth = step(0.5, vCloth.x) * (1.0 - step(2.5, vCloth.x) * step(vCloth.x, 3.5)) * (1.0 - step(4.5, vCloth.x) * step(vCloth.x, 5.5));
         float coat = step(0.5, vCloth.x) * step(vCloth.x, 1.5);
         float grain = max(length(fwidth(vCut)), 1e-4);
         float clothHeight = clothFolds(vCut);
         float clothRough = 0.92;
         float mottle = clothNoise(vCut * 90.0);
         bool fur = vCloth.y > 4.5;
         if (fur) {
           float hairs = clothNoise(vCut * vec3(70.0, 70.0, 22.0)) * 0.65 + mottle * 0.35;
           cloth = 1.0 - step(3.5, vCloth.x) * step(vCloth.x, 4.5);
           coat = 0.0;
           clothHeight = hairs * 0.009;
           diffuseColor.rgb *= mix(1.0, 0.7 + 0.55 * hairs, cloth);
         }
         diffuseColor.rgb *= mix(1.0, 0.9 + 0.2 * mottle, cloth * clamp(0.008 / grain, 0.0, 1.0));
         if (coat > 0.5) {
           if (vCloth.y > 3.5) {
             float rib = abs(sin(vCut.y * 41.0));
             clothHeight += 0.016 * sqrt(rib);
             diffuseColor.rgb *= 0.72 + 0.32 * smoothstep(0.0, 0.35, rib);
             clothRough = 0.5;
           } else if (vCloth.y > 2.5) {
             float band = max(1. - smoothstep(0.02, 0.026, abs(vCut.y - 1.0)), 1. - smoothstep(0.02, 0.026, abs(vCut.y - 0.86)));
             band = max(band, (1. - smoothstep(0.018, 0.024, abs(abs(vCut.x) - 0.11))) * step(1.0, vCut.y) * step(abs(vCut.x), 0.16));
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.64, 0.66), band);
             clothRough = mix(0.8, 0.35, band);
           } else if (vCloth.y > 1.5) {
             vec2 grid = abs(fract(vec2(vCut.x + vCut.z * 0.6, vCut.y) / 0.085) - 0.5);
             float lines = 0.5 * ((1. - smoothstep(0.1, 0.17, grid.x)) + (1. - smoothstep(0.1, 0.17, grid.y)));
             diffuseColor.rgb *= 1.12 - 0.36 * lines * clamp(0.03 / grain, 0.0, 1.0);
           } else if (vCloth.y > 0.5) {
             float stripe = 1. - smoothstep(0.26, 0.32, abs(fract(vCut.y / 0.052) - 0.5));
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.5, 0.45), stripe * 0.8 * clamp(0.03 / grain, 0.0, 1.0));
           }
         }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = fur ? mix(0.3, 0.95, cloth) : vCloth.x < 0.5 ? 0.58 : vCloth.x > 2.5 && vCloth.x < 3.5 ? 0.42 : clothRough;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         if (cloth > 0.5) {
           normal = clothBump(normal, -vViewPosition, clothHeight * clamp(0.02 / grain, 0.0, 1.0));
           float nap = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
           diffuseColor.rgb *= 1.0 + 0.45 * nap;
         }`
      );
  });
}

interface FigureMaterials {
  cloth: THREE.MeshStandardMaterial;
  shadow: THREE.MeshDepthMaterial;
}

export function figureMaterials(ledger: THREE.DataTexture, fine: boolean): FigureMaterials {
  const cloth = posed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), ledger, true, fine);
  const shadow = posed(new THREE.MeshDepthMaterial(), ledger, false, false);
  cloth.addEventListener('dispose', () => {
    shadow.dispose();
    ledger.dispose();
  });
  return { cloth, shadow };
}

export function hairMaterial(fine: boolean) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  return fine ? combed(material) : material;
}

export function woven(material: THREE.MeshStandardMaterial) {
  return patchMaterial(material, 'figure:woven', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nvarying vec3 vCut;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float grain = max(fwidth(vCut.y), 1e-4);
         float loose = clothNoise(vec3(vCut.x * 9.0, vCut.y * 3.6, vCut.z * 9.0));
         float pulled = clothNoise(vec3(vCut.x * 15.0, vCut.y * 27.0 + vCut.z * 13.0, vCut.z * 8.0));
         float twill = sin((vCut.x + vCut.y + vCut.z) * 1500.0) * clamp(0.001 / grain - 0.8, 0.0, 1.0);
         diffuseColor.rgb *= (0.9 + 0.2 * clothNoise(vCut * 80.0)) * (1.0 + 0.1 * twill);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         normal = clothBump(normal, -vViewPosition, loose * 0.013 + pulled * 0.0045 + twill * 0.00012);
         float nap = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
         diffuseColor.rgb *= 1.0 + 0.4 * nap;`
      );
  });
}

export function combed(material: THREE.MeshStandardMaterial) {
  return patchMaterial(material, 'figure:hair', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nvarying vec3 vCut;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float turn = atan(vCut.x, vCut.z + 0.01);
         float apart = max(length(fwidth(vCut)), 1e-4);
         float lock = clothNoise(vec3(turn * 34.0, vCut.y * 9.0, 3.0)) - 0.5;
         float single = clothNoise(vec3(turn * 80.0, vCut.y * 16.0, 7.0)) - 0.5;
         float strand = lock * 0.6 * clamp(0.004 / apart - 0.3, 0.0, 1.0) + single * 0.4 * clamp(0.0016 / apart - 0.3, 0.0, 1.0);
         diffuseColor.rgb *= 0.99 + 0.38 * strand;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = clothBump(normal, -vViewPosition, strand * 0.007);'
      );
  });
}
