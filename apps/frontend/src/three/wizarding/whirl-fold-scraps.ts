import * as THREE from 'three';
import { makeRng, pickFloat } from '../rng';
import { KIT, prop, type Skin, type Uniforms } from './whirl-shell';

const NEAREST = 72;
const FARTHEST = 108;
const MANY = { fine: 96, plain: 44 };

const VERTEX = /* glsl */ `
  uniform float time;
  attribute vec4 spot;
  attribute vec4 whim;
  varying vec2 vAt;
  varying float vLit;
  varying float vSeed;

  mat3 about(vec3 axis, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    vec3 k = axis * (1.0 - c);
    return mat3(
      k.x * axis.x + c, k.x * axis.y + axis.z * s, k.x * axis.z - axis.y * s,
      k.y * axis.x - axis.z * s, k.y * axis.y + c, k.y * axis.z + axis.x * s,
      k.z * axis.x + axis.y * s, k.z * axis.y - axis.x * s, k.z * axis.z + c
    );
  }

  void main() {
    float t = time * whim.y + whim.z;
    vec3 middle = about(vec3(0.0, 1.0, 0.0), time * 0.035 * whim.y) * spot.xyz * spot.w;
    middle.y += 3.6 * sin(t * 0.6) - 1.2 * sin(t * 1.7);
    vec3 axis = normalize(vec3(sin(whim.w * 37.0), cos(whim.w * 23.0), sin(whim.w * 71.0) + 0.2));
    mat3 tumble = about(axis, t * 1.15 + 0.5 * sin(t * 1.3));
    float curl = 0.34 + 0.3 * sin(t * 1.9);
    vec3 p = vec3(position.xy, curl * position.x * position.x - 0.4 * position.y * position.x);
    vec3 n = tumble * normalize(vec3(-2.0 * curl * position.x + 0.4 * position.y, 0.4 * position.x, 1.0));
    vAt = position.xy + 0.5;
    vSeed = whim.w;
    vLit = 0.22 + 0.78 * abs(dot(n, normalize(vec3(-0.45, 0.8, 0.4))));
    gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * (middle + tumble * p * whim.x), 1.0);
  }`;

const FRAGMENT = /* glsl */ `${KIT}
  uniform sampler2D map;
  varying vec2 vAt;
  varying float vLit;
  varying float vSeed;

  float torn(vec2 at, out float straight) {
    float inside = 1.0;
    float tear = 0.034 * noise(at * 17.0 + vSeed * 90.0) + 0.012 * noise(at * 60.0 + vSeed * 50.0);
    for (int i = 0; i < 5; i++) {
      float k = float(i);
      float turn = (k + 0.7 * hash(vec2(vSeed * 91.0, k))) / 5.0 * TAU;
      float off = 0.17 + 0.2 * hash(vec2(k, vSeed * 57.0)) - dot(at, vec2(cos(turn), sin(turn)));
      if (i == 0) straight = off;
      else off -= tear;
      inside = min(inside, off);
    }
    return inside;
  }

  void main() {
    float straight;
    float inside = torn(vAt - 0.5, straight);
    float soft = max(fwidth(inside), 1e-4);
    float there = smoothstep(-soft, soft, inside);
    if (there < 0.01) discard;
    vec2 from = vec2(hash(vec2(vSeed, 3.0)), 0.2 + 0.66 * hash(vec2(vSeed, 8.0)));
    vec3 land = texture2D(map, from + vec2(gl_FrontFacing ? vAt.x : 1.0 - vAt.x, vAt.y) * 0.11).rgb;
    vec3 fibre = vec3(0.84, 0.84, 0.79) * (0.8 + 0.4 * noise(vAt * 80.0));
    vec3 colour = mix(fibre, land, smoothstep(0.01, 0.035, inside + 0.024 * (noise(vAt * 34.0 + vSeed * 9.0) - 0.5)));
    float line = smoothstep(soft * 1.5, 0.0, abs(straight - 0.05) - 0.006);
    colour = mix(colour, colour * vec3(0.25, 0.36, 0.4), line);
    gl_FragColor = vec4(colour * (vec3(0.84, 0.83, 0.79) * vLit + vec3(0.0, 0.012, 0.04)), there);
  }`;

const CORNERS = { position: 3 };
const COPIES = { spot: 4, whim: 4 };

export const scrapSkin = (uniforms: Uniforms, map: THREE.Texture): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms: { ...uniforms, map: { value: map } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  }),
  corners: CORNERS,
  copies: COPIES,
});

export function createScraps(skin: Skin, fine: boolean): THREE.Mesh {
  const rng = makeRng(0x5c4a);
  const many = fine ? MANY.fine : MANY.plain;
  const plane = new THREE.PlaneGeometry(1, 1, fine ? 4 : 2, fine ? 4 : 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setIndex(plane.getIndex());
  geometry.instanceCount = many;
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(many * COPIES.spot), COPIES.spot);
  const whim = new THREE.InstancedBufferAttribute(new Float32Array(many * COPIES.whim), COPIES.whim);
  for (let i = 0; i < many; i++) {
    const up = 1 - (2 * (i + 0.5)) / many;
    const turn = i * 2.39996 + rng() * 0.7;
    const wide = Math.sqrt(1 - up * up);
    spot.setXYZW(i, wide * Math.cos(turn), up, wide * Math.sin(turn), pickFloat(rng, NEAREST, FARTHEST));
    whim.setXYZW(i, 2.2 + 7 * rng() ** 2.4, pickFloat(rng, 0.5, 1.3), rng() * 40, rng());
  }
  geometry.setAttribute('spot', spot);
  geometry.setAttribute('whim', whim);
  return prop(geometry, skin, 2);
}
