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
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import { lathed, type Profile } from './lathe';
import type { QualityTier } from './post-processing';

export const ST_PAULS_YAW = (3 * Math.PI) / 4;

const LAMP_FOOT: Profile = [
  [0.25, 0],
  [0.25, 0.07],
  [0.21, 0.12],
  [0.185, 0.17],
  [0.175, 0.42],
  [0.2, 0.45],
  [0.2, 0.5],
  [0.13, 0.58],
  [0.1, 0.74],
];
const FINIAL: Profile = [
  [0.03, 0],
  [0.052, 0.02],
  [0.052, 0.05],
  [0.03, 0.075],
  [0.062, 0.14],
  [0.066, 0.19],
  [0.045, 0.27],
  [0.018, 0.35],
  [0.001, 0.4],
];
/** Where the police barriers of landmarks.ts end, in the frame of the crossing. */
const PIERS = [
  [-36.72, 14.3],
  [-14.3, 36.76],
] as const;

function gatePiers({ block }: Details, { stone, marble, sphere }: CathedralFinish) {
  const at = new THREE.Vector3();
  for (const [x, z] of PIERS) {
    at.set(x, 0, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -ST_PAULS_YAW);
    for (const [material, low, high, wide] of [
      [stone, 0, 0.36, 1.12],
      [stone, 0.36, 2.2, 1],
      [marble, 2.2, 2.34, 1.12],
      [marble, 2.34, 2.46, 1.22],
      [stone, 2.46, 2.62, 0.7],
    ] as const)
      block(material, at.x, (low + high) / 2, at.z, wide, high - low, wide, -ST_PAULS_YAW);
    block(marble, at.x, 2.86, at.z, 0.29, 0.29, 0.29, 0, sphere);
  }
}

function churchyard(group: THREE.Group, details: Details, finish: CathedralFinish, fine: boolean) {
  const { block, round } = details;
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
  const foot = lathed(LAMP_FOOT, 12);
  const finial = lathed(FINIAL, 9);
  gatePiers(details, finish);
  for (const side of [-1, 1]) {
    for (const [x, z] of [
      [5.74, -16.67],
      [9.41, -24.3],
    ]) {
      const px = side * x;
      block(stone, px, 0.46, z, 0.91, 0.92, 0.91);
      block(marble, px, 0.96, z, 1.1, 0.16, 1.1);
      block(iron, px, 1.04, z, 1, 1, 1, 0, foot);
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
      const standard = fine && (i === 0 || i === 20 || i === 41);
      block(iron, x, standard ? 0.97 : 0.91, z, standard ? 0.1 : 0.05, standard ? 1.86 : 1.74, standard ? 0.1 : 0.05);
      if (fine)
        block(
          gold,
          x,
          standard ? 1.89 : 1.77,
          z,
          standard ? 1.7 : 1,
          standard ? 1.35 : 1,
          standard ? 1.7 : 1,
          0,
          finial
        );
      else block(gold, x, 1.81, z, 0.075, 0.146, 0.075, 0, sphere);
    }
    for (const y of [0.45, 1.55]) block(iron, side * 10.1, y, -22.085, 13.4, 0.084, 0.083, 0.872 * side);
    block(stone, side * 10.1, 0.176, -22.085, 13.54, 0.33, 0.54, 0.872 * side);
  }
}

export const buildStPauls = (quality?: QualityTier) => atOnce(raiseStPauls(quality));

export function* raiseStPauls(quality: QualityTier = 'high') {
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
  yield;
  westFront(group, masonry);
  cathedralTowers(masonry);
  churchyard(group, details, finish, fine);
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
