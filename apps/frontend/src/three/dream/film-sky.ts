import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng, pickFloat } from '../rng';
import { HAZE, SUNDOWN } from './film-dusk';

const SUNDOWN_AT = Math.atan2(SUNDOWN[1], SUNDOWN[0]) / (Math.PI * 2) + 0.5;

export function eveningSky(): THREE.CanvasTexture {
  const rng = makeRng(1959);
  const haze = new THREE.Color(HAZE).getStyle();
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#26235f');
    gradient.addColorStop(0.22, '#4a3f93');
    gradient.addColorStop(0.36, '#8a62b4');
    gradient.addColorStop(0.44, '#cf84b4');
    gradient.addColorStop(0.475, '#e39ab0');
    // The ground ends short of the horizon, so the sky down there has to look like the haze over it.
    gradient.addColorStop(0.5, haze);
    gradient.addColorStop(1, haze);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (const lap of [-1, 0, 1]) {
      const x = (SUNDOWN_AT + lap) * 1024;
      const glow = ctx.createRadialGradient(x, 250, 10, x, 250, 300);
      glow.addColorStop(0, 'rgba(255, 176, 120, 0.85)');
      glow.addColorStop(0.35, 'rgba(255, 130, 140, 0.45)');
      glow.addColorStop(1, 'rgba(255, 120, 170, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 300, 0, 600, 256);
    }
    for (let i = 0; i < 150; i++) {
      ctx.fillStyle = `rgba(255, 244, 236, ${pickFloat(rng, 0.15, 0.8)})`;
      const size = rng() < 0.12 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() ** 1.4 * 150, size, size);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}
