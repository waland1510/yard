import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { CityPaint } from '../city-look';
import { CITY_HAZE_RANGE } from '../night-scale';
import { makeRng, pickFloat } from '../rng';

export const HAZE = 0x28535a;
/** How much further one sees here than in London at night. */
export const CLEAR_AIR = 1.2;

/** Where the last light is: a direction on the map. */
const SUNDOWN = [-0.86, -0.51] as const;
const SUNDOWN_AT = Math.atan2(SUNDOWN[1], SUNDOWN[0]) / (Math.PI * 2) + 0.5;

export const BLUE_HOUR: CityPaint = {
  haze: HAZE,
  hazeRange: [CITY_HAZE_RANGE[0] * CLEAR_AIR, CITY_HAZE_RANGE[1] * CLEAR_AIR],
  ground: { fine: 0x24443f, plain: 0x24443f },
  shade: [
    [0.06, 0.09, 0.105],
    [0.17, 0.27, 0.32],
  ],
  moon: [0.74, 0.7, 0.58],
  bricks: [
    [0.58, 0.61, 0.58],
    [0.62, 0.55, 0.42],
    [0.3, 0.39, 0.42],
  ],
  slates: [
    [0.16, 0.36, 0.36],
    [0.42, 0.42, 0.38],
    [0.62, 0.46, 0.17],
  ],
  lamplight: { walls: [1.15, 0.86, 0.42], kerbs: [1, 0.84, 0.5], roads: [0.95, 0.76, 0.4] },
  streets: {
    tarmac: [0.1, 0.13, 0.145],
    kerb: [0.36, 0.42, 0.42],
    lit: [0.5, 2.2],
    cars: { paint: [0.05, 0.06, 0.07], variety: 0.02 },
  },
  windows: [
    [1.5, 1.08, 0.46],
    [1.2, 1.1, 0.86],
    [0.32, 0.9, 0.86],
  ],
  shops: [
    [1, 0.86, 0.56],
    [0.3, 0.85, 0.8],
    [0.62, 0.55, 1],
    [0.92, 0.97, 1],
  ],
  glass: [
    [0.03, 0.05, 0.06],
    [1, 0.87, 0.58],
    [0.45, 0.94, 0.92],
  ],
  lawns: [
    [0.06, 0.15, 0.12],
    [0.3, 0.34, 0.33],
    [0.05, 0.19, 0.2],
  ],
  lamps: { main: [2.5, 1.8, 0.68], side: [1.35, 1.05, 0.5], pale: [0.4, 0.95, 0.95], bank: [1.25, 1.45, 1.25] },
  leaves: [0.06, 0.17, 0.12],
  grass: 0x1c3f38,
  pond: 0x2f7f88,
  embankment: 0x8fa3a4,
  bridges: { deck: 0xa9b6b4, rail: 0xd6dcd2, pier: 0x8ea0a2 },
  river: { deep: [0.012, 0.07, 0.085], sheen: [0.06, 0.24, 0.26], lamp: [0.75, 0.82, 0.55] },
  plain: {
    wall: '#7d8a86',
    dark: '#3c5054',
    warm: '#ffd98a',
    cool: '#9fe9e4',
    roof: 0x567c7a,
    road: 0x33464c,
    lamp: [2.3, 1.7, 0.7],
    stop: 0xdfe5da,
    skyline: [0.5, 0.56, 0.52],
  },
};

export function lastLight(): THREE.CanvasTexture {
  const rng = makeRng(0x7a12);
  const haze = new THREE.Color(HAZE).getStyle();
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#04121b');
    gradient.addColorStop(0.24, '#0a2a38');
    gradient.addColorStop(0.38, '#175060');
    gradient.addColorStop(0.46, '#3a7f86');
    // The ground ends short of the horizon, so the sky down there has to look like the haze over it.
    gradient.addColorStop(0.505, haze);
    gradient.addColorStop(1, haze);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (const lap of [-1, 0, 1]) {
      const x = (SUNDOWN_AT + lap) * 1024;
      ctx.save();
      ctx.setTransform(1, 0, 0, 0.3, x, 246);
      const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 330);
      glow.addColorStop(0, 'rgba(255, 226, 160, 0.92)');
      glow.addColorStop(0.3, 'rgba(240, 206, 150, 0.6)');
      glow.addColorStop(1, 'rgba(150, 190, 170, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-330, -330, 660, 380);
      ctx.restore();
    }
    for (let i = 0; i < 330; i++) {
      ctx.fillStyle = `rgba(226, 246, 250, ${pickFloat(rng, 0.15, 0.85)})`;
      const size = rng() < 0.1 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() ** 1.3 * 180, size, size);
    }
    for (let i = 0; i < 46; i++) {
      const [x, y, long] = [rng() * 1024, pickFloat(rng, 186, 238), pickFloat(rng, 50, 170)];
      const near = Math.abs(((x / 1024 - SUNDOWN_AT + 1.5) % 1) - 0.5);
      const wisp = ctx.createRadialGradient(0, 0, 0, 0, 0, long);
      wisp.addColorStop(0, near < 0.16 ? 'rgba(255, 222, 170, 0.34)' : 'rgba(120, 178, 186, 0.2)');
      wisp.addColorStop(1, 'rgba(120, 178, 186, 0)');
      ctx.fillStyle = wisp;
      for (const wrap of [-1024, 0, 1024]) {
        ctx.setTransform(1, 0, 0, pickFloat(rng, 0.01, 0.018), x + wrap, y);
        ctx.fillRect(-long, -long, long * 2, long * 2);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}
