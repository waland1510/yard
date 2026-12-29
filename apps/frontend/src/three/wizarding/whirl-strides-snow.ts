import * as THREE from 'three';
import { makeRng, pickFloat } from '../rng';
import { copies } from './whirl-shapes';
import { KIT, PLACE, prop, type Skin, type Uniforms } from './whirl-shell';
import { THEATRE } from './whirl-strides-light';

const MANY = { fine: 420, plain: 170 };

const VERTEX = /* glsl */ `${PLACE}
  uniform float time;
  uniform vec2 heading;
  uniform vec4 puff;
  uniform float falls;
  attribute vec4 flake;
  attribute float luck;
  varying vec2 vAt;
  varying vec3 vFacing;
  varying vec3 vDir;
  varying float vThere;
  const vec3 ROOM = vec3(26.0, 18.0, 26.0);

  void main() {
    vec3 slow = flake.xyz * ROOM;
    slow.y -= time * (0.5 + 0.6 * luck);
    slow.xz += 0.6 * vec2(sin(time * 0.9 + luck * 40.0), cos(time * 0.8 + luck * 70.0));
    vec3 off = mod(slow - eyeAt + 0.5 * ROOM, ROOM) - 0.5 * ROOM;
    float there = falls * smoothstep(0.5, 0.36, max(max(abs(off.x) / ROOM.x, abs(off.z) / ROOM.z), abs(off.y) / ROOM.y)) * smoothstep(0.7, 1.8, length(off));
    if (flake.w > 0.5) {
      float age = puff.w;
      float turn = luck * 97.0;
      float wide = (0.9 + 3.4 * fract(luck * 7.3)) * (1.0 - exp(-3.6 * age));
      float up = (0.35 + 2.3 * fract(luck * 13.7)) * (1.0 - exp(-4.5 * age)) - 0.55 * age * age;
      off = puff.xyz - eyeAt + vec3(cos(turn) * wide, up, sin(turn) * wide);
      there = smoothstep(0.0, 0.05, age) * smoothstep(1.5 + luck, 0.9, age) * smoothstep(0.5, 1.3, length(off));
    }
    float a = time * (1.6 + 2.4 * luck) + luck * 60.0;
    vec3 u = normalize(vec3(cos(a), sin(a * 0.7), sin(a)));
    vec3 v = normalize(cross(u, vec3(sin(a * 0.4), 0.9, cos(a * 0.6))));
    vec3 spot = off + (u * position.x + v * position.y) * (0.024 + 0.03 * fract(luck * 5.1)) * clamp(length(off) * 0.3, 0.2, 1.0);
    vAt = position.xy;
    vFacing = cross(u, v);
    vDir = off;
    vThere = there;
    gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * headed(spot, heading), 1.0);
  }`;

const FRAGMENT = /* glsl */ `${KIT}${THEATRE}
  varying vec2 vAt;
  varying vec3 vFacing;
  varying vec3 vDir;
  varying float vThere;
  void main() {
    float r = length(vAt);
    float there = smoothstep(1.0, 1.0 - max(fwidth(r), 0.02) * 1.5, r) * vThere;
    if (there < 0.01) discard;
    float facing = abs(dot(normalize(vFacing), MOON));
    vec3 colour = vec3(0.36, 0.34, 0.46) + GLOW * (0.25 + 0.95 * facing);
    float far = length(vDir);
    gl_FragColor = vec4(mix(colour, airy(vDir / far), 1.0 - exp(-far * far / 900.0)), there);
  }`;

export const snowSkin = (uniforms: Uniforms): Skin => ({
  material: new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  }),
  corners: { position: 3 },
  copies: { flake: 4, luck: 1 },
});

export function createSnow(skin: Skin, fine: boolean): THREE.Mesh {
  const rng = makeRng(0x5e0);
  const plane = new THREE.PlaneGeometry(2, 2);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', plane.getAttribute('position'));
  shape.setIndex(plane.getIndex());
  const flakes = copies(shape, { flake: 4, luck: 1 }, fine ? MANY.fine : MANY.plain, (i) => ({
    flake: [pickFloat(rng, 0, 1), pickFloat(rng, 0, 1), pickFloat(rng, 0, 1), i % 5 < 2 ? 1 : 0],
    luck: [rng()],
  }));
  return prop(flakes, skin, 3);
}
