import type * as THREE from 'three';
import { type Costume, costumeBody, isCostume } from './figure-costumes';
import { forSitting, type Pattern, SHOULDERS } from './figure-pattern';
import type { Grain } from './figure-sculpt';
import { Tailor } from './figure-tailor';

type StreetCut = 'coat' | 'jacket' | 'parka' | 'dress' | 'robe';
export type Cut = StreetCut | Costume;

const PATTERNS: Record<StreetCut, Pattern> = {
  coat: {
    body: [
      [0.5, 0.216, 0.166, 0.165],
      [0.7, 0.2, 0.15, 0.156],
      [0.9, 0.183, 0.135, 0.146],
      [1.05, 0.164, 0.124, 0.118],
      [1.18, 0.173, 0.129, 0.118],
      ...SHOULDERS,
    ],
    pleats: [0.07, 5],
    sleeve: 0.062,
    cuff: 0.047,
    leg: 'trousers',
    neckline: [0.3, 1.17],
    collar: 'lapels',
  },
  jacket: {
    body: [
      [0.785, 0.179, 0.137, 0.148],
      [0.88, 0.174, 0.131, 0.144],
      [1.04, 0.153, 0.118, 0.112],
      [1.18, 0.168, 0.125, 0.116],
      ...SHOULDERS,
    ],
    pleats: [0.02, 4],
    sleeve: 0.058,
    cuff: 0.043,
    leg: 'trousers',
    neckline: [0.32, 1.13],
    collar: 'lapels',
  },
  parka: {
    body: [
      [0.735, 0.182, 0.142, 0.15],
      [0.78, 0.196, 0.156, 0.164],
      [0.95, 0.19, 0.15, 0.156],
      [1.08, 0.181, 0.143, 0.141],
      [1.2, 0.188, 0.144, 0.14],
      [1.3, 0.19, 0.138, 0.142],
      [1.36, 0.183, 0.124, 0.136],
      [1.402, 0.165, 0.104, 0.12],
      [1.437, 0.126, 0.084, 0.1],
      [1.478, 0.08, 0.07, 0.08],
    ],
    pleats: [0.015, 5],
    sleeve: 0.07,
    cuff: 0.048,
    leg: 'trousers',
    neckline: null,
    collar: 'stand',
  },
  dress: {
    body: [
      [0.47, 0.272, 0.222, 0.222],
      [0.65, 0.234, 0.188, 0.194],
      [0.85, 0.194, 0.148, 0.164],
      [0.95, 0.174, 0.13, 0.144],
      [1.07, 0.14, 0.106, 0.1],
      [1.17, 0.158, 0.122, 0.106],
      [1.26, 0.17, 0.142, 0.114],
      [1.32, 0.174, 0.126, 0.118],
      [1.37, 0.168, 0.104, 0.114],
      [1.405, 0.15, 0.086, 0.1],
      [1.437, 0.108, 0.066, 0.082],
      [1.478, 0.056, 0.046, 0.058],
    ],
    pleats: [0.13, 7],
    sleeve: 0.052,
    cuff: 0.041,
    leg: 'tights',
    neckline: [0.3, 1.26],
    collar: 'lapels',
  },
  robe: {
    body: [
      [0.045, 0.262, 0.224, 0.244],
      [0.3, 0.24, 0.198, 0.212],
      [0.62, 0.214, 0.168, 0.184],
      [0.88, 0.186, 0.142, 0.158],
      [1.06, 0.146, 0.114, 0.108],
      [1.18, 0.162, 0.126, 0.112],
      ...SHOULDERS,
    ],
    pleats: [0.12, 8],
    sleeve: 0.06,
    cuff: 0.062,
    leg: 'none',
    neckline: null,
    collar: 'round',
  },
};
const CUTS: Record<StreetCut, (body: Tailor) => Tailor> = {
  coat: (body) => body.trunk().front().pockets(0.83, 0.06).collar(),
  jacket: (body) => body.trunk().front().pockets(0.87, 0.045).collar(),
  parka: (body) => body.trunk().front().pockets(0.86, 0.13).collar().hood(),
  dress: (body) => body.trunk().front().belt(1.05).collar(),
  robe: (body) => body.trunk().drape().collar(),
};

export function figureBody(cut: Cut, grain: Grain, sits = false): THREE.BufferGeometry {
  if (isCostume(cut)) return costumeBody(cut, grain, sits);
  const body = CUTS[cut](new Tailor(sits ? forSitting(PATTERNS[cut]) : PATTERNS[cut], grain));
  return body.sleeves().hands().neck().legs().shoes().sculpt.finish(true);
}
