import type { District } from './districts';

interface DistrictSky {
  zenith: number;
  horizon: number;
  ground: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  weather?: 'none' | 'streaks';
  fogRange: [number, number];
  environment: number;
  sky: readonly (readonly [number, string])[];
}

export const DISTRICT_SKIES: Record<District, DistrictSky> = {
  city: {
    zenith: 0x071230,
    horizon: 0x5f7fa8,
    ground: 0x0c1526,
    sunColor: 0xa9c8ff,
    sunIntensity: 1.15,
    sunPosition: [-22, 38, 26],
    hemiSky: 0x8fb0e8,
    hemiGround: 0xc79a72,
    hemiIntensity: 0.72,
    weather: 'none',
    fogRange: [42, 210],
    environment: 0.2,
    sky: [
      [0.24, '#0d2150'],
      [0.36, '#23508a'],
      [0.44, '#7c8fc0'],
      [0.485, '#ffb58a'],
      [0.505, '#ffd9a8'],
    ],
  },
  soho: {
    zenith: 0x0a0720,
    horizon: 0x3a2350,
    ground: 0x0d0818,
    sunColor: 0x9aa6ff,
    sunIntensity: 0.7,
    sunPosition: [16, 34, -20],
    hemiSky: 0x8d86e8,
    hemiGround: 0xe0708c,
    hemiIntensity: 0.72,
    fogRange: [26, 120],
    environment: 0.16,
    sky: [
      [0.3, '#130d36'],
      [0.42, '#35205c'],
      [0.49, '#7a3568'],
    ],
  },
  kensington: {
    zenith: 0x2f77c8,
    horizon: 0xf7e2ba,
    ground: 0xcdb493,
    sunColor: 0xffcf94,
    sunIntensity: 3.9,
    sunPosition: [-34, 40, 30],
    hemiSky: 0xcfe6ff,
    hemiGround: 0xf0c79c,
    hemiIntensity: 1.5,
    weather: 'none',
    fogRange: [50, 230],
    environment: 0.36,
    sky: [
      [0.3, '#4f97dc'],
      [0.41, '#86bfe9'],
      [0.465, '#d3e4e2'],
      [0.495, '#ffe0ad'],
    ],
  },
  east: {
    zenith: 0x35509a,
    horizon: 0xf7a27c,
    ground: 0x6d4a4a,
    sunColor: 0xffa869,
    sunIntensity: 2.7,
    sunPosition: [38, 25, 20],
    hemiSky: 0xb7b9f2,
    hemiGround: 0xd98a66,
    hemiIntensity: 0.92,
    weather: 'none',
    fogRange: [38, 170],
    environment: 0.24,
    sky: [
      [0.24, '#5b6fb4'],
      [0.35, '#b388b6'],
      [0.43, '#ff9a80'],
      [0.485, '#ffc98f'],
    ],
  },
  southbank: {
    zenith: 0x2f8fd0,
    horizon: 0xcfe6ee,
    ground: 0x9aa7a8,
    sunColor: 0xfff3da,
    sunIntensity: 3.3,
    sunPosition: [30, 42, -26],
    hemiSky: 0xcdeaff,
    hemiGround: 0xa9b7b4,
    hemiIntensity: 1.05,
    weather: 'none',
    fogRange: [80, 380],
    environment: 0.34,
    sky: [
      [0.28, '#5fb2e0'],
      [0.4, '#a4d8ee'],
      [0.48, '#f1f6ec'],
    ],
  },
  north: {
    zenith: 0x7396b4,
    horizon: 0xf6cf92,
    ground: 0x9c7a55,
    sunColor: 0xffc477,
    sunIntensity: 3.5,
    sunPosition: [36, 24, -28],
    hemiSky: 0xcfdcec,
    hemiGround: 0xd29a5e,
    hemiIntensity: 0.9,
    weather: 'none',
    fogRange: [40, 190],
    environment: 0.24,
    sky: [
      [0.28, '#8fb4cf'],
      [0.4, '#e9d3ac'],
      [0.47, '#ffd48a'],
      [0.5, '#ffbf70'],
    ],
  },
  bloomsbury: {
    zenith: 0x232553,
    horizon: 0x9a83ae,
    ground: 0x2c2740,
    sunColor: 0xd9b8ff,
    sunIntensity: 1.35,
    sunPosition: [-26, 30, -18],
    hemiSky: 0xb1b0f0,
    hemiGround: 0xdf9f7a,
    hemiIntensity: 0.85,
    weather: 'none',
    fogRange: [20, 98],
    environment: 0.2,
    sky: [
      [0.26, '#3a3c7c'],
      [0.37, '#7469a8'],
      [0.45, '#c48fae'],
      [0.495, '#f4b79c'],
    ],
  },
};
