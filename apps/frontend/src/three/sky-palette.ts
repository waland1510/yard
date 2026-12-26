import * as THREE from 'three';
import type { RainStyle } from './weather';

export interface Atmosphere {
  zenith: number;
  horizon: number;
  ground: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  weather?: RainStyle;
  /** Under a roof, where no snow or leaves come in. */
  indoors?: boolean;
  fogRange?: [number, number];
  environment?: number;
  /** [offset, colour] in rising order: 0 is the zenith and 0.5 eye level. */
  sky?: readonly (readonly [number, string])[];
  /** Cover of low cloud and of high cloud, 0 to 1 each, not a range. */
  clouds?: readonly [low: number, high: number];
  disc?: boolean;
  londonGrade?: number;
  vivid?: number;
}

export const AIR_HEIGHTS = [0.06, 0.16, 0.3] as const;

export interface SkyPalette {
  /** By angle: 0 is eye level and 1 the zenith. */
  ramp: (height: number) => THREE.Color;
  day: number;
  /** Towards the sun or moon. */
  key: THREE.Vector3;
  glow: THREE.Vector2;
  glowSink: number;
  hazeGlow: THREE.Color;
  hazeAway: THREE.Color;
  hazeHigh: readonly THREE.Color[];
  cloudLit: THREE.Color;
  cloudShade: THREE.Color;
  clouds: readonly [low: number, high: number];
  stars: number;
  brightness: number;
}

const { clamp, smoothstep } = THREE.MathUtils;

const PALE = 0.14;

const NIGHT_CLOUDS = [0.42, 0.35] as const;

export function luminance({ r, g, b }: THREE.Color): number {
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function painted(css: string | number): THREE.Color {
  return new THREE.Color(css).convertLinearToSRGB();
}

function stopsOf({ zenith, horizon, sky }: Atmosphere): [number, THREE.Color][] {
  const top = painted(zenith);
  const level = painted(horizon);
  const between = sky?.map(([offset, css]): [number, THREE.Color] => [offset, painted(css)]) ?? [
    [0.45, level.clone().lerp(top, 0.35)],
  ];
  return [[0, top], ...between, [0.62, level]];
}

function rampOf(atmosphere: Atmosphere): SkyPalette['ramp'] {
  const stops = stopsOf(atmosphere);
  return (height) => {
    const offset = (1 - clamp(height, 0, 1)) / 2;
    const next = Math.max(
      1,
      stops.findIndex(([at]) => at >= offset)
    );
    const [[from, low], [to, high]] = [stops[next - 1], stops[next]];
    const colour = low
      .clone()
      .lerp(high, (offset - from) / (to - from))
      .convertSRGBToLinear();
    const grey = luminance(colour);
    return colour.lerp(new THREE.Color(grey, grey, grey), PALE);
  };
}

export function skyPalette(atmosphere: Atmosphere): SkyPalette {
  const ramp = rampOf(atmosphere);
  const sun = new THREE.Color(atmosphere.sunColor);
  const key = new THREE.Vector3(...atmosphere.sunPosition).normalize();
  const day = smoothstep(luminance(ramp(0.75)), 0.02, 0.16);
  const moonlit = sun.b > sun.r;
  const glow = new THREE.Vector2(key.x, key.z).normalize().multiplyScalar(moonlit ? -1 : 1);

  let brightness = 0;
  let weight = 0;
  for (let i = 0; i < 24; i++) {
    const angle = ((i + 0.5) / 24) * (Math.PI / 2);
    const share = Math.sin(angle) * Math.cos(angle);
    brightness += luminance(ramp((i + 0.5) / 24)) * share;
    weight += share;
  }

  const horizon = new THREE.Color(atmosphere.horizon);
  const nearHorizon = ramp(0.03);
  const hazeGlow = nearHorizon.clone().lerp(horizon, 0.35);
  const hazeAway = ramp(0.16).lerp(horizon, 0.5);
  const paper = new THREE.Color(1, 1, 1).lerp(sun, 0.55);
  const cloudLit = nearHorizon
    .clone()
    .multiplyScalar(0.92)
    .lerp(paper, day * 0.85);
  const cloudShade = ramp(0.3).multiplyScalar(0.42 + 0.2 * day);
  const grey = luminance(cloudShade);
  cloudShade.lerp(new THREE.Color(grey, grey, grey * 1.08), 0.65 * day);

  return {
    ramp,
    day,
    key,
    glow,
    glowSink: 0.085 * (1 - 0.55 * day),
    hazeGlow,
    hazeAway,
    hazeHigh: AIR_HEIGHTS.map(ramp),
    cloudLit,
    cloudShade,
    clouds: atmosphere.clouds ?? NIGHT_CLOUDS,
    stars: (atmosphere.weather ?? 'none') === 'none' ? 1 - smoothstep(luminance(ramp(0.75)), 0.004, 0.022) : 0,
    brightness: brightness / weight,
  };
}
