import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { piccadillyLights } from './piccadilly-lights';
import { shaftesburyFountain } from './shaftesbury-fountain';
import { streetCrowd } from './street-crowd';

export const PICCADILLY_YAW = Math.PI / 4;

export function buildPiccadillyCircus() {
  const group = new THREE.Group();
  group.name = 'piccadilly-circus';
  group.rotation.y = PICCADILLY_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paving = new THREE.PlaneGeometry(29, 29);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.25, uv.getY(i) * 7.25);
  const square = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.34 }));
  square.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  square.position.set(0, 0.055, -22 * Math.SQRT2);
  square.receiveShadow = true;
  group.add(square);

  const screens = piccadillyLights(group);
  const jets = shaftesburyFountain(group);
  jets(0);
  // The first lane passes in front of the steps, the others arc behind.
  const walk = streetCrowd(group, {
    seed: 79,
    count: 78,
    path(x, lane) {
      const curve = lane === 0 ? 1 : 0.8;
      const bend = Math.hypot(x * curve, lane === 0 ? 2.35 : 10.75);
      return { depth: 8.48 + lane * 0.82 + bend, slope: (x * curve * curve) / bend };
    },
  });
  for (const side of [-1, 1]) {
    const wash = new THREE.PointLight(side < 0 ? 0xff471d : 0x279aff, 87, 15);
    wash.position.set(side * 9.5, 4.65, -19.8);
    group.add(wash);
  }
  return {
    group,
    tick(time: number) {
      if (reduced) return;
      screens.time.value = time;
      jets(time);
      walk(time);
    },
    dispose() {
      disposeLandmark(group, [screens.art, screens.arcade]);
    },
  };
}
