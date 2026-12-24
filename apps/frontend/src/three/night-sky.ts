import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { NIGHT_HAZE } from './night-scale';
import { makeRng, pickFloat } from './rng';

export function nightSky(): THREE.CanvasTexture {
  const rng = makeRng(1888);
  const haze = new THREE.Color(NIGHT_HAZE).getStyle();
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#050816');
    gradient.addColorStop(0.28, '#141a48');
    gradient.addColorStop(0.4, '#33296a');
    gradient.addColorStop(0.45, '#5b3d6b');
    // The ground ends short of the horizon, so the sky down there has to look like the haze over it.
    gradient.addColorStop(0.5, haze);
    gradient.addColorStop(0.64, haze);
    gradient.addColorStop(1, '#0a0c1c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = `rgba(226, 232, 255, ${pickFloat(rng, 0.15, 0.85)})`;
      const size = rng() < 0.1 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() * 215, size, size);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

export function glowTexture(): THREE.CanvasTexture {
  return paintTexture(64, 64, (ctx) => {
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/**
 * A camera-facing picture. Points rather than a sprite: the contact-shadow pass skips
 * points but draws a sprite's quad as a solid black card.
 */
export function billboard(map: THREE.Texture, size: number, color: THREE.ColorRepresentation, additive: boolean) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const material = new THREE.PointsMaterial({
    map,
    size,
    color,
    transparent: true,
    depthTest: !additive,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
