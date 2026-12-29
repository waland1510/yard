import * as THREE from 'three';
import { underRoof } from './ground-cover';
import { patchMaterial } from './material-patch';
import { markWater } from './mesh-flags';
import { driftTexture, holdTextures } from './relief-shader';
import { MIRROR_FACE, reflectsStreet } from './street-mirror';
import { STEEPEST, waveTexture } from './water-waves';
import { wetUniforms } from './wet-ground';

export interface Vessel {
  /** Across, depth, heading and size, kept up to date by its owner. */
  track: THREE.Vector4;
  /** Half its length, half its beam and its height, for a size of one. */
  hull: readonly [number, number, number];
  /** 0 for a hull built along +X, -PI / 2 for one along +Z, if the heading is its `rotation.y`. */
  turn?: number;
  paint: THREE.ColorRepresentation;
  cabin?: THREE.Color;
  wake?: number;
}

export interface OpenWater {
  body: THREE.ColorRepresentation;
  /** Metres from the eye to what stands around the water and is seen in it. */
  bank: number;
  chop: number;
  /** Across and in depth, in metres a second. */
  flow?: readonly [number, number];
  time?: THREE.IUniform<number>;
  glow?: THREE.Color;
  /** Across, depth, the radius of the ring where the water lands, and its width. */
  splashes?: readonly (readonly [number, number, number, number])[];
  vessels?: Readonly<Record<string, Vessel>>;
  /** Across, depth, and half the width and depth of whatever stands in the current. */
  piers?: readonly (readonly [number, number, number, number])[];
  /** `glsl` defines `vec3 waterLights(vec2 at, float ray, float rise, vec2 tilt)`; ray, rise per metre of depth. */
  lights?: { glsl: string; uniforms: Record<string, THREE.IUniform> };
  /** `at` is metres across and up for each metre of depth. */
  disc?: { at: readonly [number, number]; glow: THREE.Color };
}

export interface WaterMaterial extends THREE.MeshStandardMaterial {
  uniforms: Record<string, THREE.IUniform> & { time: THREE.IUniform<number> };
}

export const TIDEWAY = 0x4a4632;
export const NIGHT_TIDE = 0x0d1526;

const VARYINGS = `
  varying vec3 waterAt;
  varying vec3 waterEye;
  varying vec2 waterTurn;`;

const HELPERS = `
  ${VARYINGS}
  uniform float time;
  uniform sampler2D waterWaves;
  uniform sampler2D waterDrift;
  uniform vec4 waterShape;
  uniform samplerCube mirror;
  uniform float mirrorReady;

  vec2 waterSlope(vec2 p) {
    vec2 run = waterShape.zw * time;
    vec2 swell = texture2D(waterWaves, (p - run) / 27. + vec2(.009, .023) * time).rg - .5;
    vec2 chop = texture2D(waterWaves, (p.yx - run.yx * 1.2) / 10.3 + vec2(-.037, .021) * time).ab - .5;
    vec2 ripple = texture2D(waterWaves, (p - run * .8) / 3.7 + vec2(.031, -.067) * time).ba - .5;
    return (swell * .8 + chop * .7 + ripple * .3) * ${(2 * STEEPEST).toFixed(2)} * waterShape.x;
  }

  vec3 waterWorld(vec3 v) {
    return vec3(v.x * waterTurn.x - v.z * waterTurn.y, v.y, v.x * waterTurn.y + v.z * waterTurn.x);
  }

  vec3 waterPicture(vec3 ray, float blur) {
    vec3 away = waterAt - waterEye;
    float a = dot(ray.xz, ray.xz) + 1e-4;
    float b = dot(away.xz, ray.xz);
    float reach = (sqrt(max(b * b - a * (dot(away.xz, away.xz) - waterShape.y * waterShape.y), 0.)) - b) / a;
    vec3 hit = away + ray * clamp(reach, 1., 400.);
    hit.y += waterEye.y * 2.;
    vec3 sky = vec3(.02);
    #if defined(USE_FOG) && defined(FOG_EXP2)
      if (mirrorReady < 1.) sky = hazeTowards(waterWorld(ray));
    #elif defined(USE_FOG)
      sky = fogColor;
    #endif
    if (mirrorReady > 0.) sky = min(textureLod(mirror, waterWorld(hit), blur).rgb, vec3(14.));
    return sky;
  }

  float waterPier(vec4 pier, vec2 p) {
    vec2 rel = p - pier.xy;
    float around = length(max(abs(rel) - pier.zw, 0.));
    vec2 way = normalize(waterShape.zw + vec2(1e-4, 0.));
    float behind = dot(rel, way) - dot(abs(way), pier.zw);
    float aside = abs(dot(rel, vec2(-way.y, way.x))) - dot(abs(way.yx), pier.zw);
    float trail = smoothstep(-1., 1.5, behind) * (1. - smoothstep(3., 26., behind)) * (1. - smoothstep(0., 1.1 + behind * .09, abs(aside)));
    return max(1. - smoothstep(0., 1., around), trail * .75);
  }

  void waterSplash(vec4 ring, vec2 p, inout vec2 tilt, inout float foam) {
    vec2 rel = p - ring.xy;
    float radius = length(rel);
    float off = abs(radius - ring.z);
    tilt += rel / max(radius, .05) * cos(off * 21. - time * 9.) * .2 * exp(-off * 2.2 / ring.w);
    foam = max(foam, 1. - smoothstep(0., ring.w * 1.6, off));
  }

  float waterWake(vec4 track, vec4 hull, vec2 p) {
    vec2 rel = (p - track.xy) / max(track.w, .01);
    vec2 bow = vec2(cos(track.z + hull.w), sin(track.z + hull.w));
    float astern = -dot(rel, bow);
    float aside = abs(dot(rel, vec2(-bow.y, bow.x)));
    float arm = (1. - smoothstep(0., .5 + astern * .05, abs(aside - hull.y - .3 * (astern + hull.x)))) * smoothstep(-hull.x, 0., astern);
    float churn = (1. - smoothstep(0., hull.y * (1.1 + astern * .02), aside)) * smoothstep(hull.x * .7, hull.x * 1.1, astern);
    return (arm * .7 + churn) * (1. - smoothstep(hull.x, hull.x * 8., astern)) * step(.02, track.w);
  }

  vec4 waterHull(vec4 track, vec4 hull, vec3 paint, vec3 cabin, vec2 p, vec3 ray, vec2 tilt) {
    vec2 dir = normalize(vec2(ray.x, -ray.z) + 1e-5);
    vec2 rel = track.xy - p;
    float ahead = dot(rel, dir);
    vec2 bow = vec2(cos(track.z + hull.w), sin(track.z + hull.w));
    float broad = (hull.x * abs(bow.y * dir.x - bow.x * dir.y) + hull.y) * track.w;
    float aside = abs(dot(rel, vec2(-dir.y, dir.x)) + tilt.x * 3.);
    float up = max(0., ahead) * ray.y / max(length(ray.xz), .02) / max(track.w, .01) / hull.z;
    float shape = (1. - smoothstep(broad - .2, broad + .3, aside)) * smoothstep(-1., .4, ahead) * (1. - smoothstep(.8, 1.15, up));
    float lit = smoothstep(.36, .46, up) * (1. - smoothstep(.72, .86, up));
    return vec4(paint * .5 + cabin * lit, shape * step(.02, track.w) * exp(-max(0., ahead - hull.x) * .16));
  }`;

const SEA = `#include <color_fragment>
  vec3 waterToEye = waterEye - waterAt;
  float waterAway = length(waterToEye);
  waterToEye /= waterAway;
  vec2 waterSpot = vec2(waterAt.x, -waterAt.z);
  vec2 waterTilt = waterSlope(waterSpot);
  float waterRough = waterShape.x * mix(.3, 1.15, smoothstep(3., 60., waterAway));
  float waterSilt = texture2D(waterDrift, waterSpot * vec2(.011, .019) - waterShape.zw * time * .01).r;
  diffuseColor.rgb *= .72 + .56 * waterSilt + waterTilt.y * 1.4;
  float waterFoam = 0.;`;

const FOAM = `
  float waterLace = texture2D(waterDrift, waterSpot * .23 - waterShape.zw * time * .2).b * .5
    + texture2D(waterDrift, waterSpot.yx * .71 + waterTilt * .1 - waterShape.wz * time * .5).g * .5;
  waterFoam *= smoothstep(.62 - .3 * waterFoam, .78 - .2 * waterFoam, waterLace + .12);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .55, .5), waterFoam);`;

const reflections = (others: string) => `
  vec2 waterSight = waterToEye.xz / max(length(waterToEye.xz), 1e-3);
  vec2 waterLean = vec2(waterTilt.x, -waterTilt.y);
  vec3 waterUp = normalize(vec3(waterLean.x, 1., waterLean.y));
  float waterFacing = clamp(dot(waterToEye, waterUp), 0., 1.);
  float waterMirror = .025 + .95 * pow(1. - min(1., waterFacing + waterRough * .4), 4.2);
  waterMirror *= 1. - .8 * waterFoam;
  float waterGrain = (texture2D(waterWaves, waterSpot.yx / 1.7 + time * .11).r - .5) * 1.6;
  vec3 waterSeen = vec3(0.);
  vec3 waterRay = reflect(-waterToEye, waterUp);
  float waterBlur = max(mix(.4, 2.4, smoothstep(2., 50., waterAway)), log2(1. + length(fwidth(waterRay)) * ${(MIRROR_FACE / 2).toFixed(1)}));
  for (int i = 0; i < 6; i++) {
    float lean = (float(i) - 1.8 + waterGrain) * waterRough * .4;
    vec3 ray = reflect(-waterToEye, normalize(waterUp + vec3(waterSight.x, 0., waterSight.y) * lean));
    ray.y = max(abs(ray.y), .012);
    vec3 seen = waterPicture(ray, waterBlur);
    ${others}
    waterSeen += seen * (i == 0 || i == 5 ? .09 : .205);
  }`;

const OUTGOING = `
  outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1. - waterMirror)
    + totalEmissiveRadiance * (.45 + 1.1 * waterSilt + waterTilt.x * 2. + waterFoam) * (1. - waterMirror)
    + reflectedLight.directSpecular * (1. - waterFoam) * (1. - mirrorReady) + waterSeen * waterMirror;
  #include <opaque_fragment>`;

/** For the high tier. `surface` must be level and in the metres of its set, with depth towards -z. */
export function openWater(name: string, surface: THREE.BufferGeometry, options: OpenWater) {
  const {
    body,
    bank,
    chop,
    flow = [0.12, 0],
    time = { value: 0 },
    glow,
    piers = [],
    splashes = [],
    lights,
    disc,
  } = options;
  const vessels = Object.entries(options.vessels ?? {});
  const [waves, drift] = [waveTexture(), driftTexture()];
  const reflection = wetUniforms();
  const uniforms: WaterMaterial['uniforms'] = {
    time,
    waterWaves: { value: waves },
    waterDrift: { value: drift },
    waterShape: { value: new THREE.Vector4(chop, bank, flow[0], flow[1]) },
    waterPiers: { value: piers.map((pier) => new THREE.Vector4(...pier)) },
    waterSplashes: { value: splashes.map((ring) => new THREE.Vector4(...ring)) },
    ...lights?.uniforms,
  };
  for (const [key, { track, hull, turn = 0, paint, cabin, wake = 1 }] of vessels) {
    uniforms[key] = { value: track };
    uniforms[`${key}Hull`] = { value: new THREE.Vector4(...hull, turn) };
    uniforms[`${key}Paint`] = { value: new THREE.Color(paint) };
    uniforms[`${key}Cabin`] = { value: cabin ?? new THREE.Color(0) };
    uniforms[`${key}Wake`] = { value: wake };
  }
  const declared = vessels.map(
    ([key]) => `uniform vec4 ${key}, ${key}Hull; uniform vec3 ${key}Paint, ${key}Cabin; uniform float ${key}Wake;`
  );
  const others = vessels.map(
    ([key]) => `{
      vec4 hull = waterHull(${key}, ${key}Hull, ${key}Paint, ${key}Cabin, waterSpot, ray, waterTilt);
      seen = mix(seen, hull.rgb, hull.a);
    }`
  );
  if (disc) {
    uniforms.waterDisc = { value: new THREE.Vector2(...disc.at) };
    uniforms.waterDiscGlow = { value: disc.glow };
    declared.push('uniform vec2 waterDisc; uniform vec3 waterDiscGlow;');
    others.unshift('seen += waterDiscGlow * exp(-length(ray.xy / max(.05, -ray.z) - waterDisc) * 11.);');
  }
  if (lights)
    others.unshift('seen += waterLights(waterSpot, ray.x / max(.05, -ray.z), ray.y / max(.05, -ray.z), waterTilt);');
  const material: WaterMaterial = Object.assign(
    new THREE.MeshStandardMaterial({ color: body, emissive: glow ?? 0, envMapIntensity: 0 }),
    { uniforms }
  );
  material.name = name;
  underRoof(material);
  material.userData.surface = 'none';
  holdTextures(material, { waterWaves: waves, waterDrift: drift });
  const variant = [piers.length, splashes.length, ...vessels.map(([key]) => key), lights ? name : '', !!disc].join();
  patchMaterial(material, `open-water:${variant}`, (shader) => {
    Object.assign(shader.uniforms, uniforms, reflection);
    shader.vertexShader = shader.vertexShader.replace('void main() {', `${VARYINGS}\nvoid main() {`).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      waterAt = position;
      waterEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
      waterTurn = normalize(modelMatrix[0].xz);`
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `${piers.length ? `uniform vec4 waterPiers[${piers.length}];` : ''}
        ${splashes.length ? `uniform vec4 waterSplashes[${splashes.length}];` : ''}
        ${declared.join('\n')}
        ${HELPERS}
        ${lights?.glsl ?? ''}
        void main() {`
      )
      .replace(
        '#include <color_fragment>',
        `${SEA}
        ${splashes.map((_, i) => `waterSplash(waterSplashes[${i}], waterSpot, waterTilt, waterFoam);`).join('\n')}
        ${piers.map((_, i) => `waterFoam = max(waterFoam, waterPier(waterPiers[${i}], waterSpot));`).join('\n')}
        ${vessels.map(([key]) => `waterFoam = max(waterFoam, ${key}Wake * waterWake(${key}, ${key}Hull, waterSpot));`).join('\n')}
        ${FOAM}`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(.07 + waterRough * .8 + waterFoam, .07, 1.);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal = normalize((viewMatrix * vec4(waterWorld(vec3(waterTilt.x, 1., -waterTilt.y)), 0.)).xyz);`
      )
      .replace(
        '#include <opaque_fragment>',
        `${reflections(others.join('\n'))}
        ${OUTGOING}`
      );
  });
  const water = new THREE.Mesh(surface, material);
  water.name = name;
  markWater(water);
  water.receiveShadow = true;
  reflectsStreet(water, reflection);
  return water;
}
