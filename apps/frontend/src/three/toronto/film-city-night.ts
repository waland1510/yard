import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { type CityPaint, LONDON, LONDON_STREETS } from '../city-look';
import { CITY_HAZE_RANGE } from '../night-scale';
import { makeRng, pickFloat } from '../rng';

const HAZE = 0x2b3f57;

export const LAKE_NIGHT: CityPaint = {
  ...LONDON.paint,
  haze: HAZE,
  hazeRange: [CITY_HAZE_RANGE[0] * 1.1, CITY_HAZE_RANGE[1] * 1.1],
  ground: { fine: 0x16202a, plain: 0x12202e },
  shade: [
    [0.05, 0.06, 0.085],
    [0.14, 0.2, 0.3],
  ],
  moon: [0.5, 0.62, 0.86],
  bricks: [
    [0.3, 0.115, 0.08],
    [0.34, 0.2, 0.13],
    [0.36, 0.37, 0.38],
  ],
  slates: [
    [0.12, 0.13, 0.16],
    [0.16, 0.17, 0.19],
    [0.2, 0.12, 0.09],
  ],
  lamplight: { walls: [1, 0.62, 0.3], kerbs: [1, 0.72, 0.42], roads: [1, 0.66, 0.34] },
  streets: { ...LONDON_STREETS, tarmac: [0.055, 0.06, 0.07], kerb: [0.17, 0.18, 0.19], keepsRight: true },
  windows: [
    [1, 0.68, 0.34],
    [1, 0.88, 0.66],
    [0.5, 0.86, 0.95],
  ],
  shops: [
    [1, 0.74, 0.38],
    [1, 0.3, 0.2],
    [0.35, 0.9, 0.62],
    [0.95, 0.97, 1],
  ],
  glass: [
    [0.05, 0.095, 0.125],
    [1, 0.88, 0.66],
    [0.6, 0.92, 1],
  ],
  lamps: { main: [2.4, 1.5, 0.7], side: [1.6, 1, 0.48], pale: [1.05, 1.2, 1.35], bank: [1.9, 1.8, 1.5] },
  leaves: [0.12, 0.05, 0.025],
  grass: 0x1b2a1c,
  pond: 0x23425a,
  embankment: 0x66707a,
  bridges: { deck: 0x8a9096, rail: 0xa7afb6, pier: 0x7c838a },
  river: { deep: [0.01, 0.034, 0.06], sheen: [0.036, 0.075, 0.125], lamp: [1, 0.66, 0.34] },
  plain: {
    wall: '#28394b',
    dark: '#1e2d3e',
    warm: '#ffcb80',
    cool: '#a8e6f2',
    roof: 0x3a4d60,
    road: 0x2d3540,
    lamp: [2.3, 1.5, 0.75],
    stop: 0xe6d3b0,
    skyline: [0.6, 0.5, 0.42],
  },
};

export function lakeSky(): THREE.CanvasTexture {
  const rng = makeRng(501);
  const haze = new THREE.Color(HAZE).getStyle();
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#03060f');
    gradient.addColorStop(0.26, '#0a1a36');
    gradient.addColorStop(0.39, '#1b3a60');
    gradient.addColorStop(0.45, '#46506a');
    gradient.addColorStop(0.482, '#6b6068');
    // The ground ends short of the horizon, so the sky down there has to look like the haze over it.
    gradient.addColorStop(0.505, haze);
    gradient.addColorStop(1, haze);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = `rgba(226, 238, 255, ${pickFloat(rng, 0.15, 0.85)})`;
      const size = rng() < 0.1 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() ** 1.2 * 200, size, size);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}
