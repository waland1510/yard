import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { underRoof } from './ground-cover';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import type { QualityTier } from './post-processing';
import { alibiPoster, cinemaName, lobby, oneSheets, premiereSign, redCarpet } from './premiere-art';
import { premiereCarpet } from './premiere-carpet';
import { premiereCrowd } from './premiere-crowd';
import { plainFlanks } from './premiere-flanks';
import { premiereFront } from './premiere-front';
import { marqueeReflections, searchlights } from './premiere-lights';
import { plainPremiere } from './premiere-plain';

export const LEICESTER_YAW = (3 * Math.PI) / 4;

export const buildLeicesterSquare = (quality?: QualityTier) => atOnce(raiseLeicesterSquare(quality));

export function* raiseLeicesterSquare(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'leicester-square';
  group.rotation.y = LEICESTER_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = quality === 'high';
  const textures: THREE.Texture[] = [];
  const owned = (map: THREE.Texture) => {
    textures.push(map);
    return map;
  };
  const brass = new THREE.MeshStandardMaterial({
    color: fine ? 0xc99a4c : 0xf7bd61,
    roughness: 0.29,
    metalness: fine ? 0.6 : 0.38,
    emissive: fine ? 0 : 0x542309,
  });
  const wine = new THREE.MeshStandardMaterial({ color: 0x7c0921, roughness: 0.73 });
  for (const finish of [brass, wine]) finish.userData.surface = 'none';
  for (const swept of fine ? [brass, wine] : [wine]) underRoof(swept);
  const details = landmarkDetails();
  function art(name: string, map: THREE.Texture, x: number, y: number, z: number, w: number, h: number) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: owned(map) }));
    panel.name = name;
    panel.position.set(x, y, z);
    group.add(panel);
  }

  const paving = new THREE.PlaneGeometry(25, 25);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.25, uv.getY(i) * 6.25);
  const court = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.36 }));
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -20 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);

  art('premiere-name', cinemaName(), 0, 8.31, fine ? -22.58 : -22.23, 13.18, 1.75);
  art('premiere-sign', premiereSign(), 0, 5.31, fine ? -19.6 : -19.46, 13.42, 2.09);
  for (const side of [-1, 1]) {
    art('premiere-poster', alibiPoster(side === 1), side * 9.66, 6.17, fine ? -22.06 : -21.58, 3.84, 6.84);
    markLamp(group, { colour: 0xff9f55, intensity: 1, reach: 12, size: 1.8 }, { x: side * 3.32, y: 3.31, z: -19.37 });
  }
  const chase = fine ? premiereFront(group, owned(oneSheets())) : null;
  if (!fine) {
    art('premiere-lobby', lobby(), 0, 2.06, -22.95, 8.12, 3.78);
    plainPremiere(group, details, brass, wine);
    plainFlanks(group);
  }
  yield;
  premiereCarpet(group, details, { brass, wine, pile: owned(redCarpet()) }, fine);
  details.addTo(group);
  group.add(marqueeReflections());
  const lights = searchlights(group, fine);
  const animate = yield* premiereCrowd(group, reduced, quality);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      animate(t);
      lights(t);
      chase?.(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
