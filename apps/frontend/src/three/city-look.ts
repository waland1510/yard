import type * as THREE from 'three';
import type { AerialPlan, SightName } from './aerial-plan';
import { CITY_HAZE_RANGE } from './night-scale';
import { nightSky } from './night-sky';

/** Linear red, green and blue. Above 1 it glows. */
export type Light = readonly [number, number, number];
type Pair = readonly [Light, Light];
type Trio = readonly [Light, Light, Light];

export interface CityPaint {
  haze: number;
  /** Where the haze begins, and where nothing shows through it any more. */
  hazeRange: readonly [number, number];
  ground: { fine: number; plain: number };
  /** What reaches a wall from below and from above. */
  shade: Pair;
  moon: Light;
  bricks: Trio;
  slates: Trio;
  /** Street light on the walls, on the kerbs and on the roads. */
  lamplight: { walls: Light; kerbs: Light; roads: Light };
  streets: {
    tarmac: Light;
    kerb: Light;
    /** How strongly the lamps light a street everywhere, and how much more beneath them. */
    lit: readonly [number, number];
    /** `variety` is how far cars differ in colour from one another. */
    cars: { paint: Light; variety: number };
    /** Which side of the road they drive on. London's is the left. */
    keepsRight?: boolean;
  };
  /** Common, less common and rare. */
  windows: Trio;
  shops: readonly [Light, Light, Light, Light];
  /** An unlit tower, then its two kinds of lit window. */
  glass: Trio;
  lawns: Trio;
  /** Along the main roads, along the side streets, the odd pale one and those on the river bank. */
  lamps: { main: Light; side: Light; pale: Light; bank: Light };
  leaves: Light;
  grass: number;
  pond: number;
  embankment: number;
  bridges: { deck: number; rail: number; pier: number };
  river: { deep: Light; sheen: Light; lamp: Light };
  /** The low tier has no shaders, only these. */
  plain: {
    wall: string;
    dark: string;
    warm: string;
    cool: string;
    roof: number;
    road: number;
    lamp: Light;
    stop: number;
    skyline: Light;
  };
}

export interface CityShape {
  geometry: THREE.BufferGeometry;
  /** Its size as modelled. Its height is always 1. */
  wide: number;
  deep: number;
}

export interface Clearing {
  x: number;
  z: number;
  radius: number;
}

export interface CityStage {
  group: THREE.Group;
  /** Null on the low tier, which has no street plan. */
  plan: AerialPlan | null;
  keep: <T extends THREE.Texture>(texture: T) => T;
}

export interface CityLook {
  paint: CityPaint;
  sky: () => THREE.CanvasTexture;
  label: { font: string; colour: string; shadow: string };
  /** Its landmarks by stop, where they aren't London's. */
  names?: Readonly<Record<number, string>>;
  /** For a city in which the world's own accent would not stand out. */
  route?: string;
  /** London's sights that this city does not have. */
  without: readonly SightName[];
  /** Ground kept free of houses, for whatever `raise` puts there. */
  clearings: readonly Clearing[];
  /** Houses of its own, in place of London's. High tier only. */
  houses?: () => Partial<Record<'rows' | 'frontages' | 'blocks' | 'towers' | 'outskirts', CityShape[]>>;
  /** Builds what only this city has, and returns what moves it. */
  raise?: (stage: CityStage) => (t: number) => void;
}

const NIGHT_HAZE = 0x2b2553;

export const LONDON_STREETS: CityPaint['streets'] = {
  tarmac: [0.05, 0.05, 0.058],
  kerb: [0.13, 0.125, 0.12],
  lit: [0.42, 3.4],
  cars: { paint: [0.012, 0.012, 0.012], variety: 0 },
};

export const LONDON: CityLook = {
  paint: {
    haze: NIGHT_HAZE,
    hazeRange: CITY_HAZE_RANGE,
    ground: { fine: 0x141620, plain: 0x0c0f26 },
    shade: [
      [0.05, 0.05, 0.08],
      [0.13, 0.16, 0.3],
    ],
    moon: [0.42, 0.52, 0.86],
    bricks: [
      [0.19, 0.095, 0.07],
      [0.27, 0.21, 0.15],
      [0.4, 0.38, 0.34],
    ],
    slates: [
      [0.11, 0.12, 0.15],
      [0.17, 0.12, 0.1],
      [0.15, 0.16, 0.17],
    ],
    lamplight: { walls: [1, 0.52, 0.2], kerbs: [1, 0.6, 0.28], roads: [1, 0.55, 0.22] },
    streets: LONDON_STREETS,
    windows: [
      [1, 0.6, 0.26],
      [1, 0.8, 0.55],
      [0.5, 0.68, 1],
    ],
    shops: [
      [1, 0.72, 0.4],
      [1, 0.24, 0.3],
      [0.3, 0.8, 0.9],
      [0.95, 0.95, 1],
    ],
    glass: [
      [0.05, 0.07, 0.11],
      [1, 0.86, 0.64],
      [0.72, 0.86, 1],
    ],
    lawns: [
      [0.05, 0.078, 0.04],
      [0.1, 0.09, 0.075],
      [0.075, 0.1, 0.05],
    ],
    lamps: { main: [2.5, 1.35, 0.52], side: [1.7, 0.92, 0.36], pale: [1.1, 1.15, 1.25], bank: [2.3, 1.7, 1] },
    leaves: [0.036, 0.05, 0.034],
    grass: 0x151d14,
    pond: 0x1c2740,
    embankment: 0x5a4a38,
    bridges: { deck: 0x8c8272, rail: 0xb5a88e, pier: 0x9a8f7c },
    river: { deep: [0.012, 0.02, 0.042], sheen: [0.03, 0.044, 0.09], lamp: [1, 0.55, 0.22] },
    plain: {
      wall: '#212749',
      dark: '#1b2145',
      warm: '#ffc676',
      cool: '#a9d2ff',
      roof: 0x2f3763,
      road: 0x3a2a30,
      lamp: [2.4, 1.35, 0.55],
      stop: 0xd9c4a0,
      skyline: [0.62, 0.44, 0.25],
    },
  },
  sky: () => nightSky(NIGHT_HAZE),
  label: { font: '700 50px Georgia, serif', colour: '#ffe3b0', shadow: 'rgba(5,6,20,0.95)' },
  without: [],
  clearings: [],
};

export const glsl = (light: Light) => `vec3(${light.map((n) => (Number.isInteger(n) ? `${n}.0` : `${n}`)).join(', ')})`;
