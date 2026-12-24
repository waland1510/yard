import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { patchMaterial } from './material-patch';
import { MeshBatch } from './mesh-batch';

export type Spot = readonly [number, number, number];

/** `FINISH` below tests for these numbers. */
const STUFF = {
  paint: 0,
  moquette: 1,
  hide: 2,
  wood: 3,
  metal: 4,
  rubber: 5,
  cloth: 6,
  planks: 7,
} as const;
type Stuff = keyof typeof STUFF;

const LAMPS = 4;

/** Not a scene light: one more of those would make three recompile the whole street. */
export interface CabinLight {
  sky: { value: THREE.Color };
  road: { value: THREE.Color };
  air: { value: THREE.Color };
  lampAt: { value: THREE.Vector4[] };
  lampHue: { value: THREE.Color[] };
  passAt: { value: THREE.Vector3 };
  passHue: { value: THREE.Color };
  /** 1 on an open deck, 0 behind a windscreen. */
  open: { value: number };
}

export function cabinLight(
  lamps: readonly { at: Spot; reach: number; colour: number; power: number }[],
  open = 0
): CabinLight {
  const each = Array.from({ length: LAMPS }, (_, i) => lamps[i]);
  return {
    sky: { value: new THREE.Color() },
    road: { value: new THREE.Color() },
    air: { value: new THREE.Color() },
    lampAt: { value: each.map((lamp) => new THREE.Vector4(...(lamp?.at ?? [0, 0, 0]), lamp?.reach ?? 1)) },
    lampHue: { value: each.map((lamp) => new THREE.Color(lamp?.colour ?? 0).multiplyScalar(lamp?.power ?? 0)) },
    passAt: { value: new THREE.Vector3(0, 9, 0) },
    passHue: { value: new THREE.Color(0) },
    open: { value: open },
  };
}

const NOISE = /* glsl */ `
float cabHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float cabNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(cabHash(i), cabHash(i + o.yxx), f.x), mix(cabHash(i + o.xyx), cabHash(i + o.yyx), f.x), f.y),
    mix(mix(cabHash(i + o.xxy), cabHash(i + o.yxy), f.x), mix(cabHash(i + o.xyy), cabHash(i + o.yyy), f.x), f.y),
    f.z
  );
}`;

const SHADE = /* glsl */ `
varying vec3 vCabAt;
varying vec3 vCabFace;
varying vec2 vCabStuff;
uniform vec3 cabSky;
uniform vec3 cabRoad;
uniform vec3 cabAir;
uniform vec4 cabLampAt[${LAMPS}];
uniform vec3 cabLampHue[${LAMPS}];
uniform vec3 cabPassAt;
uniform vec3 cabPassHue;
uniform float cabOpen;
${NOISE}
vec2 cabFlat(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.xz : p.xy;
}
vec3 cabMoquette(vec2 q, vec3 base, float grain) {
  vec2 cell = q / vec2(0.074, 0.058);
  cell.x += 0.5 * mod(floor(cell.y), 2.0);
  vec2 f = abs(fract(cell) - 0.5);
  float odd = mod(floor(cell.x) + 2.0 * floor(cell.y), 3.0);
  float edge = grain / 0.05 + 0.03;
  float gem = 1.0 - smoothstep(0.3 - edge, 0.3 + edge, f.x + f.y);
  float heart = 1.0 - smoothstep(0.13 - edge, 0.13 + edge, f.x + f.y);
  float bar = (1.0 - smoothstep(0.045, 0.045 + edge, abs(f.y - 0.42))) * smoothstep(0.1, 0.1 + edge, f.x);
  vec3 one = odd < 0.5 ? vec3(0.34, 0.03, 0.025) : odd < 1.5 ? vec3(0.42, 0.2, 0.03) : vec3(0.03, 0.17, 0.16);
  vec3 dyed = mix(base, one, gem);
  dyed = mix(dyed, vec3(0.46, 0.4, 0.28), heart);
  return mix(dyed, vec3(0.2, 0.24, 0.32), bar * 0.8);
}
vec3 cabGlow(vec3 at, vec3 n, vec3 v, float gloss) {
  vec3 bounce = reflect(-v, n);
  float deep = mix(0.3, 1.0, smoothstep(-0.95, 0.25, at.y));
  float ahead = clamp(dot(n, vec3(0.0, 0.42, -0.907)) * 0.62 + 0.38, 0.0, 1.0);
  vec3 lit = cabAir * deep * (0.72 + 0.28 * n.y) + cabSky * ahead * ahead * deep + cabRoad * max(0.0, 0.25 - n.y * 0.3 - n.z * 0.45);
  lit = mix(lit, cabSky * (0.42 + 0.3 * n.y + 0.16 * n.z) + cabRoad * (0.24 - 0.2 * n.y), cabOpen);
  float pane = (1.0 - smoothstep(-0.6, -0.25, bounce.z)) * smoothstep(-0.2, 0.05, bounce.y) * (1.0 - smoothstep(0.3, 0.75, bounce.y));
  vec3 shine = cabSky * mix(pane * 0.9, 0.7 * smoothstep(-0.1, 0.5, bounce.y), cabOpen) + cabAir * 0.35;
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 way = cabLampAt[i].xyz - at;
    float far = length(way);
    way /= far;
    float fall = 1.0 / (1.0 + pow(far / cabLampAt[i].w, 2.0) * 4.0);
    lit += cabLampHue[i] * fall * clamp(dot(n, way) * 0.75 + 0.25, 0.0, 1.0);
    shine += cabLampHue[i] * fall * pow(max(dot(bounce, way), 0.0), mix(6.0, 90.0, gloss)) * mix(0.4, 2.6, gloss);
  }
  vec3 across = cabPassAt - at;
  float away = length(across);
  across /= away;
  lit += cabPassHue * clamp(dot(n, across) * 0.8 + 0.2, 0.0, 1.0) / (1.0 + away * away * 0.35);
  shine += cabPassHue * pow(max(dot(bounce, across), 0.0), mix(8.0, 60.0, gloss)) * 1.4 / (1.0 + away * 0.4);
  float graze = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
  return diffuseCab * lit + shine * gloss * mix(0.055, 1.0, graze * gloss);
}`;

const FINISH = /* glsl */ `
#include <color_fragment>
{
  vec3 cabN = normalize(vCabFace);
  vec3 cabV = normalize(cameraCab - vCabAt);
  // Not by cabV: the eye is at the origin only for parts that stay put, and gulls fly.
  if (dot(cabN, cross(dFdx(vCabAt), dFdy(vCabAt))) < 0.0) cabN = -cabN;
  float cabKind = floor(vCabStuff.y + 0.5);
  float cabGloss = vCabStuff.x;
  float cabGrain = max(length(fwidth(vCabAt)), 1e-5);
  float cabFine = clamp(0.0016 / cabGrain, 0.0, 1.0);
  vec3 cabHue = diffuseColor.rgb;
  float cabSoil = cabNoise(vCabAt * 7.0) * 0.6 + cabNoise(vCabAt * 21.0) * 0.4;
  vec2 cabQ = cabFlat(vCabAt, cabN);
  if (cabKind == 1.0) {
    cabHue = cabMoquette(cabQ, cabHue, cabGrain);
    float pile = cabNoise(vCabAt * 620.0) - 0.5;
    cabHue *= 0.86 + 0.24 * cabSoil + 0.55 * pile * cabFine;
    cabN = normalize(cabN + (vec3(cabNoise(vCabAt * 260.0), cabNoise(vCabAt * 260.0 + 9.0), cabNoise(vCabAt * 260.0 + 17.0)) - 0.5) * 0.35 * cabFine);
    cabHue *= 1.0 + 0.7 * pow(1.0 - clamp(dot(cabN, cabV), 0.0, 1.0), 3.0);
  } else if (cabKind == 2.0) {
    float crease = cabNoise(vCabAt * vec3(34.0, 60.0, 34.0));
    float pore = cabNoise(vCabAt * 330.0) - 0.5;
    cabHue *= 0.8 + 0.22 * cabSoil + 0.18 * crease + 0.3 * pore * cabFine;
    cabGloss *= 0.65 + 0.5 * crease;
    cabN = normalize(cabN + vec3(pore, cabNoise(vCabAt * 330.0 + 5.0) - 0.5, crease - 0.5) * 0.2 * cabFine);
  } else if (cabKind == 3.0) {
    float ring = cabNoise(vCabAt * vec3(3.0, 46.0, 46.0)) * 0.6 + cabNoise(vCabAt * vec3(9.0, 160.0, 160.0)) * 0.4;
    cabHue *= 0.62 + 0.72 * ring;
  } else if (cabKind == 4.0) {
    float brushed = cabNoise(vCabAt * vec3(240.0, 26.0, 240.0)) - 0.5;
    cabHue *= 0.92 + 0.14 * cabSoil + 0.16 * brushed * cabFine;
    cabHue *= 0.45 + 0.65 * smoothstep(-0.6, 0.9, reflect(-cabV, cabN).y);
  } else if (cabKind == 5.0) {
    cabHue *= 0.75 + 0.4 * cabSoil;
  } else if (cabKind == 6.0) {
    float twill = sin((vCabAt.x + vCabAt.y + vCabAt.z) * 1300.0) * clamp(0.0011 / cabGrain - 0.6, 0.0, 1.0);
    float fold = cabNoise(vCabAt * vec3(15.0, 26.0, 15.0));
    cabHue *= 0.82 + 0.3 * fold + 0.1 * twill + 0.12 * (cabNoise(vCabAt * 210.0) - 0.5);
    cabN = normalize(cabN + vec3(fold - 0.5, cabNoise(vCabAt * 24.0 + 7.0) - 0.5, 0.0) * 0.3);
    cabHue *= 1.0 + 0.5 * pow(1.0 - clamp(dot(cabN, cabV), 0.0, 1.0), 3.0);
  } else if (cabKind == 7.0) {
    float board = vCabAt.x / 0.105;
    float seam = smoothstep(0.03, 0.07 + cabGrain * 4.0, abs(fract(board) - 0.5) * -1.0 + 0.5);
    float streak = cabNoise(vec3(vCabAt.x * 90.0, 0.0, vCabAt.z * 5.0));
    cabHue *= (0.7 + 0.3 * cabHash(vec3(floor(board), 3.0, 1.0)) + 0.3 * streak) * mix(0.25, 1.0, seam);
  } else {
    cabHue *= 0.88 + 0.2 * cabSoil;
  }
  diffuseCab = cabHue;
  diffuseColor.rgb = cabGlow(vCabAt, cabN, cabV, cabGloss);
}`;

const paints = (light: CabinLight) => (shader: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, {
    cabSky: light.sky,
    cabRoad: light.road,
    cabAir: light.air,
    cabLampAt: light.lampAt,
    cabLampHue: light.lampHue,
    cabPassAt: light.passAt,
    cabPassHue: light.passHue,
    cabOpen: light.open,
  });
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nvarying vec3 vCabAt;\nvarying vec3 vCabFace;\nvarying vec2 vCabStuff;'
    )
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvCabAt = position;\nvCabFace = normal;\nvCabStuff = uv;'
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nvec3 diffuseCab;\nconst vec3 cameraCab = vec3(0.0);\n${SHADE}`)
    .replace('#include <color_fragment>', FINISH);
};

function coachwork(light: CabinLight) {
  return patchMaterial(
    new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }),
    'cabin',
    paints(light)
  );
}

interface Look {
  stuff?: Stuff;
  gloss?: number;
}

const WHITE = new THREE.Color(1, 1, 1);
const SIZE = new THREE.Vector3(1, 1, 1);

/** The eye sits at the origin and looks along -Z. */
export class CabinKit {
  private readonly solid = new MeshBatch();
  private readonly shining = new MeshBatch();
  private readonly spare: THREE.BufferGeometry[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly hue = new THREE.Color();

  shape(
    geometry: THREE.BufferGeometry,
    colour: THREE.ColorRepresentation,
    [x, y, z]: Spot = [0, 0, 0],
    { stuff = 'paint', gloss = 0.3 }: Look = {},
    turn: Spot = [0, 0, 0],
    size: Spot | number = 1
  ) {
    this.spare.push(geometry);
    const scale = typeof size === 'number' ? SIZE.setScalar(size) : SIZE.set(...size);
    this.matrix.compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      scale
    );
    const kind = STUFF[stuff];
    this.solid.add(geometry, this.matrix, this.hue.set(colour), [gloss, kind, gloss, kind]);
    return this;
  }

  block(size: Spot, colour: THREE.ColorRepresentation, at: Spot, look?: Look, turn?: Spot, edge = 0.012) {
    const round = Math.min(edge, Math.min(...size) * 0.45);
    return this.shape(new RoundedBoxGeometry(...size, 2, round), colour, at, look, turn);
  }

  pipe(points: readonly Spot[], radius: number, colour: THREE.ColorRepresentation, look?: Look, sides = 10) {
    const path =
      points.length === 2
        ? new THREE.LineCurve3(new THREE.Vector3(...points[0]), new THREE.Vector3(...points[1]))
        : new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return this.shape(
      new THREE.TubeGeometry(path, points.length === 2 ? 1 : points.length * 6, radius, sides),
      colour,
      [0, 0, 0],
      look
    );
  }

  painted(geometry: THREE.BufferGeometry, look: Look) {
    return this.shape(geometry, WHITE, [0, 0, 0], look);
  }

  glow(geometry: THREE.BufferGeometry, colour: THREE.ColorRepresentation, power: number, at: Spot, turn?: Spot) {
    this.spare.push(geometry);
    this.matrix.compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(turn ?? [0, 0, 0]))),
      SIZE.setScalar(1)
    );
    this.shining.add(geometry, this.matrix, this.hue.set(colour).multiplyScalar(power));
    return this;
  }

  raise(light: CabinLight): THREE.Mesh[] {
    const made: THREE.Mesh[] = [];
    if (!this.solid.empty) made.push(new THREE.Mesh(this.solid.geometry(), coachwork(light)));
    if (!this.shining.empty) {
      made.push(
        new THREE.Mesh(this.shining.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))
      );
    }
    for (const geometry of this.spare) geometry.dispose();
    this.spare.length = 0;
    for (const mesh of made) mesh.frustumCulled = false;
    return made;
  }
}
