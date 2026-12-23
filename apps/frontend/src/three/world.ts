import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import type { LandmarkScene } from '../core/map-data';
import { createDetailGovernor } from './detail-governor';
import { DISTRICT_SKIES } from './district-skies';
import { FOG_TINT } from './palette';
import { createPostProcessing, type QualityTier } from './post-processing';
import { setVehicleEnvironment } from './vehicles';
import { createWeather } from './weather';

export interface World {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  addTick: (fn: (dt: number, t: number) => void) => () => void;
  /** Switch the post-processing fidelity tier (#3). */
  setQuality: (tier: QualityTier) => void;
  /** Apply a theme's sky, fog and lighting. */
  setAtmosphere: (themeId: string) => void;
  /** Hold the last frame on screen without simulating or drawing. */
  setPaused: (paused: boolean) => void;
  /** Something opaque lies over the street: draw it only when it has been rebuilt. */
  setCovered: (covered: boolean) => void;
  /** Ready a street that has just been built, holding the last frame, so its first one doesn't freeze. */
  prepare: (signal?: AbortSignal) => Promise<void>;
  /** Keep the sharpness as it is, so a cinematic never changes halfway. */
  holdDetail: (held: boolean) => void;
  /** How fast the street runs: 1 is normal, lower is slow motion. */
  setPace: (pace: number) => void;
  destroy: () => void;
}

// Sky, fog and light per theme. The horizon doubles as the fog colour so distant
// procedural buildings melt cleanly into the sky.
interface Atmosphere {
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
  fogRange?: [number, number];
  environment?: number;
  /** Gradient stops between the zenith and the horizon band, as [offset, colour]. */
  sky?: readonly (readonly [number, string])[];
}

const LONDON_DAY: Atmosphere = {
  zenith: 0x7ea3cf,
  horizon: FOG_TINT,
  ground: 0xead9c3,
  sunColor: 0xffe4bd,
  sunIntensity: 2.6,
  sunPosition: [22, 58, 30],
  hemiSky: 0x9fbde0,
  hemiGround: 0x6a5a48,
  hemiIntensity: 0.65,
};

// Violet dusk over wizarding London: low amber sun, lavender haze.
const WIZARDING_DUSK: Atmosphere = {
  zenith: 0x241d4a,
  horizon: 0x9b86b6,
  ground: 0x4c4060,
  sunColor: 0xffb98a,
  sunIntensity: 1.7,
  sunPosition: [34, 30, -22],
  hemiSky: 0x7d6fb8,
  hemiGround: 0x2e2438,
  hemiIntensity: 0.7,
};

// Sunny Barbie World: clear blue overhead melting into pink haze.
const DREAM_DAY: Atmosphere = {
  zenith: 0x3fb2ff,
  horizon: 0xffb8dc,
  ground: 0xffe0f0,
  sunColor: 0xfff0e6,
  sunIntensity: 2.8,
  sunPosition: [26, 60, 24],
  hemiSky: 0xffc4e1,
  hemiGround: 0xd9a0c0,
  hemiIntensity: 0.85,
};

const RUSH_HOUR: Atmosphere = {
  zenith: 0x10103a,
  horizon: 0xffb485,
  ground: 0x492f48,
  sunColor: 0xffb274,
  sunIntensity: 1.75,
  sunPosition: [-32, 19, 6],
  hemiSky: 0xb9bbec,
  hemiGround: 0xb88068,
  hemiIntensity: 0.58,
  weather: 'none',
  fogRange: [32, 96],
  environment: 0.12,
  sky: [
    [0.26, '#313264'],
    [0.35, '#91557e'],
    [0.43, '#fa8c66'],
    [0.49, '#ffcb99'],
  ],
};

const CITY_BLUE_HOUR: Atmosphere = {
  zenith: 0x040d28,
  horizon: 0x6bacca,
  ground: 0x102332,
  sunColor: 0xaddbff,
  sunIntensity: 1.06,
  sunPosition: [-8, 26, 32],
  hemiSky: 0x9dbadc,
  hemiGround: 0x796766,
  hemiIntensity: 0.48,
  weather: 'streaks',
  fogRange: [33, 104],
  environment: 0.14,
  sky: [
    [0.26, '#091c44'],
    [0.36, '#1f5676'],
    [0.49, '#6bacca'],
  ],
};

const CATHEDRAL_SUNSET: Atmosphere = {
  zenith: 0x342e68,
  horizon: 0xffaf66,
  ground: 0x79534d,
  sunColor: 0xffac4d,
  sunIntensity: 4.2,
  sunPosition: [40, 18, 23],
  hemiSky: 0xe9cbde,
  hemiGround: 0xb58075,
  hemiIntensity: 0.72,
  weather: 'none',
  fogRange: [36, 98],
  environment: 0.15,
  sky: [
    [0.2, '#352c66'],
    [0.29, '#af495d'],
    [0.38, '#ff7939'],
    [0.47, '#ffc051'],
  ],
};

const TOWER_NIGHT: Atmosphere = {
  zenith: 0x020617,
  horizon: 0x678ca6,
  ground: 0x091421,
  sunColor: 0xa3d7ff,
  sunIntensity: 1.06,
  sunPosition: [9, 21, 32],
  hemiSky: 0x8eb8e5,
  hemiGround: 0x565367,
  hemiIntensity: 0.32,
  weather: 'none',
  fogRange: [23, 65],
  environment: 0.065,
  sky: [
    [0.25, '#051127'],
    [0.36, '#183658'],
    [0.49, '#678ca6'],
  ],
};

const PREMIERE_NIGHT: Atmosphere = {
  zenith: 0x06071c,
  horizon: 0x59364f,
  ground: 0x1c0b1b,
  sunColor: 0xa0b3ff,
  sunIntensity: 0.78,
  sunPosition: [13, 31, -9],
  hemiSky: 0xa5acff,
  hemiGround: 0xee9470,
  hemiIntensity: 0.61,
  weather: 'none',
  fogRange: [26, 82],
  environment: 0.17,
  sky: [
    [0.35, '#111334'],
    [0.46, '#382347'],
    [0.5, '#854151'],
  ],
};

const PICCADILLY_BLUE_HOUR: Atmosphere = {
  zenith: 0x030c26,
  horizon: 0x535188,
  ground: 0x120c26,
  sunColor: 0x8ac7ff,
  sunIntensity: 0.84,
  sunPosition: [-27, 24, 9],
  hemiSky: 0x8ab4f5,
  hemiGround: 0xdf8272,
  hemiIntensity: 0.54,
  weather: 'none',
  fogRange: [29, 85],
  environment: 0.17,
  sky: [
    [0.32, '#081844'],
    [0.43, '#233672'],
    [0.49, '#785084'],
  ],
};

const OXFORD_NIGHT: Atmosphere = {
  zenith: 0x070417,
  horizon: 0x794478,
  ground: 0x180d31,
  sunColor: 0x8986ff,
  sunIntensity: 0.67,
  sunPosition: [18, 28, -32],
  hemiSky: 0x9b9cef,
  hemiGround: 0xbf5487,
  hemiIntensity: 0.55,
  weather: 'none',
  fogRange: [25, 87],
  environment: 0.12,
  sky: [
    [0.32, '#160f3f'],
    [0.43, '#472568'],
    [0.49, '#a33f79'],
  ],
};

const BAKER_NIGHT: Atmosphere = {
  zenith: 0x050e1d,
  horizon: 0x537e87,
  ground: 0x111d29,
  sunColor: 0xaae3ff,
  sunIntensity: 0.56,
  sunPosition: [-23, 26, 6],
  hemiSky: 0x87bbdb,
  hemiGround: 0x907b74,
  hemiIntensity: 0.38,
  weather: 'none',
  fogRange: [15, 54],
  environment: 0.08,
  sky: [
    [0.31, '#10253d'],
    [0.49, '#537e87'],
  ],
};

const STATION_EVENING: Atmosphere = {
  weather: 'streaks',
  fogRange: [26, 93],
  environment: 0.1,
  zenith: 0x101939,
  horizon: 0x546c9a,
  ground: 0x242433,
  sunColor: 0x9bc6ff,
  sunIntensity: 0.82,
  sunPosition: [-18, 32, 8],
  hemiSky: 0x87afff,
  hemiGround: 0xb06c54,
  hemiIntensity: 0.54,
  sky: [
    [0.34, '#172854'],
    [0.49, '#556a97'],
    [0.52, '#aa6a69'],
  ],
};

const PARK_MORNING: Atmosphere = {
  weather: 'none',
  fogRange: [14, 62],
  zenith: 0x6294ab,
  horizon: 0xc7c5a1,
  ground: 0xba9775,
  sunColor: 0xffc270,
  sunIntensity: 3.8,
  sunPosition: [-48, 12, -10],
  hemiSky: 0xc2e2f5,
  hemiGround: 0xefba8b,
  hemiIntensity: 1.02,
  sky: [
    [0.33, '#8ac6cd'],
    [0.45, '#ffe1a5'],
    [0.5, '#ffcb98'],
  ],
};

const THAMES_DUSK: Atmosphere = {
  weather: 'none',
  fogRange: [48, 126],
  zenith: 0x070d32,
  horizon: 0x934c77,
  ground: 0x181630,
  sunColor: 0xff9571,
  sunIntensity: 1.65,
  sunPosition: [12, 8, 41],
  hemiSky: 0x949dff,
  hemiGround: 0xb65879,
  hemiIntensity: 0.78,
  sky: [
    [0.29, '#16275d'],
    [0.36, '#172d6d'],
    [0.42, '#654282'],
    [0.468, '#fe6f69'],
    [0.49, '#ffad61'],
    [0.53, '#bf6288'],
  ],
};

const MAYFAIR_EVENING: Atmosphere = {
  weather: 'none',
  fogRange: [29, 77],
  zenith: 0x060b28,
  horizon: 0x3f375e,
  ground: 0x19172c,
  sunColor: 0xffd5b9,
  sunIntensity: 0.78,
  sunPosition: [-18, 24, 11],
  hemiSky: 0x99adff,
  hemiGround: 0xd67659,
  hemiIntensity: 0.82,
  sky: [
    [0.31, '#101b4b'],
    [0.397, '#353367'],
    [0.476, '#af597a'],
    [0.51, '#ec9977'],
  ],
};

const HOLBORN_NIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [17, 60],
  zenith: 0x03091e,
  horizon: 0x437183,
  ground: 0x101929,
  sunColor: 0xa1d6ff,
  sunIntensity: 1.35,
  sunPosition: [18, 33, -12],
  hemiSky: 0x729cd1,
  hemiGround: 0xb07757,
  hemiIntensity: 0.57,
  sky: [
    [0.29, '#092341'],
    [0.4, '#23506b'],
    [0.49, '#5d8491'],
  ],
};

const SOMERSET_WINTER: Atmosphere = {
  weather: 'none',
  fogRange: [32, 104],
  zenith: 0x090f30,
  horizon: 0x97659b,
  ground: 0x3c4176,
  sunColor: 0xffded2,
  sunPosition: [-30, 33, -18],
  sunIntensity: 1.37,
  hemiSky: 0xcdeaff,
  hemiGround: 0x8499de,
  hemiIntensity: 1.1,
  environment: 0.32,
  sky: [
    [0.243, '#101a49'],
    [0.35, '#2d3773'],
    [0.46, '#a5649e'],
    [0.51, '#ffad91'],
  ],
};

const BATTERSEA_BLUE_HOUR: Atmosphere = {
  weather: 'none',
  fogRange: [68, 157],
  zenith: 0x030725,
  horizon: 0x411f53,
  ground: 0x090e20,
  sunColor: 0xb9cfff,
  sunPosition: [-24, 28, 35],
  sunIntensity: 0.73,
  hemiSky: 0x8c99ed,
  hemiGround: 0x723b64,
  hemiIntensity: 0.61,
  environment: 0.14,
  sky: [
    [0.25, '#080f35'],
    [0.35, '#192760'],
    [0.42, '#654784'],
    [0.476, '#fd806d'],
    [0.5, '#ffb461'],
  ],
};

const PORTOBELLO_SPRING: Atmosphere = {
  weather: 'none',
  fogRange: [26, 92],
  zenith: 0x3d73bc,
  horizon: 0xffe2cb,
  ground: 0x886d68,
  sunColor: 0xffe5b5,
  sunIntensity: 2.34,
  sunPosition: [-31, 29, -24],
  hemiSky: 0xc6e9ff,
  hemiGround: 0xffbc98,
  hemiIntensity: 1.18,
  environment: 0.31,
  sky: [
    [0.29, '#65acd7'],
    [0.39, '#b7e2ee'],
    [0.47, '#ffe6d3'],
  ],
};

const MUSEUM_AFTERNOON: Atmosphere = {
  weather: 'none',
  fogRange: [21, 98],
  zenith: 0x315077,
  horizon: 0x274269,
  ground: 0x34263a,
  sunColor: 0xffca8c,
  sunIntensity: 1.16,
  sunPosition: [-24, 32, 12],
  hemiSky: 0x8fbade,
  hemiGround: 0xb58d85,
  hemiIntensity: 0.58,
  environment: 0.15,
  sky: [
    [0.31, '#6493b3'],
    [0.42, '#f2ba8a'],
  ],
};

const LANTERN_NIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [15, 58],
  zenith: 0x090923,
  horizon: 0x89214f,
  ground: 0x241439,
  sunColor: 0xa69bff,
  sunIntensity: 1.1,
  sunPosition: [24, 31, -14],
  hemiSky: 0xd2bbff,
  hemiGround: 0xff774c,
  hemiIntensity: 0.68,
  environment: 0.24,
  sky: [
    [0.27, '#100e31'],
    [0.36, '#352463'],
    [0.45, '#9b3155'],
  ],
};

const SERPENTINE_DAWN: Atmosphere = {
  weather: 'none',
  fogRange: [19, 94],
  zenith: 0x395088,
  horizon: 0xffcb93,
  ground: 0x3c6458,
  sunColor: 0xffdf9a,
  sunIntensity: 2.08,
  sunPosition: [34, 19, 12],
  hemiSky: 0xfff4f8,
  hemiGround: 0x91b7bb,
  hemiIntensity: 1.08,
  environment: 0.36,
  sky: [
    [0.26, '#567ca9'],
    [0.35, '#94a8ca'],
    [0.416, '#ffa784'],
    [0.49, '#ffda99'],
  ],
};

const PALACE_EVENING: Atmosphere = {
  weather: 'none',
  fogRange: [39, 113],
  zenith: 0x101232,
  horizon: 0x945573,
  ground: 0x211832,
  sunColor: 0xffcf98,
  sunIntensity: 1.26,
  sunPosition: [25, 27, 38],
  hemiSky: 0xbcc9ff,
  hemiGround: 0xc78789,
  hemiIntensity: 0.78,
  environment: 0.27,
  sky: [
    [0.225, '#0b1543'],
    [0.307, '#232d68'],
    [0.377, '#514280'],
    [0.414, '#be5877'],
    [0.46, '#f99e67'],
  ],
};

const TRAFALGAR_TWILIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [39, 114],
  zenith: 0x09132c,
  horizon: 0x835479,
  ground: 0x191a33,
  sunColor: 0xffcc98,
  sunIntensity: 1.23,
  sunPosition: [39, 21, -7],
  hemiSky: 0xc4ccff,
  hemiGround: 0x9b7083,
  hemiIntensity: 0.7,
  environment: 0.24,
  sky: [
    [0.211, '#0f1841'],
    [0.284, '#263878'],
    [0.356, '#434280'],
    [0.421, '#a85176'],
    [0.467, '#f6935d'],
    [0.485, '#ffda97'],
  ],
};

const PIAZZA_DUSK: Atmosphere = {
  weather: 'none',
  fogRange: [18, 54],
  zenith: 0x101136,
  horizon: 0xb25f79,
  ground: 0x25152d,
  sunColor: 0xffd2ad,
  sunIntensity: 1.46,
  sunPosition: [-12, 23, 31],
  hemiSky: 0xbab3ff,
  hemiGround: 0xff957b,
  hemiIntensity: 0.92,
  environment: 0.21,
  sky: [
    [0.23, '#151440'],
    [0.32, '#38316e'],
    [0.396, '#97518c'],
    [0.451, '#ff976b'],
  ],
};

const CAMDEN_NIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [16, 56],
  zenith: 0x09051e,
  horizon: 0x73375e,
  ground: 0x16102c,
  sunColor: 0xffcaaf,
  sunIntensity: 1.45,
  sunPosition: [12, 24, 35],
  hemiSky: 0x929bff,
  hemiGround: 0xf25c94,
  hemiIntensity: 0.87,
  environment: 0.19,
  sky: [
    [0.26, '#100c32'],
    [0.36, '#30225f'],
    [0.427, '#782863'],
    [0.484, '#ef616f'],
  ],
};

const TOWER_BRIDGE_NIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [49, 93],
  zenith: 0x020414,
  horizon: 0x223560,
  ground: 0x030c26,
  sunColor: 0xaecfff,
  sunIntensity: 1.41,
  sunPosition: [-30, 25, -13],
  hemiSky: 0x8dbfff,
  hemiGround: 0x435199,
  hemiIntensity: 0.64,
  environment: 0.13,
  sky: [
    [0.28, '#030622'],
    [0.365, '#0a1441'],
    [0.414, '#152d66'],
    [0.472, '#65468a'],
    [0.49, '#d27d92'],
  ],
};

const WESTMINSTER_MIDNIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [36, 105],
  zenith: 0x02051b,
  horizon: 0x385374,
  ground: 0x070f20,
  sunColor: 0x9acfff,
  sunIntensity: 1.15,
  sunPosition: [-16, 34, -19],
  hemiSky: 0x80a6ed,
  hemiGround: 0x815743,
  hemiIntensity: 0.44,
  environment: 0.095,
  sky: [
    [0.27, '#04081e'],
    [0.376, '#0a1d3d'],
    [0.46, '#255178'],
    [0.507, '#557893'],
  ],
};

const CANAL_DUSK: Atmosphere = {
  weather: 'none',
  fogRange: [24, 78],
  zenith: 0x161646,
  horizon: 0xf88b7c,
  ground: 0x30233e,
  sunColor: 0xffb577,
  sunIntensity: 1.72,
  sunPosition: [26, 19, 3],
  hemiSky: 0xa2bcff,
  hemiGround: 0xee876f,
  hemiIntensity: 0.89,
  sky: [
    [0.29, '#282f75'],
    [0.364, '#94498d'],
    [0.415, '#fc6681'],
    [0.466, '#ffa566'],
    [0.49, '#ffda97'],
  ],
};

const MARYLEBONE_DUSK: Atmosphere = {
  weather: 'none',
  fogRange: [18, 56],
  zenith: 0x161639,
  horizon: 0xd17d72,
  ground: 0x372435,
  sunColor: 0xffb17e,
  sunIntensity: 1.38,
  sunPosition: [25, 14, 28],
  hemiSky: 0xa6baff,
  hemiGround: 0xef9364,
  hemiIntensity: 0.72,
  sky: [
    [0.29, '#393866'],
    [0.36, '#926084'],
    [0.422, '#fb8b72'],
    [0.486, '#ffd099'],
  ],
};

const LANDMARK_ATMOSPHERES: Record<LandmarkScene, Atmosphere> = {
  'tower-bridge': TOWER_BRIDGE_NIGHT,
  'somerset-house': SOMERSET_WINTER,
  battersea: BATTERSEA_BLUE_HOUR,
  'notting-hill': PORTOBELLO_SPRING,
  'natural-history-museum': MUSEUM_AFTERNOON,
  chinatown: LANTERN_NIGHT,
  'hyde-park': SERPENTINE_DAWN,
  'buckingham-palace': PALACE_EVENING,
  'trafalgar-square': TRAFALGAR_TWILIGHT,
  'covent-garden': PIAZZA_DUSK,
  'camden-market': CAMDEN_NIGHT,
  westminster: WESTMINSTER_MIDNIGHT,
  'mile-end': CANAL_DUSK,
  marylebone: MARYLEBONE_DUSK,
  holborn: HOLBORN_NIGHT,
  'bond-street': MAYFAIR_EVENING,
  waterloo: THAMES_DUSK,
  'liverpool-street': RUSH_HOUR,
  bank: CITY_BLUE_HOUR,
  'st-pauls': CATHEDRAL_SUNSET,
  'tower-hill': TOWER_NIGHT,
  'leicester-square': PREMIERE_NIGHT,
  'piccadilly-circus': PICCADILLY_BLUE_HOUR,
  'oxford-circus': OXFORD_NIGHT,
  'baker-street': BAKER_NIGHT,
  'kings-cross': STATION_EVENING,
  'regents-park': PARK_MORNING,
};

const ATMOSPHERES: Record<string, Atmosphere> = {
  classic: LONDON_DAY,
  ...LANDMARK_ATMOSPHERES,
  ...DISTRICT_SKIES,
  'harry-potter': WIZARDING_DUSK,
  barbie: DREAM_DAY,
};

/**
 * Procedural equirectangular sky gradient with soft cloud banks. Painted as
 * vertical bands (zenith -> mid -> horizon -> ground) and wrapped as an
 * equirectangular texture so THREE can sample it via scene.background.
 */
function makeSkyGradient(atmosphere: Atmosphere): THREE.CanvasTexture {
  const zenith = new THREE.Color(atmosphere.zenith);
  const horizon = new THREE.Color(atmosphere.horizon);
  const ground = new THREE.Color(atmosphere.ground);
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    // Fallback: solid horizon-tint canvas
    return new THREE.CanvasTexture(canvas);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, `#${zenith.getHexString()}`);
  const sky = atmosphere.sky ?? [[0.45, `#${horizon.clone().lerp(zenith, 0.35).getHexString()}`] as const];
  for (const [offset, colour] of sky) grad.addColorStop(offset, colour);
  // 0.62 horizon band — exactly the fog colour so fog dissolves seamlessly
  grad.addColorStop(0.62, `#${horizon.getHexString()}`);
  grad.addColorStop(0.78, `#${ground.clone().lerp(horizon, 0.4).getHexString()}`);
  grad.addColorStop(1.0, `#${ground.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // A few soft, deterministic cloud banks give the open sky depth without adding
  // geometry, animation, or draw calls. Keep the horizon clear to blend with fog.
  // Repeat each bank across the texture seam so turning the camera stays seamless.
  const clouds = [
    [0.06, 0.22, 0.14, 0.045],
    [0.29, 0.31, 0.17, 0.035],
    [0.53, 0.19, 0.12, 0.04],
    [0.76, 0.33, 0.18, 0.035],
    [0.96, 0.26, 0.13, 0.045],
  ] as const;
  ctx.save();
  ctx.globalAlpha = 0.13;
  for (const [x, y, rx, ry] of clouds) {
    for (const offset of [-1, 0, 1]) {
      ctx.save();
      ctx.translate((x + offset) * w, y * h);
      ctx.scale(rx * w, ry * h);
      const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      cloud.addColorStop(0, '#ffffff');
      cloud.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = cloud;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface TierSettings {
  maxPixelRatio: number;
  shadowMapSize: number;
  rain: boolean;
}

const TIER_SETTINGS: Record<QualityTier, TierSettings> = {
  low: { maxPixelRatio: 1, shadowMapSize: 1024, rain: false },
  high: { maxPixelRatio: 2, shadowMapSize: 4096, rain: true },
};

/**
 * Facades and plates outlive their street in a cache, and would pile up on the graphics card
 * at every stop. A texture that is used again is simply uploaded again.
 */
function unloadTextures(root: THREE.Object3D) {
  root.traverse((obj) => {
    const { material } = obj as THREE.Mesh;
    for (const m of Array.isArray(material) ? material : material ? [material] : []) {
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture && !value.isRenderTargetTexture) value.dispose();
      }
    }
  });
}

const LONGEST_PREPARE_MS = 1500;

export function createWorld(canvas: HTMLCanvasElement, { reflections = true } = {}): World {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const scene = new THREE.Scene();

  // Procedural sky gradient as the scene background. This is the *visible*
  // sky — vertical bands from a soft overcast-blue zenith through the
  // FOG_TINT horizon down to a pale cream ground reflection. The HDRI below
  // is reserved exclusively for PBR reflections via scene.environment.
  let skyTexture = makeSkyGradient(LONDON_DAY);
  scene.background = skyTexture;

  // Fog so distant procedural geometry (buildings, road arms) melts into the
  // horizon band rather than popping at the far clip plane.
  const fogColor = new THREE.Color(FOG_TINT);
  const fog = new THREE.Fog(fogColor, 45, 170);
  scene.fog = fog;
  renderer.setClearColor(fogColor, 1);

  // HDRI is loaded ONLY into scene.environment for plausible PBR reflections
  // on vehicles + streetscape. It is NOT assigned to scene.background — the
  // procedural sky above owns the visible sky.
  scene.environmentIntensity = 0.3;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let mirror: THREE.WebGLRenderTarget | null = null;
  let destroyed = false;
  let framesOwed = 0;
  const reflect = (hdr: THREE.DataTexture) => {
    // Vehicles share one reflection map, so a street that has closed must not replace the open one's.
    if (destroyed) return hdr.dispose();
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    mirror = pmrem.fromEquirectangular(hdr);
    scene.environment = mirror.texture;
    // The HDRI is a bright open-sky capture; at full intensity its irradiance alone pushes
    // sunlit diffuse past 1.0 and washes the street out. Keep it for reflections only.
    setVehicleEnvironment(mirror.texture, scene);
    hdr.dispose();
    framesOwed = 2;
  };
  if (reflections) new HDRLoader().load('/skybox/canary_wharf_512.hdr', reflect);

  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.05, 400);
  camera.position.set(0, 1.7, 0);

  // Late-morning sun: high enough that the street between the terraces stays lit and
  // buildings throw short shadows across the pavement rather than blacking out the road.
  const sun = new THREE.DirectionalLight(0xffe4bd, 2.6);
  sun.position.set(22, 58, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(TIER_SETTINGS.high.shadowMapSize);
  sun.shadow.camera.left = -55;
  sun.shadow.camera.right = 55;
  sun.shadow.camera.top = 55;
  sun.shadow.camera.bottom = -55;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 180;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // An unshadowed return from the opposite side catches the edges of coats,
  // pitched roofs and vehicle paint. Keep the light count fixed across stops.
  const bounce = new THREE.DirectionalLight(0xffffff, 0);
  scene.add(bounce);

  // Cool sky fill kept low so sun shadows keep their contrast.
  const hemi = new THREE.HemisphereLight(0x9fbde0, 0x6a5a48, 0.65);
  scene.add(hemi);
  scene.add(new THREE.AmbientLight(0xffffff, 0.06));

  // Post-processing pipeline (#3) — owns the final render. Defaults to the high tier;
  // game.tsx sets the device-appropriate tier on mount.
  const post = createPostProcessing(renderer, scene, camera, 'high');
  // Procedural weather (#9) — tier-gated rain, toggled by setQuality.
  const weather = createWeather(scene);

  const tickFns: ((dt: number, t: number) => void)[] = [];
  let raf = 0;
  let paused = false;
  let covered = false;
  let preparing = false;
  let detailHeld = false;
  let maxPixelRatio = TIER_SETTINGS.high.maxPixelRatio;
  let fullPixelRatio = 1;
  let governor = createDetailGovernor(fullPixelRatio);
  let last = performance.now();
  let pace = 1;
  let streetTime = 0;

  function applyDetail() {
    renderer.setPixelRatio(governor.pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    post.resize(governor.pixelRatio / fullPixelRatio);
    framesOwed = 2;
  }

  function fitScreen() {
    const full = Math.min(window.devicePixelRatio, maxPixelRatio);
    // A phone resizes whenever its address bar moves, which is no reason to forget what it can manage.
    if (full !== fullPixelRatio) governor = createDetailGovernor(full);
    fullPixelRatio = full;
    applyDetail();
  }
  fitScreen();

  // A rebuilt street is still drawn under its cover, so its shaders are ready and the old one never shows.
  scene.addEventListener('childadded', () => {
    framesOwed = 2;
    governor.settle();
  });

  scene.addEventListener('childremoved', ({ child }) => unloadTextures(child));

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (paused || preparing || (covered && framesOwed === 0)) return;
    framesOwed = Math.max(0, framesOwed - 1);
    if (!covered && !detailHeld && governor.frame(now - last)) applyDetail();
    const elapsed = ((now - last) / 1000) * pace;
    const dt = Math.min(0.05, elapsed);
    last = now;
    streetTime += elapsed;
    const t = streetTime;
    for (const fn of tickFns) fn(dt, t);
    weather.tick(dt, t);
    post.render();
  }
  raf = requestAnimationFrame(loop);

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    fitScreen();
  }
  window.addEventListener('resize', onResize);

  return {
    scene,
    camera,
    renderer,
    addTick(fn) {
      tickFns.push(fn);
      return () => {
        const i = tickFns.indexOf(fn);
        if (i >= 0) tickFns.splice(i, 1);
      };
    },
    setAtmosphere(themeId) {
      const a = ATMOSPHERES[themeId] ?? LONDON_DAY;
      const stillBank = a === CITY_BLUE_HOUR && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      weather.setStyle(stillBank ? 'none' : (a.weather ?? 'drops'));
      [fog.near, fog.far] = a.fogRange ?? [45, 170];
      scene.environmentIntensity = a.environment ?? 0.3;
      skyTexture.dispose();
      skyTexture = makeSkyGradient(a);
      scene.background = skyTexture;
      fog.color.setHex(a.horizon);
      renderer.setClearColor(fog.color, 1);
      sun.color.setHex(a.sunColor);
      sun.intensity = a.sunIntensity;
      sun.position.set(...a.sunPosition);
      const london = a !== WIZARDING_DUSK && a !== DREAM_DAY;
      const daylight = THREE.MathUtils.smoothstep(a.sunIntensity, 1.1, 2.6);
      post.setLondonGrade(london ? 1 - 0.35 * daylight : 0);
      if (london) {
        // Keep tall casters in front of the shadow camera even at low sun angles.
        sun.position.setLength(90);
        const [x, , z] = a.sunPosition;
        bounce.position.set(-x, Math.hypot(x, z) * 1.05, -z);
        bounce.color.setHex(sun.color.r > sun.color.b ? 0xa3caff : 0xffbf85);
      }
      bounce.intensity = london ? 0.46 - daylight * 0.15 : 0;
      sun.shadow.intensity = london ? 0.84 + 0.1 * daylight : 1;
      hemi.color.setHex(a.hemiSky);
      hemi.groundColor.setHex(a.hemiGround);
      hemi.intensity = a.hemiIntensity;
    },
    setPace(v) {
      pace = v;
    },
    setPaused(v) {
      paused = v;
      governor.settle();
    },
    setCovered(v) {
      covered = v;
      framesOwed = 2;
      governor.settle();
    },
    async prepare(signal) {
      preparing = true;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const stopWaiting = new Promise<void>((resolve) => {
        timeout = setTimeout(resolve, LONGEST_PREPARE_MS);
        signal?.addEventListener('abort', () => resolve(), { once: true });
      });
      try {
        await Promise.race([renderer.compileAsync(scene, camera), stopWaiting]);
      } finally {
        clearTimeout(timeout);
        preparing = false;
        framesOwed = 2;
        governor.settle();
      }
    },
    holdDetail(v) {
      detailHeld = v;
      governor.settle();
    },
    setQuality(tier) {
      const settings = TIER_SETTINGS[tier];
      // The two shadow maps span the same street, at four times the texel density on high.
      sun.shadow.radius = tier === 'high' ? 3.2 : 1;
      if (sun.shadow.mapSize.x !== settings.shadowMapSize) {
        sun.shadow.mapSize.setScalar(settings.shadowMapSize);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      post.setQuality(tier);
      maxPixelRatio = settings.maxPixelRatio;
      fitScreen();
      weather.setEnabled(settings.rain);
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      weather.dispose();
      post.dispose();
      skyTexture.dispose();
      mirror?.dispose();
      pmrem.dispose();
      renderer.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else (mat as THREE.Material).dispose();
        }
      });
    },
  };
}
