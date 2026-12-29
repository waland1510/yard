import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { piccadillyLights } from './piccadilly-lights';
import type { QualityTier } from './post-processing';
import { shaftesburyFountain } from './shaftesbury-fountain';
import { detour, PAVEMENT_ROOM, streetCrowd } from './street-crowd';

export const PICCADILLY_YAW = Math.PI / 4;

export const buildPiccadillyCircus = (quality?: QualityTier) => atOnce(raisePiccadillyCircus(quality));

export function* raisePiccadillyCircus(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'piccadilly-circus';
  group.rotation.y = PICCADILLY_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paving = new THREE.PlaneGeometry(29, 29);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.25, uv.getY(i) * 7.25);
  const square = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.34 }));
  yield;
  square.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  square.position.set(0, 0.055, -22 * Math.SQRT2);
  square.receiveShadow = true;
  group.add(square);

  const screens = piccadillyLights(group, quality === 'high');
  yield;
  const jets = shaftesburyFountain(group, quality);
  jets(0);
  // The first lane passes in front of the steps and behind the bus shelter, the others arc behind the steps.
  const walk = streetCrowd(group, {
    quality,
    seed: 79,
    count: 68,
    reach: 16.8,
    room: PAVEMENT_ROOM,
    path(x, lane) {
      if (lane === 0) return 7.3 + Math.hypot(x, 3.4) + detour(x, 8.4, 2.4);
      const round = 8.48 + lane * 0.76 + Math.hypot(x * 0.64, 10.75);
      const along = Math.abs(x) + 7.4 + lane * 0.85;
      return along + 0.5 * Math.log(1 + Math.exp((round - along) / 0.5));
    },
  });
  for (const side of [-1, 1]) {
    markLamp(
      group,
      { colour: side < 0 ? 0xff5a30 : 0x3aa2ff, intensity: 1.9, reach: 18, size: 3, key: true },
      { x: side * 9.5, y: 4.65, z: -19.8 }
    );
  }
  markLamp(group, { colour: 0xff9a5c, intensity: 1.3, reach: 17, size: 3 }, { x: 0, y: 4.6, z: -20.5 });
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
