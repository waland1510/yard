import * as THREE from 'three';
import { Ashlar } from './ashlar';
import { makePavingTexture } from './canvas-textures';
import { cathedralClock, cathedralGlass, cathedralInscription } from './cathedral-art';
import { cathedralDome } from './cathedral-dome';
import { type CathedralFinish, cathedralFinish, type Details } from './cathedral-finish';
import { flatOpening, type Masonry, westFront } from './cathedral-front';
import { cathedralSky } from './cathedral-sky';
import { cathedralTowers } from './cathedral-towers';
import { disposeLandmark } from './dispose-landmark';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import { lathed } from './lathe';
import type { QualityTier } from './post-processing';

export const ST_PAULS_YAW = (3 * Math.PI) / 4;

function churchyard(group: THREE.Group, { block, round }: Details, finish: CathedralFinish) {
  const { stone, marble, iron, gold, shaft, sphere } = finish;
  const paving = new THREE.PlaneGeometry(32, 32);
  const tiles = paving.getAttribute('uv');
  for (let i = 0; i < tiles.count; i++) tiles.setXY(i, tiles.getX(i) * 8, tiles.getY(i) * 8);
  const court = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(1.5, 1.52, 1.6),
      map: makePavingTexture(),
      roughness: 0.39,
    })
  );
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -23.5 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);

  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.5, 1) });
  const cap = lathed(
    [
      [0, 0],
      [0.53, 0],
      [0.51, 0.09],
      [0.19, 0.32],
      [0.09, 0.59],
      [0, 0.63],
    ],
    8
  );
  for (const side of [-1, 1]) {
    for (const [x, z] of [
      [5.74, -16.67],
      [9.41, -24.3],
    ]) {
      const px = side * x;
      block(stone, px, 0.46, z, 0.91, 0.92, 0.91);
      block(marble, px, 0.96, z, 1.1, 0.16, 1.1);
      block(iron, px, 1.05, z, 0.24, 0.5, 0.24, 0, shaft);
      block(iron, px, 1.44, z, 0.093, 2.38, 0.093, 0, shaft);
      block(iron, px, 3.8, z, 0.32, 0.22, 0.32, 0, round);
      block(lamp, px, 4.34, z, 0.31, 0.89, 0.31, 0, round);
      markLamp(group, { colour: 0xffb866, intensity: 0.9, reach: 11 }, { x: px, y: 4.34, z });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        block(iron, px + 0.32 * Math.sin(a), 4.34, z + 0.32 * Math.cos(a), 0.042, 0.92, 0.042);
      }
      block(iron, px, 4.8, z, 1, 1, 1, 0, cap);
      block(gold, px, 5.49, z, 0.093, 0.13, 0.093, 0, sphere);
    }
    for (let i = 0; i < 42; i++) {
      const x = side * (5.8 + i * 0.21),
        z = -16.96 - i * 0.25;
      block(iron, x, 0.91, z, 0.058, 1.74, 0.058);
      block(gold, x, 1.81, z, 0.075, 0.146, 0.075, 0, sphere);
    }
    for (const y of [0.45, 1.55]) block(iron, side * 10.1, y, -22.085, 13.4, 0.084, 0.083, 0.872 * side);
    block(stone, side * 10.1, 0.176, -22.085, 13.54, 0.33, 0.54, 0.872 * side);
  }
}

export function buildStPauls(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'st-pauls';
  group.rotation.y = ST_PAULS_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const details = landmarkDetails();
  const finish = cathedralFinish(fine);
  const walls = new Ashlar();
  const clock = cathedralClock(),
    leaded = cathedralGlass(fine ? 1 : 0.5),
    title = cathedralInscription();
  const glass = fine
    ? new THREE.MeshStandardMaterial({
        map: leaded,
        emissive: 0xffffff,
        emissiveMap: leaded,
        emissiveIntensity: 0.5,
        roughness: 0.22,
        metalness: 0.1,
      })
    : new THREE.MeshBasicMaterial({ map: leaded });
  glass.userData.surface = 'none';
  cathedralDome(group, details, finish, fine);
  const lettering = new THREE.MeshStandardMaterial({ map: title, transparent: true, roughness: 0.6 });
  const masonry: Masonry = {
    details,
    finish,
    art: { glass, lettering, dial: new THREE.MeshBasicMaterial({ map: clock }) },
    fine,
    walls,
    opening: flatOpening(details, finish),
  };
  westFront(group, masonry);
  cathedralTowers(masonry);
  churchyard(group, details, finish);
  if (fine) walls.raise({ kind: 'stone', seed: 1675, wear: 0.6 }, group);
  details.addTo(group);
  const animate = cathedralSky(group);
  return {
    group,
    tick(t: number) {
      if (!reduced) animate(t);
    },
    dispose() {
      disposeLandmark(group, [clock, title, leaded]);
    },
  };
}
