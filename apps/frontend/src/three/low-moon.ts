import * as THREE from 'three';
import { paintTexture } from './canvas-textures';

type LowMoon = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

/** The caller frees the moon and its map. */
export function lowMoon(): { moon: LowMoon; map: THREE.Texture } {
  const map = paintTexture(256, 256, (ctx) => {
    const haze = ctx.createRadialGradient(128, 128, 22, 128, 128, 128);
    haze.addColorStop(0, 'rgba(255,214,176,.3)');
    haze.addColorStop(0.18, 'rgba(255,196,164,.1)');
    haze.addColorStop(0.45, 'rgba(255,190,160,.025)');
    haze.addColorStop(1, 'rgba(255,180,150,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffe9cc';
    ctx.beginPath();
    ctx.arc(128, 128, 22, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, y, r] of [
      [119, 119, 9],
      [130, 115, 7],
      [138, 125, 7],
      [134, 131, 5],
      [118, 133, 6],
    ]) {
      const sea = ctx.createRadialGradient(x, y, 0, x, y, r);
      sea.addColorStop(0, 'rgba(150,122,110,.4)');
      sea.addColorStop(0.6, 'rgba(150,122,110,.24)');
      sea.addColorStop(1, 'rgba(150,122,110,0)');
      ctx.fillStyle = sea;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false })
  );
  moon.name = 'set-sky';
  return { moon, map };
}
