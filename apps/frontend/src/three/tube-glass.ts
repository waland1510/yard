import * as THREE from 'three';
import { TUBE_CAR } from './room-tube';
import type { Span } from './saloon-kit';

interface Pane {
  x: number;
  along: Span;
  light: Span;
}

export function panesOf(panes: readonly Pane[]): THREE.BufferGeometry {
  const corners: number[] = [];
  const index: number[] = [];
  for (const { x, along, light } of panes) {
    const first = corners.length / 3;
    corners.push(x, light[0], along[0], x, light[0], along[1], x, light[1], along[1], x, light[1], along[0]);
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  made.setIndex(index);
  return made;
}

const VERTEX = /* glsl */ `
varying vec3 at;
void main() {
  at = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** `car` must have the measures of room-tube.ts. */
const FRAGMENT = /* glsl */ `
varying vec3 at;
uniform vec3 eye;
uniform float power;
uniform float half_;
float spread(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 car(vec3 from, vec3 way) {
  float reach = (-sign(at.x) * half_ - from.x) / way.x;
  vec3 hit = from + way * reach;
  if (hit.y > 2.14) {
    vec3 up = from + way * ((2.18 - from.y) / way.y);
    vec2 lamp = vec2(abs(up.x) - 0.42, (fract((up.z - 0.7) / 1.4 + 0.5) - 0.5) * 1.4);
    float far = dot(lamp, lamp);
    return vec3(0.62, 0.55, 0.4) * (0.55 + 0.5 * exp(-far * 9.0)) + vec3(6.0, 4.6, 2.9) * exp(-far * 320.0);
  }
  if (hit.y < 0.0) return vec3(0.07, 0.045, 0.02);
  if (hit.y > 1.86) {
    float card = floor((hit.z + 0.48) / 0.96);
    vec3 ink = 0.5 + 0.5 * cos(6.283 * (spread(vec2(card, 3.0)) + vec3(0.0, 0.33, 0.67)));
    return mix(vec3(0.5, 0.43, 0.3), ink * vec3(0.6, 0.45, 0.3), 0.62);
  }
  if (hit.y > 1.0 && hit.y < 1.78) return vec3(0.018, 0.017, 0.018);
  if (hit.y > 0.94) return vec3(0.19, 0.1, 0.045);
  float seat = 0.75 + 0.25 * step(0.5, fract(hit.z / 0.556));
  return vec3(0.045, 0.06, 0.042) * seat;
}
void main() {
  vec3 look = normalize(at - eye);
  vec3 way = vec3(-look.x, look.yz);
  vec3 seen = car(at, way);
  vec2 level = normalize(way.xz + 1e-5);
  vec2 off = eye.xz - at.xz;
  float reach = dot(off, level) / max(length(way.xz), 1e-3);
  float beside = abs(off.x * level.y - off.y * level.x);
  float high = at.y + way.y * reach - eye.y;
  if (reach > 0.0) {
    float head = 1.0 - smoothstep(0.96, 1.06, length(vec2(beside / 0.085, (high + 0.03) / 0.125)));
    float brim = 1.0 - smoothstep(0.95, 1.08, max(beside / 0.17, abs(high - 0.055) / 0.014));
    float crown = 1.0 - smoothstep(0.96, 1.06, max(beside / (0.1 - 0.12 * max(high - 0.1, 0.0)), abs(high - 0.115) / 0.065));
    float neck = clamp((-0.13 - high) / 0.2, 0.0, 1.0);
    float coat = 1.0 - smoothstep(0.97, 1.05, beside / mix(0.09, 0.245, sqrt(neck)));
    coat *= step(high, -0.13);
    vec3 face = vec3(0.3, 0.19, 0.11) * (0.5 + 0.7 * smoothstep(-0.06, 0.06, -high));
    seen = mix(seen, face, head);
    seen = mix(seen, vec3(0.045, 0.036, 0.03), coat);
    seen = mix(seen, vec3(0.03, 0.026, 0.024), max(brim, crown));
  }
  float angle = 1.0 - abs(look.x);
  float squared = angle * angle;
  float graze = squared * squared;
  float smear = 0.86 + 0.14 * sin(at.y * 9.0 + sin(at.z * 5.0) * 1.7);
  gl_FragColor = vec4(seen * (0.15 + 0.5 * graze) * smear * power, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface TubeGlass {
  material: THREE.ShaderMaterial;
  /** `eye` is in the frame of the car. */
  see: (eye: THREE.Vector3) => void;
  shine: (share: number) => void;
}

export function tubeGlass(): TubeGlass {
  const uniforms = {
    eye: { value: new THREE.Vector3(0, 1.7, 0) },
    power: { value: 1 },
    half_: { value: TUBE_CAR.half },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  let lamps = 1;
  return {
    material,
    see: (eye) => {
      uniforms.eye.value.copy(eye);
      const beyond = THREE.MathUtils.smoothstep(Math.abs(eye.x), TUBE_CAR.half, TUBE_CAR.half + 0.35);
      uniforms.power.value = lamps * (1 - 0.8 * beyond);
    },
    shine: (share) => {
      lamps = share;
    },
  };
}
