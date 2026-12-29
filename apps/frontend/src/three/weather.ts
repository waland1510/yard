import * as THREE from 'three';
import type { Season } from '../core/seasons';
import { AIR_UNIFORMS, HAZE } from './air';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { openAir, SHELTERED } from './shelter';

export type RainStyle = 'none' | 'drops' | 'streaks';

export interface Weather {
  tick: (dt: number, t: number) => void;
  setStyle: (style: RainStyle) => void;
  setEnabled: (enabled: boolean) => void;
  /** What comes down on the season's streets. Snow falls instead of rain, the rest beside it. */
  setSeason: (season: Season | null) => void;
  setQuality: (tier: QualityTier) => void;
  setRoofs: (roofs: readonly THREE.Box3[]) => void;
  dispose: () => void;
}

const ROOFS = 6;
const NOWHERE = new THREE.Vector3();
const SHELTER = `
  ${SHELTERED}
  uniform vec3 roofLow[${ROOFS}];
  uniform vec3 roofHigh[${ROOFS}];
  float inTheOpen(vec3 at) {
    if (sheltered(at)) return 0.0;
    for (int i = 0; i < ${ROOFS}; i++)
      if (all(greaterThan(at, roofLow[i])) && all(lessThan(at, roofHigh[i]))) return 0.0;
    return 1.0;
  }`;

const DROPS = 5200;
const CLOSE = 0.24;
const SHARE: Record<RainStyle, number> = { none: 0, drops: 0.45, streaks: 1 };

const VERTEX = `
  attribute float tail;
  attribute float pace;
  uniform float time;
  varying vec3 vRay;
  varying float vStrength;
  ${SHELTER}
  void main() {
    float near = step(position.y, 1.0);
    vec3 room = mix(vec3(64.0, 34.0, 64.0), vec3(15.0, 11.0, 15.0), near);
    vec3 fall = vec3(0.9, -8.6, 0.5) * pace;
    vec3 seed = vec3(position.x, fract(position.y), position.z);
    vec3 offset = mod(seed * room + fall * time - cameraPosition, room) - room * 0.5;
    offset -= fall * tail * mix(0.034, 0.02, near);
    float away = length(offset);
    float edge = 1.0 - smoothstep(0.36, 0.5, max(abs(offset.x / room.x), abs(offset.z / room.z)));
    vStrength = edge * smoothstep(0.7, 2.0, away) * clamp(6.0 / away, 0.32, 1.0) * (1.0 - tail) * inTheOpen(cameraPosition + offset);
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

const FLAKES = 9000;
const PHONE_SHARE = 0.3;

interface Drift {
  share: number;
  fall: readonly [number, number, number];
  sway: number;
  /** Metres across. */
  size: number;
  shape: 0 | 1 | 2;
  colours: readonly [number, number];
}

const DRIFTS: Record<Season, Drift> = {
  winter: { share: 1, fall: [0.35, -1.15, 0.2], sway: 0.35, size: 0.05, shape: 0, colours: [0xffffff, 0xdfeaff] },
  spring: { share: 0.09, fall: [0.55, -0.6, 0.3], sway: 0.7, size: 0.11, shape: 1, colours: [0xffb3cd, 0xffe3ec] },
  summer: { share: 0.03, fall: [0.4, 0.05, 0.25], sway: 0.5, size: 0.045, shape: 0, colours: [0xfffbe8, 0xffffff] },
  autumn: { share: 0.07, fall: [0.7, -0.95, 0.35], sway: 0.9, size: 0.15, shape: 2, colours: [0xd9581e, 0xf0ac2e] },
};

const DRIFT_VERTEX = `
  attribute float luck;
  uniform float time;
  uniform float screen;
  uniform vec3 fall;
  uniform float sway;
  uniform float size;
  varying vec3 vRay;
  varying float vStrength;
  varying float vLuck;
  varying vec2 vTumble;
  ${SHELTER}
  void main() {
    float near = step(position.y, 1.0);
    vec3 room = mix(vec3(52.0, 22.0, 52.0), vec3(16.0, 10.0, 16.0), near);
    vec3 seed = vec3(position.x, fract(position.y), position.z);
    vec3 way = fall * (0.7 + 0.6 * luck);
    vec3 at = seed * room + way * time;
    float beat = time * (0.7 + luck) + luck * 40.0;
    at += vec3(sin(beat), 0.3 * sin(beat * 1.7), cos(beat * 0.83)) * sway;
    vec3 offset = mod(at - cameraPosition, room) - room * 0.5;
    float away = length(offset);
    float edge = 1.0 - smoothstep(0.36, 0.5, max(abs(offset.x / room.x), abs(offset.z / room.z)));
    float under = smoothstep(-0.02, 0.12, cameraPosition.y + offset.y);
    vStrength = edge * under * smoothstep(0.9, 2.2, away) * inTheOpen(cameraPosition + offset);
    vRay = offset;
    vLuck = luck;
    vTumble = vec2(beat * 0.9, 0.35 + 0.65 * abs(cos(beat * 1.3)));
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * offset, 1.0);
    float across = size * (0.7 + 0.6 * luck) * projectionMatrix[1][1] * screen / max(gl_Position.w, 0.1);
    gl_PointSize = max(across, 1.6);
    vStrength *= min(1.0, across / 1.6 + 0.25);
  }`;

const DRIFT_FRAGMENT = `
  uniform float shape;
  uniform vec3 one;
  uniform vec3 other;
  varying vec3 vRay;
  varying float vStrength;
  varying float vLuck;
  varying vec2 vTumble;
  ${HAZE}
  void main() {
    vec2 at = gl_PointCoord * 2.0 - 1.0;
    float alpha;
    float shading = 1.0;
    if (shape < 0.5) alpha = 1.0 - smoothstep(0.25, 1.0, length(at));
    else {
      float c = cos(vTumble.x);
      float s = sin(vTumble.x);
      at = mat2(c, s, -s, c) * at;
      at.y /= vTumble.y;
      shading = 0.62 + 0.38 * vTumble.y;
      if (shape < 1.5) {
        float angle = atan(at.y, at.x);
        float reach = 0.72 - 0.2 * cos(angle) - 0.12 * smoothstep(2.7, 3.14, abs(angle));
        alpha = 1.0 - smoothstep(reach - 0.12, reach, length(at));
      } else {
        float along = clamp((at.x + 0.55) / 1.45, 0.0, 1.0);
        float blade = 1.15 * sqrt(along) * (1.0 - along) * (1.0 + 0.16 * sin(along * 34.0));
        float wide = max(blade, at.x < -0.4 && at.x > -0.95 ? 0.07 : 0.0);
        alpha = 1.0 - smoothstep(wide - 0.05, wide + 0.05, abs(at.y));
        shading *= 1.0 - 0.3 * exp(-abs(at.y) * 16.0);
      }
    }
    if (alpha < 0.02) discard;
    vec3 air = hazeTowards(normalize(vec3(vRay.x, max(vRay.y, 0.0), vRay.z)));
    float light = 0.3 + 1.15 * max(air.r, max(air.g, air.b));
    vec3 colour = mix(one, other, fract(vLuck * 7.3)) * min(light, 1.0) * shading;
    gl_FragColor = vec4(colour, alpha * vStrength * 0.92);
  }`;

function flakes(): THREE.BufferGeometry {
  const rng = makeRng(0x51f0);
  const seeds = new Float32Array(FLAKES * 3);
  const luck = new Float32Array(FLAKES);
  for (let i = 0; i < FLAKES; i++) {
    seeds.set([rng(), (rng() < CLOSE ? 0 : 1) + rng(), rng()], i * 3);
    luck[i] = rng();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geometry.setAttribute('luck', new THREE.BufferAttribute(luck, 1));
  return geometry;
}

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

export function createWeather(scene: THREE.Scene, shelter = openAir()): Weather {
  const time = { value: 0 };
  const nowhere = () => Array.from({ length: ROOFS }, () => new THREE.Vector3());
  const roofs = { roofLow: { value: nowhere() }, roofHigh: { value: nowhere() }, ...shelter };
  const geometry = rainfall();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...AIR_UNIFORMS, time, ...roofs },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(geometry, material);
  rain.name = 'rain';
  rain.frustumCulled = false;
  rain.visible = false;

  const airborne = flakes();
  const screen = { value: 1 };
  const air = {
    fall: { value: new THREE.Vector3() },
    sway: { value: 0 },
    size: { value: 0 },
    shape: { value: 0 },
    one: { value: new THREE.Color() },
    other: { value: new THREE.Color() },
  };
  const paper = new THREE.ShaderMaterial({
    uniforms: { ...AIR_UNIFORMS, time, screen, ...air, ...roofs },
    vertexShader: DRIFT_VERTEX,
    fragmentShader: DRIFT_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const drift = new THREE.Points(airborne, paper);
  drift.name = 'season-drift';
  drift.frustumCulled = false;
  drift.visible = false;
  const buffer = new THREE.Vector2();
  let rooms: readonly THREE.Box3[] = [];
  const eye = new THREE.Vector3();
  const cover = (chosen: readonly THREE.Box3[]) => {
    for (let i = 0; i < ROOFS; i++) {
      roofs.roofLow.value[i].copy(chosen[i]?.min ?? NOWHERE);
      roofs.roofHigh.value[i].copy(chosen[i]?.max ?? NOWHERE);
    }
  };
  const coverNearest = (camera: THREE.Camera) => {
    if (rooms.length <= ROOFS) return;
    eye.setFromMatrixPosition(camera.matrixWorld);
    cover([...rooms].sort((a, b) => a.distanceToPoint(eye) - b.distanceToPoint(eye)));
  };
  rain.onBeforeRender = (_, __, camera) => coverNearest(camera);
  drift.onBeforeRender = (renderer, _, camera) => {
    screen.value = (renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(buffer).y) / 2;
    coverNearest(camera);
  };
  scene.add(rain, drift);

  let enabled = false;
  let style: RainStyle = 'none';
  let season: Season | null = null;
  let tier: QualityTier = 'high';

  function show() {
    rain.visible = enabled && style !== 'none' && season !== 'winter';
    geometry.setDrawRange(0, Math.round(DROPS * SHARE[style]) * 2);
    drift.visible = season !== null;
    if (!season) return;
    const { share, fall, sway, size, shape, colours } = DRIFTS[season];
    airborne.setDrawRange(0, Math.round(FLAKES * share * (tier === 'high' ? 1 : PHONE_SHARE)));
    air.fall.value.set(...fall);
    air.sway.value = sway;
    air.size.value = size;
    air.shape.value = shape;
    air.one.value.setHex(colours[0]);
    air.other.value.setHex(colours[1]);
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
    setSeason: (v) => {
      season = v;
      show();
    },
    setQuality: (v) => {
      tier = v;
      show();
    },
    setRoofs: (all) => {
      rooms = all;
      cover(all);
    },
    dispose: () => {
      scene.remove(rain, drift);
      geometry.dispose();
      material.dispose();
      airborne.dispose();
      paper.dispose();
    },
  };
}
