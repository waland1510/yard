import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { MARQUEE } from './oxford-bills';
import { oxfordCorner } from './oxford-front';
import { addOxfordLights, CENTRE, RADIUS } from './oxford-lights';
import { plainEntrance } from './oxford-plain';
import { oxfordRoads } from './oxford-roads';
import { marquee, oxfordFront, oxfordRibbon } from './oxford-textures';
import type { QualityTier } from './post-processing';
import { PAVEMENT_ROOM, streetCrowd } from './street-crowd';

export const OXFORD_YAW = (-3 * Math.PI) / 4;

function plainCorner(group: THREE.Group) {
  const slate = new THREE.MeshStandardMaterial({ color: 0x37334e, roughness: 0.46 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xd6bda3 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe4a36d, roughness: 0.29, metalness: 0.23 });
  const pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.034, 0.73) });
  const blue = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.017, 2.65, 4.7) });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 1.96, 0.52) });
  function band(y: number, r: number, h: number, mat: THREE.Material, span = Math.PI / 2, angle = 0) {
    const strip = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, false, angle - span / 2, span), mat);
    strip.position.set(0, y, -CENTRE);
    group.add(strip);
  }
  band(6, RADIUS - 0.06, 12, slate);
  for (const y of [4.64, 8.16, 11.96]) {
    band(y, 15.37, 0.26, slate);
    band(y + 0.18, 15.26, 0.1, brass);
    band(y, 15.4, 0.074, pink, Math.PI / 4, -Math.PI / 8);
    band(y, 15.4, 0.074, blue, Math.PI / 4, Math.PI / 8);
  }
  band(12.22, 15.25, 0.21, ivory);
  band(12.38, 15.33, 0.1, gold);
  band(12.72, 14.7, 0.68, slate);
  band(13.07, 14.8, 0.11, brass);

  const blocks = new Map<THREE.Material, THREE.Matrix4[]>();
  const transform = new THREE.Object3D();
  function trim(mat: THREE.Material, angle: number, r: number, y: number, w: number, h: number, d: number) {
    transform.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r - CENTRE);
    transform.rotation.y = angle;
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    const matrix = transform.matrix.clone();
    const batch = blocks.get(mat);
    if (batch) batch.push(matrix);
    else blocks.set(mat, [matrix]);
  }
  for (let i = 0; i <= 15; i++) {
    const a = ((i / 15 - 0.5) * Math.PI) / 2;
    trim(ivory, a, 15.08, 10.04, 0.22, 3.54, 0.32);
    trim(brass, a, 15.15, 11.62, 0.39, 0.23, 0.36);
    trim(i < 8 ? pink : blue, a, 15.25, 9.86, 0.065, 2.82, 0.04);
  }
  for (let i = 0; i <= 120; i++) {
    const a = ((i / 120 - 0.5) * Math.PI) / 2;
    trim(gold, a, 15.38, 8.39, 0.068, 0.074, 0.08);
    trim(gold, a, 15.38, 4.39, 0.074, 0.078, 0.08);
  }
  for (const side of [-1, 1]) {
    for (const offset of [0.15, 0.267, 0.383, 0.5]) {
      const angle = (side * offset * Math.PI) / 2;
      trim(slate, angle, 15.01, 1.7, 0.25, 3.4, 0.46);
      trim(side < 0 ? pink : blue, angle, 15.26, 1.79, 0.084, 3.19, 0.07);
      trim(brass, angle, 15.1, 0.34, 0.45, 0.61, 0.54);
    }
  }
  band(3.68, 16.6, 1.14, slate, 0.46);
  for (const y of [3.16, 4.2]) band(y, 16.7, 0.068, gold, 0.46);
  for (let i = -14; i <= 14; i++) trim(gold, i * 0.0152, 16.46, 3.07, 0.075, 0.06, 0.075);
  for (const side of [-1, 1]) {
    trim(slate, side * 0.2325, 15.85, 3.68, 0.07, 1.2, 1.78);
    for (const y of [3.16, 4.2]) trim(gold, side * 0.2345, 15.9, y, 0.05, 0.068, 1.66);
    for (const [y, h] of [
      [4.2, 8.4],
      [10.75, 4.7],
    ])
      trim(slate, side * (Math.PI / 4 - 0.008), 15.16, y, 0.3, h, 0.44);
  }
  for (const [mat, matrices] of blocks) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    group.add(mesh);
  }
  return plainEntrance(group);
}

export const buildOxfordCircus = (quality?: QualityTier) => atOnce(raiseOxfordCircus(quality));

export function* raiseOxfordCircus(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'oxford-circus';
  group.rotation.y = OXFORD_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const front = fine ? oxfordRibbon() : oxfordFront();
  yield;
  const lettering = marquee(fine);
  yield;
  const animate = addOxfordLights(group, front, fine);

  const paving = new THREE.PlaneGeometry(24, 24);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
  const square = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.38 }));
  yield;
  square.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  square.position.set(0, 0.055, -19.5 * Math.SQRT2);
  square.receiveShadow = true;
  group.add(square);

  const painted = [front, lettering];
  if (fine) oxfordCorner(group, lettering);
  else painted.push(plainCorner(group));
  yield;
  const canopy = new THREE.CylinderGeometry(16.66, 16.66, 0.95, 36, 1, true, -0.224, 0.448);
  if (fine) {
    const at = canopy.getAttribute('uv');
    const [, low, , high] = MARQUEE;
    for (let i = 0; i < at.count; i++) at.setY(i, low + at.getY(i) * (high - low));
  }
  const sign = new THREE.Mesh(
    canopy,
    new THREE.MeshBasicMaterial({ map: lettering, color: new THREE.Color(1.7, 1.4, 1.2) })
  );
  sign.name = 'oxford-marquee';
  sign.position.set(0, 3.68, -CENTRE);
  group.add(sign);
  for (const side of [-1, 1]) {
    markLamp(
      group,
      { colour: side < 0 ? 0xff2e78 : 0x2bc4ff, intensity: 1.2, reach: 13, size: 1.5 },
      { x: side * 5.9, y: 3.2, z: -14.4 }
    );
  }
  markLamp(group, { colour: 0xff9d58, intensity: 0.6, reach: 9, size: 1.5 }, { x: 0, y: 2.65, z: -15.95 });
  if (fine) {
    for (const side of [-1, 1]) {
      markLamp(
        group,
        { colour: side < 0 ? 0xff4f96 : 0x4fc4ff, intensity: 0.75, reach: 10, size: 1.2 },
        { x: side * 6.4, y: 8.9, z: -15.6 }
      );
    }
  }

  const walk = streetCrowd(group, {
    quality,
    seed: 670,
    count: 60,
    stray: 0.1,
    reach: 15.6,
    room: PAVEMENT_ROOM,
    path: (x, lane) => 7.5 + lane * 0.85 + Math.hypot(x, 4.3),
  });
  yield;
  const traffic = oxfordRoads(group, fine);
  yield;
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      walk(t);
      traffic(t);
      animate(t);
    },
    dispose() {
      disposeLandmark(group, painted);
    },
  };
}
