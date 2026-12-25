import * as THREE from 'three';
import type { CityStage, Light } from '../city-look';
import { hazeUniforms } from '../night-scale';
import { CAULDRON, GLASSHOUSE, LAIR, MARKET, OBSERVATORY, WANDS } from './film-site';

const QUARTERS: readonly { at: { x: number; z: number }; reach: number; light: Light }[] = [
  { at: CAULDRON, reach: 10, light: [0.011, 0.11, 0.05] },
  { at: WANDS, reach: 9.5, light: [0.014, 0.046, 0.14] },
  { at: MARKET, reach: 9, light: [0.176, 0.05, 0.011] },
  { at: GLASSHOUSE, reach: 9.5, light: [0.09, 0.02, 0.1] },
  { at: LAIR, reach: 7.5, light: [0.121, 0.028, 0.011] },
  { at: OBSERVATORY, reach: 6.5, light: [0.011, 0.072, 0.083] },
  { at: { x: -33, z: 40 }, reach: 8, light: [0.11, 0.028, 0.072] },
  { at: { x: 30, z: -30 }, reach: 9, light: [0.011, 0.077, 0.083] },
  { at: { x: -42, z: 22 }, reach: 9, light: [0.094, 0.044, 0.011] },
];

export function raiseGlow({ group }: CityStage, haze: number) {
  const [positions, tints, index]: number[][] = [[], [], []];
  const [rings, around] = [5, 28];
  for (const { at, reach, light } of QUARTERS) {
    for (const height of [0.16, 0.42, 0.7]) {
      const base = positions.length / 3;
      for (let k = 0; k <= rings; k++) {
        const fade = (1 - k / rings) ** 1.6;
        for (let i = 0; i < around; i++) {
          const [turn, out] = [(i / around) * Math.PI * 2, (k / rings) * reach];
          positions.push(at.x + Math.cos(turn) * out, height, at.z + Math.sin(turn) * out);
          tints.push(light[0] * fade, light[1] * fade, light[2] * fade);
          if (k === rings) continue;
          const [a, b] = [base + k * around + i, base + k * around + ((i + 1) % around)];
          index.push(a, b, a + around, b, b + around, a + around);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, ...hazeUniforms(haze, [40, 125]) },
    vertexShader: `
      varying vec3 vTint;
      varying vec3 vAt;
      varying float vDepth;
      void main() {
        vTint = color;
        vAt = position;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec2 hazeRange;
      varying vec3 vTint;
      varying vec3 vAt;
      varying float vDepth;
      void main() {
        vec2 p = vAt.xz * 0.55 + vec2(time * 0.05, vAt.y * 4.0);
        float drift = 0.72 + 0.28 * sin(p.x * 1.7 + sin(p.y * 1.3 + time * 0.11) * 1.6) * sin(p.y * 1.9 + sin(p.x * 1.1) * 1.4);
        gl_FragColor = vec4(vTint * drift * (1.0 - smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  const mist = new THREE.Mesh(geometry, material);
  mist.name = 'quarter-light';
  mist.frustumCulled = false;
  mist.renderOrder = 1;
  group.add(mist);
  return (t: number) => {
    material.uniforms.time.value = t;
  };
}
