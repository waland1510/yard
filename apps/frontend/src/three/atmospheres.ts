import type { LandmarkScene } from '../core/map-data';
import { DISTRICT_SKIES } from './district-skies';
import { FOG_TINT } from './palette';
import { ARENA_NIGHT, GOLDEN_HOUR } from './panem-skies';
import type { Atmosphere } from './sky-palette';

const LONDON_DAY: Atmosphere = {
  clouds: [0.6, 0.5],
  disc: true,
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
  clouds: [0.7, 0.55],
  disc: true,
  zenith: 0x241d4a,
  horizon: 0x7c6799,
  ground: 0x4c4060,
  sunColor: 0xffb98a,
  sunIntensity: 1.7,
  sunPosition: [34, 30, -22],
  hemiSky: 0x9484cc,
  hemiGround: 0x4a3844,
  hemiIntensity: 0.72,
  fogRange: [38, 190],
  sky: [
    [0.24, '#2c2650'],
    [0.36, '#514472'],
    [0.44, '#846889'],
    [0.475, '#b48fae'],
    [0.5, '#dba793'],
  ],
};

// Sunny Barbie World: clear blue overhead melting into pink haze.
const DREAM_DAY: Atmosphere = {
  clouds: [0.56, 0.4],
  disc: true,
  londonGrade: 0,
  vivid: 0.32,
  zenith: 0x2b86e0,
  horizon: 0xf6dce0,
  ground: 0xffe6e4,
  sunColor: 0xffeccf,
  sunIntensity: 3.3,
  sunPosition: [26, 52, 24],
  hemiSky: 0xd6e6fb,
  hemiGround: 0xe6bcae,
  hemiIntensity: 1.05,
  fogRange: [60, 230],
  sky: [
    [0.26, '#62b4f0'],
    [0.38, '#a4d8f6'],
    [0.46, '#dfe9f4'],
    [0.51, '#fbe2dc'],
  ],
};

const DREAM_SUNSET: Atmosphere = {
  clouds: [0.62, 0.7],
  disc: true,
  londonGrade: 0,
  vivid: 0.3,
  zenith: 0x5a6fc4,
  horizon: 0xffb7b0,
  ground: 0xe9b7bd,
  sunColor: 0xffb489,
  sunIntensity: 2.5,
  sunPosition: [34, 22, -26],
  hemiSky: 0xd9b8ee,
  hemiGround: 0xe0a3a8,
  hemiIntensity: 1,
  fogRange: [55, 220],
  sky: [
    [0.22, '#6a78cc'],
    [0.34, '#a48bd4'],
    [0.42, '#e79cc4'],
    [0.47, '#ffb3ac'],
    [0.51, '#ffd2a8'],
  ],
};

const DREAM_NIGHT: Atmosphere = {
  clouds: [0.3, 0.35],
  disc: true,
  londonGrade: 0,
  vivid: 0.28,
  zenith: 0x2a1f5c,
  horizon: 0xb665a8,
  ground: 0x6d4478,
  sunColor: 0xd9c4ff,
  sunIntensity: 1.25,
  sunPosition: [26, 34, -24],
  hemiSky: 0xa88ae0,
  hemiGround: 0x9a5a88,
  hemiIntensity: 0.95,
  fogRange: [45, 200],
  sky: [
    [0.22, '#31246a'],
    [0.36, '#5c3a8e'],
    [0.45, '#9d57a4'],
    [0.51, '#e58bb2'],
  ],
};

// The Capitol an hour before the anthem: embers along the skyline, slate overhead.
const CAPITOL_EMBER: Atmosphere = {
  clouds: [0.5, 0.6],
  disc: true,
  londonGrade: 0.2,
  zenith: 0x25303f,
  horizon: 0xe08a4a,
  ground: 0x6a5048,
  sunColor: 0xffa565,
  sunIntensity: 2.1,
  sunPosition: [30, 24, -28],
  hemiSky: 0x9aa4b8,
  hemiGround: 0x6a4a3a,
  hemiIntensity: 0.8,
  fogRange: [42, 200],
  sky: [
    [0.22, '#2a3546'],
    [0.36, '#4a4a5c'],
    [0.44, '#8f5f55'],
    [0.48, '#d8824a'],
    [0.51, '#f4b46a'],
  ],
};

const WIZARDING_FROST: Atmosphere = {
  clouds: [0.75, 0.6],
  disc: true,
  zenith: 0x8fa3c0,
  horizon: 0xd9d5da,
  ground: 0xc9c4c8,
  sunColor: 0xffe2bd,
  sunIntensity: 2.1,
  sunPosition: [32, 26, 22],
  hemiSky: 0xcdd6ea,
  hemiGround: 0x9d938f,
  hemiIntensity: 0.85,
  fogRange: [40, 180],
  sky: [
    [0.24, '#8ba0c0'],
    [0.38, '#b4c0d2'],
    [0.47, '#dcd8dc'],
    [0.51, '#f0ddc8'],
  ],
};

const WIZARDING_NIGHT: Atmosphere = {
  clouds: [0.45, 0.4],
  disc: true,
  zenith: 0x0c1030,
  horizon: 0x39345e,
  ground: 0x2a2540,
  sunColor: 0xb9c6ff,
  sunIntensity: 1.05,
  sunPosition: [28, 36, -26],
  hemiSky: 0x6a70b4,
  hemiGround: 0x3a3040,
  hemiIntensity: 0.68,
  fogRange: [34, 170],
  sky: [
    [0.2, '#10163c'],
    [0.36, '#232450'],
    [0.46, '#3d3866'],
    [0.51, '#5d4d74'],
  ],
};

const RUSH_HOUR: Atmosphere = {
  clouds: [0.45, 0.65],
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
  clouds: [0.95, 0.4],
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
  clouds: [0.44, 0.62],
  zenith: 0x263a74,
  horizon: 0xf7a566,
  ground: 0x6f584f,
  sunColor: 0xff9c42,
  sunIntensity: 6.4,
  sunPosition: [40.8, 21, 14],
  hemiSky: 0xb9c2ea,
  hemiGround: 0xa07a66,
  hemiIntensity: 0.55,
  weather: 'none',
  fogRange: [60, 175],
  environment: 0.15,
  vivid: 0.25,
  sky: [
    [0.14, '#2f4684'],
    [0.25, '#5b6aa6'],
    [0.34, '#a985a4'],
    [0.41, '#ea9470'],
    [0.47, '#ffae5c'],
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
  clouds: [0.95, 0.4],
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
  clouds: [0.3, 0.7],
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
  clouds: [0.5, 0.6],
  weather: 'none',
  fogRange: [48, 126],
  zenith: 0x070d32,
  horizon: 0x934c77,
  ground: 0x181630,
  sunColor: 0xff9571,
  sunIntensity: 1.65,
  sunPosition: [38, 8, 20],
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
  horizon: 0x7d6188,
  ground: 0x343a5e,
  sunColor: 0xffded2,
  sunPosition: [-30, 33, -18],
  sunIntensity: 0.95,
  hemiSky: 0xb9cdf0,
  hemiGround: 0x8a90bd,
  hemiIntensity: 0.68,
  environment: 0.27,
  sky: [
    [0.243, '#101a49'],
    [0.35, '#2b3462'],
    [0.46, '#86618a'],
    [0.51, '#dba08e'],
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
  clouds: [0.5, 0.45],
  weather: 'none',
  fogRange: [44, 210],
  zenith: 0x3f78bd,
  horizon: 0xf3dfc9,
  ground: 0x8b7a6a,
  sunColor: 0xffdcae,
  sunIntensity: 4.7,
  sunPosition: [-25, 23, -34],
  hemiSky: 0xb4cfea,
  hemiGround: 0x8f7b66,
  hemiIntensity: 0.5,
  environment: 0.3,
  sky: [
    [0.29, '#5f9fd2'],
    [0.39, '#a5cfe4'],
    [0.47, '#f0e0cc'],
  ],
};

const MUSEUM_AFTERNOON: Atmosphere = {
  indoors: true,
  clouds: [0.5, 0.6],
  weather: 'none',
  fogRange: [21, 98],
  zenith: 0x315077,
  horizon: 0x274269,
  ground: 0x34263a,
  sunColor: 0xffca8c,
  sunIntensity: 2.3,
  sunPosition: [-24, 32, 12],
  hemiSky: 0x8fbade,
  hemiGround: 0xb58d85,
  hemiIntensity: 0.62,
  environment: 0.28,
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
  clouds: [0.3, 0.65],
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
  horizon: 0x6d5570,
  ground: 0x191a33,
  sunColor: 0xffcc98,
  sunIntensity: 1.23,
  sunPosition: [39, 21, -7],
  hemiSky: 0xc4ccff,
  hemiGround: 0x8d7480,
  hemiIntensity: 0.55,
  environment: 0.24,
  sky: [
    [0.211, '#0f1841'],
    [0.284, '#263878'],
    [0.356, '#434280'],
    [0.421, '#8c5a78'],
    [0.467, '#d98d68'],
    [0.485, '#eecb9c'],
  ],
};

const PIAZZA_DUSK: Atmosphere = {
  weather: 'none',
  fogRange: [24, 74],
  zenith: 0x101136,
  horizon: 0x7f4f66,
  ground: 0x25152d,
  sunColor: 0xffd2ad,
  sunIntensity: 1.46,
  sunPosition: [-12, 23, 31],
  hemiSky: 0xbab3ff,
  hemiGround: 0xd38f7c,
  hemiIntensity: 0.82,
  environment: 0.21,
  sky: [
    [0.23, '#151440'],
    [0.32, '#332c64'],
    [0.396, '#7c4a78'],
    [0.451, '#dd8a68'],
  ],
};

const CAMDEN_NIGHT: Atmosphere = {
  weather: 'none',
  fogRange: [16, 56],
  zenith: 0x09051e,
  horizon: 0x593250,
  ground: 0x16102c,
  sunColor: 0xffcaaf,
  sunIntensity: 1.45,
  sunPosition: [12, 24, 35],
  hemiSky: 0x929bff,
  hemiGround: 0xc26a86,
  hemiIntensity: 0.87,
  environment: 0.19,
  sky: [
    [0.26, '#100c32'],
    [0.36, '#2a2154'],
    [0.427, '#5e2c58'],
    [0.484, '#bd5f66'],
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
  clouds: [0.45, 0.6],
  weather: 'none',
  fogRange: [34, 150],
  zenith: 0x161d40,
  horizon: 0xc4938a,
  ground: 0x332c36,
  sunColor: 0xffb27c,
  sunIntensity: 1.7,
  sunPosition: [27, 11, -7],
  hemiSky: 0x9db0e0,
  hemiGround: 0x9a7466,
  hemiIntensity: 0.84,
  sky: [
    [0.27, '#2d3a6c'],
    [0.35, '#6a6590'],
    [0.41, '#b97f86'],
    [0.456, '#eda47e'],
    [0.488, '#ffd49b'],
  ],
};

const MARYLEBONE_DUSK: Atmosphere = {
  clouds: [0.45, 0.6],
  weather: 'none',
  fogRange: [30, 150],
  zenith: 0x171a3c,
  horizon: 0xc98d7c,
  ground: 0x35292f,
  sunColor: 0xffb080,
  sunIntensity: 1.2,
  sunPosition: [16, 12, 34],
  hemiSky: 0x8fa2dc,
  hemiGround: 0x9c6f58,
  hemiIntensity: 0.7,
  sky: [
    [0.29, '#363a6b'],
    [0.36, '#7c6286'],
    [0.422, '#d98a78'],
    [0.486, '#f6c795'],
  ],
};

/** Over the lake at the end of the working day, which is when the streetcar is due. */
const LAKE_EVENING: Atmosphere = {
  clouds: [0.4, 0.62],
  weather: 'none',
  fogRange: [46, 210],
  zenith: 0x1d2c56,
  horizon: 0xe0a48c,
  ground: 0x333640,
  sunColor: 0xffbe8c,
  sunIntensity: 2,
  sunPosition: [-26, 16, 18],
  hemiSky: 0xa9bfe8,
  hemiGround: 0x96807a,
  hemiIntensity: 0.95,
  sky: [
    [0.26, '#31477f'],
    [0.34, '#6f7bab'],
    [0.41, '#c08fa0'],
    [0.456, '#f0a987'],
    [0.49, '#ffdca6'],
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
  'harry-potter-day': WIZARDING_FROST,
  'harry-potter-night': WIZARDING_NIGHT,
  'harry-potter-moonless': { ...WIZARDING_NIGHT, disc: false },
  barbie: DREAM_DAY,
  'barbie-dusk': DREAM_SUNSET,
  'barbie-night': DREAM_NIGHT,
  'barbie-moonless': { ...DREAM_NIGHT, disc: false },
  'hunger-games': CAPITOL_EMBER,
  'hunger-games-street': GOLDEN_HOUR,
  'hunger-games-day': GOLDEN_HOUR,
  'hunger-games-night': ARENA_NIGHT,
  'hunger-games-moonless': { ...ARENA_NIGHT, disc: false },
  toronto: LAKE_EVENING,
};
export function atmosphereNamed(name: string): Atmosphere {
  return ATMOSPHERES[name] ?? LONDON_DAY;
}

/** A world's ordinary streets need not keep the hour of its landmarks. */
export function streetSky(theme: string): string {
  const own = `${theme}-street`;
  return own in ATMOSPHERES ? own : theme;
}
