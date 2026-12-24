import * as THREE from 'three';
import { CONE, DISC } from '../front-shapes';
import { lit, type Point, type StreetKit } from '../street-kit';
import { hide } from './tower-hill-hide';
import { Serpent } from './tower-hill-serpent';

/** Along the head: how far forward, how high its middle is, and half its width and height. */
type Station = readonly [z: number, y: number, w: number, h: number];

const SKULL: readonly Station[] = [
  [-0.7, 0.05, 0.86, 0.84],
  [-0.1, 0.16, 1, 0.94],
  [0.5, 0.2, 1.02, 0.88],
  [1.1, 0.08, 0.84, 0.68],
  [1.7, -0.04, 0.62, 0.5],
  [2.3, -0.06, 0.55, 0.43],
  [2.85, 0, 0.57, 0.44],
  [3.2, -0.05, 0.46, 0.35],
  [3.42, -0.12, 0.12, 0.1],
];
const JAW: readonly Station[] = [
  [-0.3, -0.5, 0.62, 0.34],
  [0.5, -0.62, 0.78, 0.28],
  [1.4, -0.56, 0.6, 0.2],
  [2.3, -0.54, 0.47, 0.17],
  [2.95, -0.52, 0.4, 0.17],
  [3.2, -0.5, 0.1, 0.06],
];
const BONE = 0xd9c7a0;
const HORN = 0xc2ad8c;
const SNOUT = new THREE.Color(0x8a7a48);
const EYE: Point = [0.88, 0.38, 0.98];

function loft(kit: StreetKit, stations: readonly Station[], pale: number) {
  const [rings, sides] = kit.fine ? [26, 18] : [12, 10];
  const skin = new THREE.PlaneGeometry(1, 1, sides, rings);
  const { position, uv } = skin.attributes;
  const tones = new Float32Array(position.count * 3);
  const smooth = new THREE.CubicInterpolant(
    new Float32Array(stations.map((_, i) => i)),
    new Float32Array(stations.flat()),
    4
  );
  for (let i = 0; i < position.count; i++) {
    const [around, along] = [uv.getX(i), 1 - uv.getY(i)];
    const [z, y, w, h] = smooth.evaluate(along * (stations.length - 1));
    const angle = around * Math.PI * 2;
    position.setXYZ(i, Math.sin(angle) * w, y + Math.cos(angle) * h, z);
    const tone = hide(along, Math.min(0.5, pale + (around > 0.5 ? 1 - around : around)));
    tones.set(
      tone
        .lerp(SNOUT, along * 0.42)
        .multiplyScalar(1.3)
        .toArray(),
      i * 3
    );
    uv.setXY(i, around * 2.6, along * 2.2);
  }
  skin.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  skin.computeVertexNormals();
  kit.shape(skin, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  skin.dispose();
}

function curved(kit: StreetKit, points: readonly Point[], thick: number, colour: number) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const white = new THREE.Color(1, 1, 1);
  const horn = new Serpent('horn', {
    rings: kit.fine ? 14 : 7,
    sides: kit.fine ? 8 : 5,
    tone: (along) => white.clone().multiplyScalar(0.8 + along * 0.7 + (Math.round(along * 13) % 2) * 0.12),
    material: new THREE.MeshStandardMaterial(),
  });
  horn.bend((along, middle) => {
    path.getPoint(along, middle);
    return thick * (1 - along) ** 0.8 + 0.012;
  });
  kit.shape(horn.mesh.geometry, 'solid', colour, [0, 0, 0], [1, 1, 1]);
  horn.mesh.geometry.dispose();
}

function side(kit: StreetKit, way: 1 | -1) {
  const at = (x: number, y: number, z: number): Point => [x * way, y, z];
  curved(kit, [at(0.5, 0.75, 0.05), at(0.95, 1.55, -0.45), at(1.2, 2.1, -1.2), at(1.0, 2.75, -1.7)], 0.25, HORN);
  curved(kit, [at(0.86, 0.35, -0.2), at(1.35, 0.55, -0.7), at(1.55, 0.5, -1.35)], 0.17, HORN);
  curved(kit, [at(0.8, -0.35, 0), at(1.2, -0.3, -0.45), at(1.35, -0.4, -1)], 0.12, HORN);
  kit.ball('solid', 0x3d7a58, at(0.72, 0.36, 0.95), [0.27, 0.25, 0.42]);
  kit.slab('solid', 0x24503f, at(0.82, 0.64, 0.98), [0.34, 0.16, 0.95], [0.2, way * 0.24, way * -0.35]);
  for (let i = 0; i < 4; i++)
    kit.shape(
      CONE,
      'solid',
      HORN,
      at(0.72 - i * 0.03, 0.72 + i * 0.03, 1.25 - i * 0.3),
      [0.07, 0.3, 0.07],
      [-0.5, 0, way * -0.3]
    );
  kit.ball('solid', 0x3a6f52, at(0.3, 0.32, 2.88), [0.2, 0.17, 0.26]);
  kit.ball('solid', 0x120d10, at(0.37, 0.33, 3.05), [0.09, 0.08, 0.1]);
  for (let i = 0; i < 6; i++) {
    const z = 3.05 - i * 0.32;
    const wide = i === 0 ? 0.36 : 0.5 + Math.max(0, i - 3) * 0.06;
    const long = i === 1 ? 0.42 : 0.2 + (i % 2) * 0.08;
    kit.shape(CONE, 'solid', BONE, at(wide, -0.34, z), [0.06, -long, 0.06]);
    if (i % 2) kit.shape(CONE, 'solid', BONE, at(wide - 0.05, -0.46, z + 0.16), [0.055, 0.26, 0.055]);
  }
}

/** It faces z and holds on to the neck at the origin. */
export function dragonHead(kit: StreetKit) {
  loft(kit, SKULL, 0);
  loft(kit, JAW, 0.22);
  side(kit, 1);
  side(kit, -1);
  for (let i = 0; i < 5; i++)
    kit.shape(CONE, 'solid', HORN, [0, 1.02 - i * 0.02, -0.6 + i * 0.36], [0.09, 0.5 - i * 0.07, 0.16], [-0.6, 0, 0]);
}

/** Both eyes, around y = 0, so that one scale opens and shuts them. */
export function dragonEyes(kit: StreetKit) {
  for (const way of [-1, 1]) {
    kit.at(way * (EYE[0] + 0.115), 0, EYE[2], way * 1.18, () => {
      kit.shape(DISC, 'glow', lit(0xffa21f, 2.6), [0, 0, 0], [0.26, 0.17, 1]);
      kit.shape(DISC, 'glow', lit(0xffe27a, 3), [0, 0, 0.012], [0.13, 0.13, 1]);
      kit.shape(DISC, 'glow', 0x0a0604, [0, 0, 0.024], [0.04, 0.155, 1]);
    });
  }
}
export const EYE_LEVEL = EYE[1];
