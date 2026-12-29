import * as THREE from 'three';
import { bakerArt } from './baker-art';
import { bakerHouse, STUDY } from './baker-house';
import { bakerMansions } from './baker-mansions';
import { LAMPS, nightAir } from './baker-night';
import { type Bystander, bystanders } from './bystanders';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { atOnce } from './in-turns';
import { lanternPost } from './market-lanterns';
import type { QualityTier } from './post-processing';
import { setKit } from './set-kit';
import { pillarBox } from './street-props';

export const BAKER_YAW = -Math.PI / 4;
const FRONT = 18.6;
const COURT_Y = 0.055;

function court() {
  const paving = new THREE.PlaneGeometry(23, 23);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
  const ground = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.46 }));
  ground.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  ground.position.set(0, COURT_Y, -19 * Math.SQRT2);
  ground.receiveShadow = true;
  return ground;
}

function studyShadow(fine: boolean) {
  const outline = new THREE.Shape();
  outline.moveTo(-0.27, 0);
  outline.lineTo(-0.28, 0.55);
  outline.quadraticCurveTo(-0.28, 0.9, -0.1, 0.96);
  outline.lineTo(-0.075, 1.04);
  outline.bezierCurveTo(-0.2, 1.1, -0.17, 1.4, 0, 1.4);
  outline.bezierCurveTo(0.1, 1.4, 0.13, 1.3, 0.125, 1.24);
  outline.lineTo(0.165, 1.17);
  outline.lineTo(0.12, 1.14);
  outline.quadraticCurveTo(0.13, 1.06, 0.06, 1.03);
  outline.lineTo(0.07, 0.96);
  outline.quadraticCurveTo(0.22, 0.9, 0.24, 0.66);
  outline.lineTo(0.42, 0.74);
  outline.lineTo(0.47, 1);
  outline.lineTo(0.5, 0.99);
  outline.lineTo(0.46, 0.6);
  outline.lineTo(0.26, 0.5);
  outline.lineTo(0.27, 0);
  const shadow = new THREE.Mesh(
    new THREE.ShapeGeometry(outline, 6),
    new THREE.MeshBasicMaterial({ color: 0x24100a, transparent: true, opacity: 0.86, fog: false })
  );
  shadow.name = 'study-shadow';
  shadow.position.set(STUDY.x - 0.18, STUDY.foot + 0.02, -FRONT + (fine ? -0.28 : 0.04));
  return shadow;
}

export const buildBakerStreet = (quality?: QualityTier) => atOnce(raiseBakerStreet(quality));

export function* raiseBakerStreet(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'baker-street';
  group.rotation.y = BAKER_YAW;
  const fine = quality === 'high';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const set = setKit({
    seed: 221,
    quality,
    wall: { kind: 'brick', seed: 221, mortar: '#74655d', wear: 1.2 },
    shine: 1,
    rooms: 0.95,
    atlas: [2048, quality === 'high' ? 768 : 512],
  });
  const { kit } = set;
  const art = bakerArt(set.atlas, quality === 'high');
  kit.at(0, 0, -FRONT, 0, () => bakerHouse(set, art));
  yield;
  bakerMansions(set, art);
  for (const side of [-1, 1]) lanternPost(kit, [side * LAMPS.x, 0.066, LAMPS.z], LAMPS.height);
  kit.at(0, 0.06, 0, 0, () => pillarBox(kit, -2.35, -16.6));
  const { textures } = set.raise(group);
  const shadow = studyShadow(fine);
  group.add(court(), shadow);
  const night = nightAir(group, FRONT, !fine);
  yield;
  const passers: readonly Bystander[] = [
    { at: [-5.5, -16.75], yaw: 2.9 },
    { at: [-4.7, -16.6], yaw: -2.7, act: 'chat' },
    { at: [-3.95, -19.5], y: 0.13, yaw: 0.5, woman: true },
    { at: [3.9, -15.2], yaw: 0.9 },
  ];
  const linger = bystanders(group, {
    seed: 2210,
    quality,
    wardrobe: 'bloomsbury',
    ground: COURT_Y,
    people: fine ? passers : [],
  });
  return {
    group,
    tick(time: number) {
      if (reduced) return;
      night.tick(time);
      linger(time);
      shadow.position.x = STUDY.x - 0.1 + 0.22 * Math.tanh(3.6 * Math.sin(time * 0.46));
    },
    dispose() {
      disposeLandmark(group, [...textures, night.halo]);
    },
  };
}
