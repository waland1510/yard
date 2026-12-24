import * as THREE from 'three';
import { type StreetKit, tinted } from './street-kit';

export const PORTLAND = 0xc9bfaa;
export const DRESSED = 0xd8cebb;

const SHAFT = new THREE.CylinderGeometry(0.84, 1, 1, 28, 1, true).translate(0, 0.5, 0);
for (let i = 0; i < SHAFT.attributes.position.count; i += 2) {
  SHAFT.attributes.position.setX(i, SHAFT.attributes.position.getX(i) * 0.93);
  SHAFT.attributes.position.setZ(i, SHAFT.attributes.position.getZ(i) * 0.93);
}
SHAFT.computeVertexNormals();
const BELL = new THREE.CylinderGeometry(0.72, 0.52, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
export const LEAF = new THREE.OctahedronGeometry(1);
export const VOLUTE = new THREE.TorusGeometry(1, 0.42, 5, 9);
const NECK = new THREE.TorusGeometry(1, 0.13, 5, 18).rotateX(Math.PI / 2);

function capital(kit: StreetKit, [x, y, z]: readonly [number, number, number], size: number, deep = size) {
  kit.shape(BELL, 'solid', tinted(DRESSED, 0.72), [x, y, z], [size * 0.86, size * 0.92, deep * 0.86]);
  const face = z + deep * 0.36;
  for (let row = 0; row < 2; row++) {
    const count = 4 - row;
    for (let i = 0; i < count; i++) {
      const at = (i - (count - 1) / 2) * size * 0.23;
      const up = y + size * (0.2 + row * 0.3);
      kit.shape(
        LEAF,
        'solid',
        DRESSED,
        [x + at, up, face + row * 0.05],
        [size * 0.1, size * 0.21, size * 0.09],
        [0.3, 0, 0]
      );
    }
  }
  for (const side of [-1, 1]) {
    const at = x + side * size * 0.42;
    kit.shape(VOLUTE, 'solid', DRESSED, [at, y + size * 0.78, face + 0.05], [size * 0.1, size * 0.1, size * 0.12]);
  }
  kit.slab('solid', DRESSED, [x, y + size * 0.98, z], [size * 1.14, size * 0.13, deep * 1.14]);
}

export function pilaster(kit: StreetKit, x: number, foot: number, head: number, width: number, out: number) {
  const top = head - width * 1.06;
  kit.box('solid', DRESSED, [x, foot, out / 2], [width * 1.32, 0.34, out * 1.3 + 0.1]);
  kit.box('solid', DRESSED, [x, foot + 0.34, out / 2], [width * 1.16, 0.2, out * 1.15 + 0.05]);
  kit.box('solid', tinted(PORTLAND, 0.98), [x, foot + 0.54, out / 2], [width, top - foot - 0.54, out], DRESSED);
  for (let i = 0; i < 4; i++) {
    const at = x + (i - 1.5) * width * 0.21;
    kit.sheet(
      'solid',
      tinted(PORTLAND, 0.6),
      [at - 0.03, foot + 0.9, out + 0.006],
      [0.06, 0, 0],
      [0, top - foot - 1.3, 0]
    );
  }
  capital(kit, [x, top, out * 0.3], width * 1.04, Math.max(width * 0.7, out * 1.6));
}

export function column(kit: StreetKit, x: number, z: number, foot: number, head: number, radius: number) {
  const top = head - radius * 2.3;
  kit.box('solid', DRESSED, [x, foot, z], [radius * 2.8, 0.36, radius * 2.8]);
  for (const [y, wide] of [
    [0.46, 1.2],
    [0.66, 1.08],
  ])
    kit.shape(NECK, 'solid', DRESSED, [x, foot + y, z], [radius * wide, radius * wide, radius * wide]);
  kit.shape(SHAFT, 'solid', PORTLAND, [x, foot + 0.7, z], [radius, top - foot - 0.7, radius]);
  kit.shape(NECK, 'solid', DRESSED, [x, top, z], [radius * 0.88, radius * 0.88, radius * 0.88]);
  capital(kit, [x, top + 0.05, z], radius * 2.1);
}
