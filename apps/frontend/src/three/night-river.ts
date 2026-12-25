import * as THREE from 'three';
import { type CityPaint, glsl } from './city-look';
import { hazeUniforms } from './night-scale';

export const RIVER_HALF_WIDTH = 2.1;

/** Must pass the board's four piers, at nodes 194, 157, 115 and 118. */
export const RIVER = new THREE.CatmullRomCurve3(
  [
    [-150, 46],
    [-80, 38],
    [-55, 34.6],
    [-30, 34.5],
    [-8, 34.5],
    [9, 34.7],
    [17, 33.6],
    [17.5, 29],
    [17.5, 20],
    [17.5, 9],
    [17.9, 3],
    [21.2, -0.2],
    [28, -0.5],
    [45, -0.5],
    [62, -0.6],
    [90, -5],
    [150, -9],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z))
);

export function buildRiver({
  haze,
  hazeRange,
  river,
}: CityPaint): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const segments = 220;
  const position = new Float32Array((segments + 1) * 6);
  const uv = new Float32Array((segments + 1) * 4);
  const index: number[] = [];
  const length = RIVER.getLength();
  for (let i = 0; i <= segments; i++) {
    const at = RIVER.getPointAt(i / segments);
    const along = RIVER.getTangentAt(i / segments);
    const side = new THREE.Vector3(-along.z, 0, along.x).normalize().multiplyScalar(RIVER_HALF_WIDTH);
    position.set([at.x + side.x, 0.03, at.z + side.z, at.x - side.x, 0.03, at.z - side.z], i * 6);
    uv.set([(i / segments) * length, 0, (i / segments) * length, 1], i * 4);
    if (i < segments) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, ...hazeUniforms(haze, hazeRange) },
    vertexShader: `
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 haze;
      uniform vec2 hazeRange;
      varying vec2 vUv;
      varying float vDepth;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 at = vec2(vUv.x, vUv.y * 4.2);
        float calm = smoothstep(0.03, 0.2, fwidth(at.x) + fwidth(at.y));
        float ripple = mix(noise(at * vec2(9.0, 13.0) + vec2(time * 0.5, -time * 0.3)), 0.5, calm);
        float chop = mix(noise(at * vec2(27.0, 21.0) + vec2(-time * 0.9, time * 0.5)), 0.5, calm);
        float shore = min(at.y, 4.2 - at.y);
        float lamp = vUv.x * 1.6 + (ripple - 0.5) * 0.35;
        float off = (fract(lamp) - 0.5) * 6.0;
        float streak = exp(-off * off) * (0.5 + 0.5 * hash(vec2(floor(lamp), step(0.5, vUv.y))));
        float reach = exp(-shore * 2.4) * smoothstep(0.0, 0.05, shore);
        vec3 colour = mix(${glsl(river.deep)}, ${glsl(river.sheen)}, ripple * chop * 1.6);
        colour += ${glsl(river.lamp)} * streak * reach * (0.12 + 0.7 * smoothstep(0.35, 0.8, chop));
        colour += vec3(1.0, 0.6, 0.3) * reach * 0.03;
        gl_FragColor = vec4(mix(colour, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  return new THREE.Mesh(geometry, material);
}
