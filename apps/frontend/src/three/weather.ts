import * as THREE from 'three';
import { AIR_UNIFORMS, HAZE } from './air';
import { makeRng } from './rng';

export type RainStyle = 'none' | 'drops' | 'streaks';

export interface Weather {
  tick: (dt: number, t: number) => void;
  setStyle: (style: RainStyle) => void;
  setEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

const DROPS = 5200;
const CLOSE = 0.24;
const SHARE: Record<RainStyle, number> = { none: 0, drops: 0.45, streaks: 1 };

const VERTEX = `
  attribute float tail;
  attribute float pace;
  uniform float time;
  varying vec3 vRay;
  varying float vStrength;
  void main() {
    float near = step(position.y, 1.0);
    vec3 room = mix(vec3(64.0, 34.0, 64.0), vec3(15.0, 11.0, 15.0), near);
    vec3 fall = vec3(0.9, -8.6, 0.5) * pace;
    vec3 seed = vec3(position.x, fract(position.y), position.z);
    vec3 offset = mod(seed * room + fall * time - cameraPosition, room) - room * 0.5;
    offset -= fall * tail * mix(0.034, 0.02, near);
    float away = length(offset);
    float edge = 1.0 - smoothstep(0.36, 0.5, max(abs(offset.x / room.x), abs(offset.z / room.z)));
    vStrength = edge * smoothstep(0.7, 2.0, away) * clamp(6.0 / away, 0.32, 1.0) * (1.0 - tail);
    vRay = offset;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * offset, 1.0);
  }`;

const FRAGMENT = `
  varying vec3 vRay;
  varying float vStrength;
  ${HAZE}
  void main() {
    vec3 colour = hazeTowards(normalize(vRay)) * 1.25 + 0.09;
    gl_FragColor = vec4(colour, vStrength * 0.55 * skyAir[0].a);
  }`;

function rainfall(): THREE.BufferGeometry {
  const rng = makeRng(0x7a1d);
  const seeds = new Float32Array(DROPS * 6);
  const tails = new Float32Array(DROPS * 2);
  const paces = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) {
    const seed = [rng(), (rng() < CLOSE ? 0 : 1) + rng(), rng()];
    seeds.set([...seed, ...seed], i * 6);
    tails[i * 2 + 1] = 1;
    paces.fill(0.82 + rng() * 0.36, i * 2, i * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geometry.setAttribute('tail', new THREE.BufferAttribute(tails, 1));
  geometry.setAttribute('pace', new THREE.BufferAttribute(paces, 1));
  return geometry;
}

export function createWeather(scene: THREE.Scene): Weather {
  const time = { value: 0 };
  const geometry = rainfall();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...AIR_UNIFORMS, time },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(geometry, material);
  rain.name = 'rain';
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  let enabled = false;
  let style: RainStyle = 'none';

  function show() {
    rain.visible = enabled && style !== 'none';
    geometry.setDrawRange(0, Math.round(DROPS * SHARE[style]) * 2);
  }

  return {
    tick: (dt) => {
      time.value += dt;
    },
    setStyle: (v) => {
      style = v;
      show();
    },
    setEnabled: (v) => {
      enabled = v;
      show();
    },
    dispose: () => {
      scene.remove(rain);
      geometry.dispose();
      material.dispose();
    },
  };
}
