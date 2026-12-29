import * as THREE from 'three';
import { BONES } from './figure-bones';
import { underRoof } from './ground-cover';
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
attribute vec2 core;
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
mat3 figureTurn(mat4 pose, vec3 size) {
  mat3 blend = mat3(pose[0].xyz / size.x, pose[1].xyz / size.y, pose[2].xyz / size.z);
  mat3 cofactors = mat3(cross(blend[1], blend[2]), cross(blend[2], blend[0]), cross(blend[0], blend[1]));
  float narrowed = sqrt(max(dot(blend[0], cofactors[0]), 0.001));
  return (blend + cofactors / narrowed) / (1.0 + narrowed);
}
`;

const BENT = /* glsl */ `
mat4 pose = figurePose();
mat4 bone = figureBone(bones.x);
vec3 size = max(vec3(length(bone[0]), length(bone[1]), length(bone[2])), 0.001);
mat3 turn = figureTurn(pose, size);
`;
const PLACED = /* glsl */ `
vec3 marrow = vec3(core.x, transformed.y, core.y);
transformed = (pose * vec4(marrow, 1.0)).xyz + turn * (size * (transformed - marrow));
`;

const NOISE = /* glsl */ `
float clothHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
vec4 clothRelief(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  vec3 climb = 6.0 * f * (1.0 - f);
  vec2 o = vec2(0.0, 1.0);
  float a = clothHash(i);
  float b = clothHash(i + o.yxx);
  float c = clothHash(i + o.xyx);
  float d = clothHash(i + o.yyx);
  float e = clothHash(i + o.xxy);
  float g = clothHash(i + o.yxy);
  float h = clothHash(i + o.xyy);
  float k = clothHash(i + o.yyy);
  vec3 one = vec3(b, c, e) - a;
  vec3 two = vec3(a - b - c + d, a - c - e + h, a - b - e + g);
  float three = b + c + e + k - a - d - g - h;
  return vec4(
    climb * (one + u.yzx * two.xyz + u.zxy * two.zxy + u.yzx * u.zxy * three),
    a + dot(one, u) + dot(two, u.xyz * u.yzx) + three * u.x * u.y * u.z
  );
}
vec3 clothBump(vec3 normal, vec3 surface, vec3 slope, vec3 cut) {
  vec3 across = dFdx(surface);
  vec3 along = dFdy(surface);
  vec3 r1 = cross(along, normal);
  vec3 r2 = cross(normal, across);
  float det = dot(across, r1);
  vec3 tilt = sign(det) * (dot(slope, dFdx(cut)) * r1 + dot(slope, dFdy(cut)) * r2);
  return normalize(abs(det) * normal - tilt);
}
`;

const FOLDS = /* glsl */ `
varying vec3 vCut;
varying vec2 vCloth;
float clothBand(float off) {
  return exp(-off * off);
}
vec3 clothFolds(vec3 p) {
  float sleeve = smoothstep(0.13, 0.17, abs(p.x)) * step(0.88, p.y);
  float elbow = clothBand((p.y - 1.115) / 0.07) * sleeve;
  float knee = clothBand((p.y - 0.5) / 0.09) + 0.8 * clothBand((p.y - 0.12) / 0.07);
  float legs = step(1.5, vCloth.x) * step(vCloth.x, 2.5);
  vec3 loose = clothRelief(p * vec3(13.0, 4.5, 13.0)).xyz * vec3(13.0, 4.5, 13.0);
  vec3 pulled = clothRelief(vec3(p.x * 16.0, p.y * 34.0 + p.z * 16.0, p.z * 9.0)).xyz;
  return loose * 0.012
    + vec3(pulled.x * 16.0, pulled.y * 34.0, pulled.y * 16.0 + pulled.z * 9.0) * (0.0035 + 0.011 * max(elbow, legs * knee));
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
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${lit ? '' : BENT}${PLACED}`);
    if (!lit) return;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>\n${BENT}objectNormal = turn * (objectNormal / size);`
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
         ivec2 dyeAt = ivec2(${BONES * 3} + int(dye + 0.5), int(row + 0.5));
         vColor.rgb *= texelFetch(ledger, dyeAt, 0).rgb;
         ${fine ? `vCut = position;\nvCloth = vec2(dye, texelFetch(ledger, ivec2(${LEDGER_WIDTH - 1}, dyeAt.y), 0).x);` : ''}`
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.4;'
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
         vec3 clothSlope = clothFolds(vCut);
         float clothRough = 0.92;
         float mottle = clothRelief(vCut * 90.0).w;
         bool fur = vCloth.y > 4.5;
         if (fur) {
           vec4 tuft = clothRelief(vCut * vec3(70.0, 70.0, 22.0));
           float hairs = tuft.w * 0.65 + mottle * 0.35;
           cloth = 1.0 - step(3.5, vCloth.x) * step(vCloth.x, 4.5);
           coat = 0.0;
           clothSlope = tuft.xyz * vec3(70.0, 70.0, 22.0) * 0.0045;
           diffuseColor.rgb *= mix(1.0, 0.7 + 0.55 * hairs, cloth);
         }
         diffuseColor.rgb *= mix(1.0, 0.9 + 0.2 * mottle, cloth * clamp(0.008 / grain, 0.0, 1.0));
         if (coat > 0.5) {
           if (vCloth.y > 3.5) {
             float wave = sin(vCut.y * 41.0);
             float seam = 1.0 - abs(wave);
             clothSlope.y += 0.72 * pow(seam, 1.4) * sign(wave) * cos(vCut.y * 41.0);
             diffuseColor.rgb *= 1.03 - 0.34 * pow(seam, 5.0) * clamp(0.02 / grain, 0.0, 1.0);
             clothRough = 0.62;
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
           normal = clothBump(normal, -vViewPosition, clothSlope * clamp(0.02 / grain, 0.0, 1.0), vCut);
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
  const worn = underRoof(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      side: THREE.DoubleSide,
      shadowSide: THREE.BackSide,
    })
  );
  const cloth = posed(worn, ledger, true, fine);
  const shadow = posed(new THREE.MeshDepthMaterial(), ledger, false, false);
  cloth.addEventListener('dispose', () => {
    shadow.dispose();
    ledger.dispose();
  });
  return { cloth, shadow };
}

export const OWN = 8;
export const IRIS = 16;

export function skinMaterial() {
  const skin = underRoof(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }));
  return patchMaterial(skin, 'figure:skin', (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
       if (color.r >= ${IRIS.toFixed(1)}) {
         #ifdef USE_INSTANCING_COLOR
           float eye = instanceColor.g > 0.3 ? fract(instanceColor.b * 37.0) : 0.0;
         #else
           float eye = 0.0;
         #endif
         vColor.rgb = (color - ${IRIS.toFixed(1)}) * (eye > 0.66 ? vec3(0.15, 0.27, 0.4) : eye > 0.46 ? vec3(0.2, 0.28, 0.16) : vec3(0.24, 0.12, 0.055));
       } else if (color.r >= ${OWN.toFixed(1)}) vColor.rgb = color - ${OWN.toFixed(1)};`
    );
  });
}

export function hairMaterial(fine: boolean) {
  const material = underRoof(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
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
         vec3 loose = clothRelief(vCut * vec3(9.0, 3.6, 9.0)).xyz * vec3(9.0, 3.6, 9.0);
         vec3 pulled = clothRelief(vec3(vCut.x * 15.0, vCut.y * 27.0 + vCut.z * 13.0, vCut.z * 8.0)).xyz;
         float ply = (vCut.x + vCut.y + vCut.z) * 1500.0;
         float fine = clamp(0.001 / grain - 0.8, 0.0, 1.0);
         vec3 slope = loose * 0.013
           + vec3(pulled.x * 15.0, pulled.y * 27.0, pulled.y * 13.0 + pulled.z * 8.0) * 0.0045
           + vec3(cos(ply) * 0.18 * fine);
         diffuseColor.rgb *= (0.9 + 0.2 * clothRelief(vCut * 80.0).w) * (1.0 + 0.1 * sin(ply) * fine);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         normal = clothBump(normal, -vViewPosition, slope, vCut);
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
         vec2 away = vec2(vCut.x, vCut.z + 0.01);
         float reach = max(length(away), 0.02);
         away /= reach;
         float apart = max(length(fwidth(vCut)), 1e-4);
         vec4 lock = clothRelief(vec3(away.x * 11.0, vCut.y * 7.0, away.y * 11.0));
         vec4 single = clothRelief(vec3(away.x * 38.0, vCut.y * 13.0 + 5.0, away.y * 38.0));
         float thick = clamp(0.0035 / apart - 0.4, 0.0, 1.0);
         float thin = clamp(0.0011 / apart - 0.4, 0.0, 1.0);
         diffuseColor.rgb *= 1.0 + 0.2 * (lock.w - 0.5) * thick + 0.24 * (single.w - 0.5) * thin;
         vec2 comb = lock.xz * 11.0 * 0.0022 * thick + single.xz * 38.0 * 0.0004 * thin;
         comb = (comb - away * dot(comb, away)) / reach;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = clothBump(normal, -vViewPosition, vec3(comb.x, 0.0, comb.y), vCut);'
      );
  });
}
