import * as THREE from 'three';
import { patchMaterial } from './material-patch';
import { driftTexture, holdTextures } from './relief-shader';
import { makeRng } from './rng';
import { ROAD_HALF } from './street-plan';

/** Pass the same object to `reflectsStreet`, or its mirror stays empty. */
export interface WetUniforms {
  [name: string]: THREE.IUniform;
  mirror: THREE.IUniform<THREE.CubeTexture | null>;
  /** The eye, mirrored below the road. */
  mirrorEye: THREE.IUniform<THREE.Vector3>;
  mirrorReady: THREE.IUniform<number>;
  wetPlace: THREE.IUniform<THREE.Vector2>;
}

const HELPERS = `
  uniform samplerCube mirror;
  uniform vec3 mirrorEye;
  uniform float mirrorReady;
  uniform float wetness;
  uniform sampler2D wetDrift;
  uniform vec2 wetPlace;

  float wetGrit(vec2 p) {
    vec3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float wetRun(float across, float along) {
    float gutter = (1. - smoothstep(.1, .75, ${ROAD_HALF.toFixed(2)} - across)) * step(across, ${(ROAD_HALF + 0.02).toFixed(2)});
    vec2 ruts = (across - vec2(1.62, 3.3)) * 3.2;
    return (gutter * .2 + dot(exp(-ruts * ruts), vec2(.085))) * smoothstep(${(ROAD_HALF + 0.4).toFixed(2)}, ${(ROAD_HALF + 2.6).toFixed(2)}, along);
  }`;

const FILL = `
  vec3 wetToEye = (vec4(vViewPosition, 0.) * viewMatrix).xyz;
  vec3 wetAt = cameraPosition - wetToEye;
  float wetAway = length(wetToEye);
  wetToEye /= wetAway;
  vec3 wetUp = inverseTransformDirection(normalize(vNormal), viewMatrix);
  float wetLevel = smoothstep(.75, .95, wetUp.y);
  float wetFar = smoothstep(7., 30., wetAway);
  vec4 wetWide = texture2D(wetDrift, wetAt.xz / 21. + wetPlace);
  vec4 wetNear = texture2D(wetDrift, wetAt.zx / 6.3 - wetPlace);
  float wetBasin = wetWide.r * .58 + wetNear.b * .42;
  #ifdef GROUND_RELIEF
    wetBasin += min(.15, (1. - groundPolish) * .8) + (.45 - groundSkin.a) * .14 * (1. - wetFar);
    vec2 wetCross = abs(wetAt.xz);
    wetBasin += groundShow.w * max(wetRun(wetCross.x, wetCross.y), wetRun(wetCross.y, wetCross.x));
  #endif
  float wetBrim = .68 - .1 * wetness;
  float wetPool = smoothstep(wetBrim - .02 - .05 * wetFar, wetBrim + .035 + .1 * wetFar, wetBasin);
  wetPool *= wetLevel * (1. - .8 * wetFar) * step(.01, wetness);
  float wetDamp = smoothstep(.3, .6, wetBasin) * wetLevel * wetness;
  diffuseColor.rgb *= (1. - .42 * wetDamp) * (1. - .45 * wetPool);
  #include <alphamap_fragment>`;

const SMOOTH = `
  roughnessFactor = mix(max(roughnessFactor, .44 + .2 * wetNear.g), .07, wetPool);
  #include <metalnessmap_fragment>`;

const LEVEL = `
  normal = normalize(mix(normal, nonPerturbedNormal, max(wetPool, .5 * wetDamp)));
  #include <clearcoat_normal_fragment_begin>`;

const REFLECT = `
  vec2 wetRipple = (texture2D(wetDrift, wetAt.xz * .83).rg - .5) * .02;
  if (wetLevel * wetness * mirrorReady > 0.) {
    vec3 wetGrain = inverseTransformDirection(normal, viewMatrix) - wetUp;
    vec2 wetSlope = mix(wetGrain.xz * .7, wetRipple, wetPool);
    vec3 wetNormal = normalize(vec3(wetSlope.x, 1., wetSlope.y));
    float wetSpread = mix(mix(.2, .13, wetDamp), .006, wetPool);
    float wetBlur = mix(mix(4.6, 3.6, wetDamp), .8, wetPool);
    vec2 wetSight = normalize(wetToEye.xz + 1e-4);
    float wetJitter = (wetGrit(gl_FragCoord.xy) - .5) * .4;
    vec3 wetSeen = vec3(0.);
    float wetWeights = 0.;
    for (int i = -2; i <= 2; i++) {
      float lean = (float(i) + wetJitter) * wetSpread;
      vec3 ray = reflect(-wetToEye, normalize(wetNormal + vec3(wetSight.x, 0., wetSight.y) * lean));
      ray.y = max(abs(ray.y), .004);
      float share = exp(-.32 * float(i * i));
      wetSeen += min(textureLod(mirror, wetAt + ray * 16. - mirrorEye, wetBlur).rgb, vec3(12.)) * share;
      wetWeights += share;
    }
    wetSeen /= wetWeights;
    float wetFacing = max(dot(wetToEye, wetNormal), 0.);
    float wetTilt = mix(.28, .13, wetDamp);
    float wetFilm = .03 + 1.1 * pow(max(0., 1. - wetFacing - wetTilt), 4.) * (1. - .55 * wetFar);
    wetFilm *= wetness * (.35 + 1.3 * smoothstep(.3, .75, wetNear.g * .5 + wetWide.b * .5));
    wetFilm *= 1. + 1.6 * smoothstep(.5, 1.5, max(wetSeen.r, max(wetSeen.g, wetSeen.b)));
    float wetShine = mix(wetFilm, .022 + .93 * pow(max(0., 1. - wetFacing), 5.), wetPool) * wetLevel * mirrorReady;
    outgoingLight -= reflectedLight.indirectSpecular * wetLevel * mirrorReady;
    outgoingLight = mix(outgoingLight, wetSeen, wetShine);
  }
  #include <opaque_fragment>`;

export function wetUniforms(place = 0): WetUniforms {
  const rng = makeRng(place * 271 + 5);
  return {
    mirror: { value: null },
    mirrorEye: { value: new THREE.Vector3() },
    mirrorReady: { value: 0 },
    wetPlace: { value: new THREE.Vector2(rng(), rng()) },
  };
}

const PAINTED_GLOW = 200;

function onTheGround(set: THREE.Object3D, look: (part: THREE.Mesh, material: THREE.Material, box: THREE.Box3) => void) {
  const box = new THREE.Box3();
  set.updateWorldMatrix(true, true);
  set.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || Array.isArray(part.material)) return;
    const { material } = part;
    if (!(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.ShaderMaterial)) return;
    box.setFromObject(part);
    if (box.max.y - box.min.y <= 0.04 && box.max.y <= 0.5) look(part, material, box);
  });
}

export function wetLandmark(set: THREE.Object3D, uniforms: WetUniforms, wetness: number): void {
  onTheGround(set, (_, material) => {
    if (material instanceof THREE.MeshStandardMaterial && !material.transparent && material.roughness < 0.55)
      wetGround(material, uniforms, wetness);
  });
}

export function hidePaintedReflections(set: THREE.Object3D): void {
  onTheGround(set, (part, material, { min, max }) => {
    if (material.blending !== THREE.AdditiveBlending || min.y >= 0.1) return;
    if ((max.x - min.x) * (max.z - min.z) > PAINTED_GLOW) part.visible = false;
  });
}

export function wetGround(material: THREE.Material, uniforms: WetUniforms, wetness: number): void {
  const drift = driftTexture();
  holdTextures(material, { wetDrift: drift });
  patchMaterial(material, 'wet-ground', (shader) => {
    Object.assign(shader.uniforms, uniforms, { wetness: { value: wetness }, wetDrift: { value: drift } });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HELPERS}`)
      .replace('#include <alphamap_fragment>', FILL)
      .replace('#include <metalnessmap_fragment>', SMOOTH)
      .replace('#include <clearcoat_normal_fragment_begin>', LEVEL)
      .replace('#include <opaque_fragment>', REFLECT);
  });
}
