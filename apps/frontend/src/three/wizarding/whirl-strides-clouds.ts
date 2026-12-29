import * as THREE from 'three';
import { KIT, prop, type Skin, type Uniforms } from './whirl-shell';
import { THEATRE } from './whirl-strides-light';

const FAR = 100;

const VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `${KIT}${THEATRE}
  uniform vec2 bank;
  varying vec3 vWay;
  const float SHEETS = 8.0;

  float hump(float x, float many, float seed) {
    float off = fract(x) * 2.0 - 1.0;
    return sqrt(max(0.0, 1.0 - off * off)) * (0.6 + 0.5 * hash(vec2(wrapped(floor(x), many), seed)));
  }
  float bumps(float round, float many, float seed) {
    return max(hump(round * many, many, seed), 0.86 * hump(round * many * 2.0 + 0.5, many * 2.0, seed + 5.0));
  }

  vec3 dyed(float k) {
    vec3 paper = mix(vec3(0.045, 0.06, 0.2), vec3(0.13, 0.075, 0.26), smoothstep(0.0, 0.2, k));
    paper = mix(paper, vec3(0.36, 0.12, 0.27), smoothstep(0.16, 0.4, k));
    paper = mix(paper, vec3(0.68, 0.25, 0.22), smoothstep(0.36, 0.62, k));
    paper = mix(paper, vec3(0.86, 0.46, 0.24), smoothstep(0.58, 0.82, k));
    return mix(paper, vec3(0.9, 0.68, 0.45), smoothstep(0.8, 1.0, k));
  }

  void main() {
    vec3 dir = normalize(vWay);
    vec4 there = vec4(0.0);
    for (float i = 0.0; i < SHEETS; i += 1.0) {
      float k = i / (SHEETS - 1.0);
      vec3 axis = normalize(vec3(0.34 * cos(i * 2.4 + 0.7), 1.0, 0.34 * sin(i * 2.4 + 0.7)));
      vec3 side = normalize(cross(axis, vec3(0.0, 0.0, 1.0)));
      float up = clamp(dot(dir, axis), -1.0, 1.0);
      float height = asin(up) / (0.25 * TAU) * bank.y;
      float scallop = 0.15 * sqrt(1.0 - up * up);
      float round = atan(dot(dir, side), dot(dir, cross(side, axis))) / TAU + 0.5;
      float soft = max(fwidth(height), 0.0015);
      float many = 11.0 + mod(i * 3.0, 7.0);
      float shift = round + 0.13 * i + 0.02 * sin(i * 2.4) * bank.x;
      float low = 1.3 - 2.8 * smoothstep(0.0, 0.42, bank.x - 0.12 * k) - scallop * bumps(shift, many, i);
      float high = 1.3 - 2.8 * smoothstep(0.0, 0.5, bank.x - 0.13 - 0.36 * (1.0 - k)) + scallop * bumps(shift + 0.31, many, i + 9.0);
      float inside = min(height - low, high - height);
      float covers = smoothstep(-soft, soft, inside);
      float shade = 0.5 * smoothstep(-0.085, 0.0, inside) * (1.0 - covers);
      there.rgb *= 1.0 - shade;
      there.a = max(there.a, shade);
      vec3 paper = dyed(k) * fibre(vec2(round * 24.0, height * 6.0) + i) * (0.8 + 0.5 * smoothstep(0.24, 0.0, inside));
      paper = mix(paper, paper * 0.7 + vec3(0.6, 0.5, 0.42), 0.8 * smoothstep(0.011, 0.004, inside));
      there = mix(there, vec4(paper, 1.0), covers);
    }
    if (there.a < 0.004) discard;
    gl_FragColor = there;
  }`;

export const cloudSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.BackSide,
    transparent: true,
    // So that no contact shadow of what is behind them falls on them.
    depthFunc: THREE.AlwaysDepth,
  }),
  corners: { position: 3 },
});

export function createClouds(skin: Skin): THREE.Mesh {
  const ball = new THREE.SphereGeometry(FAR, 16, 10);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', ball.getAttribute('position'));
  shape.setIndex(ball.getIndex());
  return prop(shape, skin, 6);
}
