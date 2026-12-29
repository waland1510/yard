import * as THREE from 'three';
import { bankDial, bankInscription, bankReflections, lampRibbon, marketTape } from './bank-art';
import { bankFront } from './bank-front';
import { plainBank } from './bank-plain';
import { bankSkyline } from './bank-skyline';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import type { QualityTier } from './post-processing';
import { PAVEMENT_ROOM, streetCrowd } from './street-crowd';

export const BANK_YAW = Math.PI / 4;

function bankFinish(fine: boolean) {
  return {
    bronze: new THREE.MeshStandardMaterial({ color: 0x193435, metalness: 0.36 }),
    black: new THREE.MeshStandardMaterial({ color: 0x11141a }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xe5ad49,
      metalness: 0.42,
      roughness: 0.31,
      emissive: fine ? 0x1f1002 : 0x6f3609,
    }),
    light: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.88, 0.48) }),
  };
}

export type BankFinish = ReturnType<typeof bankFinish>;

export interface BankArt {
  face: THREE.Material;
  sign: THREE.Material;
  ribbon: THREE.Material;
}

export const buildBank = (quality?: QualityTier) => atOnce(raiseBank(quality));

export function* raiseBank(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'bank';
  group.rotation.y = BANK_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const skyline = bankSkyline(group, fine);
  const details = landmarkDetails();
  const { block, round, cube, addTo } = details;
  const finish = bankFinish(fine);
  const { bronze, black, gold, light } = finish;
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const dial = bankDial(),
    title = bankInscription(fine),
    ticker = marketTape();
  yield;
  const art: BankArt = {
    face: new THREE.MeshBasicMaterial({ map: dial }),
    sign: new THREE.MeshBasicMaterial({ map: title, transparent: fine }),
    ribbon: fine ? lampRibbon(ticker) : new THREE.MeshBasicMaterial({ map: ticker }),
  };
  const painted = [...skyline.textures, dial, title, ticker];
  if (fine) bankFront(group, details, finish, art);
  else painted.push(plainBank(details, finish, art));
  for (const side of [-1, 1]) {
    markLamp(
      group,
      { colour: 0xffa74f, intensity: fine ? 1.35 : 0.6, reach: fine ? 17 : 10, size: fine ? 1.8 : 0.8, key: true },
      { x: side * 4.3, y: 1.66, z: fine ? -20.9 : -22.61 }
    );
  }

  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.057, 2.06, 0.045).translate(0, 0.69, 0),
    new THREE.MeshBasicMaterial({ color: 0xb41319 })
  );
  hand.name = 'bank-second-hand';
  hand.position.set(0, fine ? 11.05 : 11.56, fine ? -24.9 : -24.2);
  group.add(hand);

  const paving = new THREE.PlaneGeometry(30, 30);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.5, uv.getY(i) * 7.5);
  const court = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.3 }));
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -22.5 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);
  for (const side of [-1, 1]) {
    const x = side * 5.86;
    block(black, x, 0.42, -19, 0.27, 0.83, 0.27, 0, round);
    block(bronze, x, 2.28, -19, 0.099, 3.38, 0.099, 0, round);
    for (const y of [0.84, 1.18, 3.66, 3.84]) block(gold, x, y, -19, 0.155, 0.088, 0.155, 0, round);
    for (const dx of [-1, 0, 1]) {
      const mid = dx === 0;
      const y = mid ? 4.47 : 4;
      block(gold, x + dx * 0.316, 3.86, -19, 0.77, 0.071, 0.109, 0, cube, dx * 0.27);
      block(bronze, x + dx * 0.656, y, -19, 0.184, 0.13, 0.184, 0, round);
      block(light, x + dx * 0.656, y + 0.31, -19, 0.301, 0.315, 0.301, 0, ball);
    }
    markLamp(group, { colour: 0xffb866, intensity: 0.7, reach: 10, size: 0.6 }, { x, y: 4.35, z: -19 });
  }
  addTo(group);
  const names = new Map([
    [art.sign, 'bank-sign'],
    [art.ribbon, 'bank-tape'],
    [art.face, 'bank-dial'],
  ]);
  for (const part of group.children) {
    if (part instanceof THREE.Mesh) part.name ||= names.get(part.material) ?? '';
  }
  const reflections = bankReflections();
  yield;
  group.add(reflections);
  const walk = streetCrowd(group, {
    quality,
    seed: 153,
    count: 34,
    umbrellas: true,
    room: PAVEMENT_ROOM,
    path: (x, lane) => 7.4 + Math.hypot(x, 5) + lane * 0.85,
  });
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      skyline.tick(t);
      walk(t);
      hand.rotation.z = (-t * Math.PI) / 30;
      ticker.offset.x = THREE.MathUtils.euclideanModulo(t * 0.067, 1);
      reflections.material.uniforms.time.value = t;
    },
    dispose() {
      disposeLandmark(group, painted);
    },
  };
}
