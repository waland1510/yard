import * as THREE from 'three';
import { type CityPaint, glsl, type Light } from '../city-look';
import { CITY_HAZE_RANGE, hazeUniforms } from '../night-scale';

export const HAZE = 0x86508c;

/** How much further one sees here than in London at night. */
export const CLEAR_AIR = 1.25;

/** What the sky does over the water, from the sea line up. */
export const SUNSET = {
  gold: [1, 0.5, 0.2],
  peach: [0.95, 0.3, 0.22],
  rose: [0.74, 0.17, 0.35],
  violet: [0.56, 0.2, 0.42],
} as const satisfies Record<string, Light>;

/** Where the sun goes down: a direction on the map. */
export const SUNDOWN = [-0.913, -0.408] as const;

export const DUSK_PAINT: CityPaint = {
  haze: HAZE,
  hazeRange: [CITY_HAZE_RANGE[0] * CLEAR_AIR, CITY_HAZE_RANGE[1] * CLEAR_AIR],
  ground: { fine: 0x8c5068, plain: 0x8c5068 },
  shade: [
    [0.15, 0.095, 0.2],
    [0.28, 0.21, 0.34],
  ],
  moon: [1.02, 0.62, 0.42],
  bricks: [
    [0.92, 0.4, 0.56],
    [0.94, 0.52, 0.36],
    [0.92, 0.74, 0.56],
  ],
  slates: [
    [0.84, 0.47, 0.52],
    [0.3, 0.68, 0.6],
    [0.5, 0.4, 0.76],
  ],
  lamplight: { walls: [1, 0.62, 0.36], kerbs: [1, 0.68, 0.42], roads: [0.72, 0.5, 0.42] },
  streets: {
    tarmac: [0.34, 0.19, 0.26],
    kerb: [0.78, 0.55, 0.5],
    lit: [0.8, 1.1],
    cars: { paint: [0.55, 0.55, 0.55], variety: 0.35 },
  },
  windows: [
    [1, 0.66, 0.3],
    [1, 0.84, 0.6],
    [0.3, 0.92, 1],
  ],
  shops: [
    [1, 0.76, 0.46],
    [1, 0.2, 0.55],
    [0.16, 0.95, 1],
    [0.62, 0.36, 1],
  ],
  glass: [
    [0.34, 0.56, 0.62],
    [1, 0.78, 0.5],
    [0.5, 0.95, 1],
  ],
  lawns: [
    [0.2, 0.52, 0.38],
    [0.78, 0.52, 0.4],
    [0.05, 0.62, 0.66],
  ],
  lamps: { main: [2.3, 1.5, 0.85], side: [1.5, 1, 0.75], pale: [0.4, 1.5, 1.6], bank: [2.2, 1.6, 1.1] },
  leaves: [1.25, 0.56, 0.8],
  grass: 0x5fae93,
  pond: 0x35b8c0,
  embankment: 0xe3c9b4,
  bridges: { deck: 0xe9d3c4, rail: 0xfff0e2, pier: 0xc9a9b8 },
  river: { deep: [0.03, 0.2, 0.28], sheen: [0.1, 0.4, 0.45], lamp: [1, 0.62, 0.42] },
  plain: {
    wall: '#cfc3dd',
    dark: '#6b5c94',
    warm: '#ffd592',
    cool: '#8ef2f2',
    roof: 0xa79bcf,
    road: 0x6a5880,
    lamp: [2.2, 1.45, 0.95],
    stop: 0xfff0dc,
    skyline: [0.6, 0.4, 0.5],
  },
};

const { shade, moon, lamplight } = DUSK_PAINT;

interface DollPaint {
  /** Above 0 it is lit from within, this strongly, and the evening does not reach it. */
  shine?: number;
  /** For shapes with `pivot` and `axis`: they turn round that axis, faster the longer it is. */
  turns?: boolean;
  /** How far it shows through the haze. London's sights have 1, this town's CLEAR_AIR. */
  clear?: number;
}

export type DollMaterial = THREE.ShaderMaterial & { uniforms: { time: { value: number } } };

/** Doll-town plaster: vertex colours in the same evening light as the houses. */
export function dollPaint({ shine = 0, turns = false, clear = CLEAR_AIR }: DollPaint = {}): DollMaterial {
  const material = new THREE.ShaderMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    defines: { ...(shine > 0 && { SHINE: shine.toFixed(2) }), ...(turns && { TURNS: '' }) },
    uniforms: { time: { value: 0 }, ...hazeUniforms(HAZE) },
    vertexShader: `
      varying vec3 vTone;
      varying float vDepth;
      const vec3 GLOW = vec3(-0.46, 0.76, 0.45);
      #ifdef TURNS
        uniform float time;
        attribute vec3 pivot;
        attribute vec3 axis;
        vec3 turned(vec3 at) {
          float speed = length(axis), angle = speed * time;
          vec3 pin = axis / speed;
          return at * cos(angle) + cross(pin, at) * sin(angle) + pin * dot(pin, at) * (1.0 - cos(angle));
        }
      #endif
      void main() {
        mat4 place = modelMatrix;
        vec3 at = position, facing = normal, tone = color;
        #ifdef TURNS
          at = turned(at - pivot) + pivot;
          facing = turned(facing);
        #endif
        #ifdef USE_INSTANCING
          place = modelMatrix * instanceMatrix;
        #endif
        #ifdef USE_INSTANCING_COLOR
          tone *= instanceColor;
        #endif
        vec4 world = place * vec4(at, 1.0);
        #ifdef SHINE
          vTone = tone * SHINE;
        #else
          facing = normalize(mat3(place) * facing);
          vec3 light = mix(${glsl(shade[0])}, ${glsl(shade[1])}, facing.y * 0.5 + 0.5);
          light += ${glsl(moon)} * max(0.0, dot(facing, normalize(GLOW))) * 0.62;
          light += ${glsl(lamplight.walls)} * exp(-max(world.y, 0.0) * 1.6) * (1.0 - abs(facing.y)) * 0.34;
          vTone = tone * light * 1.18;
        #endif
        vec4 view = viewMatrix * world;
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform vec3 haze;
      uniform vec2 hazeRange;
      varying vec3 vTone;
      varying float vDepth;
      void main() {
        gl_FragColor = vec4(mix(vTone, haze, smoothstep(hazeRange.x, hazeRange.y, vDepth)), 1.0);
      }`,
  });
  material.uniforms.hazeRange.value.multiplyScalar(clear);
  return material as DollMaterial;
}
