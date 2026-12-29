import * as THREE from 'three';
import { makeGrassTexture, makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { buildFountain } from './park-fountain';
import { plantGarden } from './park-garden';
import { buildParkGates } from './park-gates';
import { parkGround } from './park-ground';
import { addSunrise } from './park-sunrise';
import type { QualityTier } from './post-processing';

function plainGround(group: THREE.Group): undefined {
  const grass = new THREE.MeshStandardMaterial({ map: makeGrassTexture(), color: 0xb4cd77 });
  const paving = new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0xffddb0 });
  const gravel = new THREE.MeshStandardMaterial({ color: 0xc6a779, roughness: 0.97 });
  function strip(width: number, start: number, end: number, y: number, material: THREE.Material) {
    const geo = new THREE.PlaneGeometry(width, end - start);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / 4, (uv.getY(i) * (end - start)) / 4);
    const path = new THREE.Mesh(geo, material);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, y, -(start + end) / 2);
    path.receiveShadow = true;
    group.add(path);
  }
  strip(130, 7.8, 70, 0.043, grass);
  strip(15.6, 5.3, 7.8, 0.054, paving);
  strip(18, 7.8, 10, 0.069, paving);
  strip(5, 10, 47, 0.075, gravel);
  strip(7.36, 7.8, 11.8, 0.081, paving);
  const court = new THREE.Mesh(new THREE.CircleGeometry(5.1, 48), gravel);
  court.rotation.x = -Math.PI / 2;
  court.position.set(0, 0.079, -19);
  court.receiveShadow = true;
  group.add(court);
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.16, 0.3), gravel);
  kerb.position.set(0, 0.08, -5.15);
  group.add(kerb);
}

export const buildRegentsPark = (quality?: QualityTier) => atOnce(raiseRegentsPark(quality));

export function* raiseRegentsPark(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'regents-park';
  // The only unused arm of the junction is west.
  group.rotation.y = Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stir = quality === 'high' ? parkGround(group) : plainGround(group);
  yield;

  const sign = buildParkGates(group, quality);
  const sun = addSunrise(group);
  yield;
  const spray = buildFountain(group, quality);
  yield;
  const leaves = plantGarden(group, reduced, quality);
  yield;
  spray(0);
  leaves?.(0);

  return {
    group,
    tick(time: number) {
      if (reduced) return;
      sun.value = time;
      leaves?.(time);
      stir?.(time);
      spray(time);
    },
    dispose() {
      disposeLandmark(group, [sign]);
    },
  };
}
