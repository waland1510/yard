import * as THREE from 'three';
import type { landmarkDetails } from './landmark-details';
import { lathed } from './lathe';
import type { Masonry, TowerFinish } from './tower-hill';

export function plainWalls(
  { block, cube, round }: ReturnType<typeof landmarkDetails>,
  { ashlar, trim, slate, iron, gold, dark, amber, silk }: TowerFinish,
  masonry: Masonry,
  windowPane: THREE.BufferGeometry
) {
  const white = ashlar.clone();
  white.color.set(0xfffff8);
  function lancet(x: number, y: number, z: number, yaw: number, width: number, lit: boolean) {
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    block(trim, x, y - 0.11, z, width + 0.27, width + 0.12, 1, yaw, windowPane);
    block(dark, x + dx * 0.03, y, z + dz * 0.03, width, width, 1, yaw, windowPane);
    if (lit) {
      block(amber, x + dx * 0.06, y + 0.08, z + dz * 0.06, width * 0.76, width * 0.88, 1, yaw, windowPane);
      block(iron, x + dx * 0.08, y + width, z + dz * 0.08, 0.056, width * 1.95, 0.04, yaw);
      block(iron, x + dx * 0.08, y + width * 1.28, z + dz * 0.08, width, 0.065, 0.04, yaw);
    }
    block(trim, x, y - 0.05, z, width + 0.34, 0.12, 0.32, yaw);
  }

  const yaw = -0.38;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const keepX = (u: number, v: number) => u * cos + v * sin;
  const keepZ = (u: number, v: number) => -40 - u * sin + v * cos;
  const keep = masonry(new THREE.BoxGeometry(19, 16.8, 15), 0, 8.4, -40, 19, 16.8, white, yaw);
  keep.name = 'white-tower';
  for (const y of [11.4, 16.5, 16.92]) {
    block(trim, 0, y, -40, 19.42, 0.24, 15.42, yaw);
  }
  for (const side of [0, 1]) {
    const angle = yaw + (side * Math.PI) / 2;
    const count = side === 0 ? 6 : 4;
    const x = keepX(side * 9.55, side === 0 ? 7.55 : 0);
    const z = keepZ(side * 9.55, side === 0 ? 7.55 : 0);
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * 2.58;
      for (const y of [9.05, 12.64]) {
        lancet(
          x + u * Math.cos(angle),
          y,
          z - u * Math.sin(angle),
          angle,
          y > 11 ? 1.03 : 0.63,
          (i + (y > 11 ? 1 : 0)) % 3 !== 0
        );
      }
    }
    for (let i = 1; i < count; i += 2) {
      const u = (i - count / 2) * 2.58;
      block(trim, x + u * Math.cos(angle), 12, z - u * Math.sin(angle), 0.43, 9, 0.42, angle);
    }
  }
  for (let i = -7; i <= 7; i++) {
    block(trim, keepX(i * 1.21, 7.35), 17.35, keepZ(i * 1.21, 7.35), 0.7, 0.78, 0.54, yaw);
  }
  const cap = lathed(
    [
      [0, 0],
      [1.98, 0],
      [1.85, 0.21],
      [1.3, 0.5],
      [1.15, 0.81],
      [1.33, 1.23],
      [1.35, 1.55],
      [1.23, 1.93],
      [0.82, 2.27],
      [0.4, 2.52],
      [0.18, 3.08],
      [0, 3.19],
    ],
    16
  );
  for (const u of [-8.63, 8.63]) {
    for (const v of [-6.7, 6.7]) {
      const x = keepX(u, v),
        z = keepZ(u, v);
      const circular = u < 0 && v > 0;
      const top = circular ? 20.8 : 19.85;
      const drum = circular ? new THREE.CylinderGeometry(1.64, 1.64, 8, 24) : new THREE.BoxGeometry(2.84, 8, 2.84);
      masonry(drum, x, top - 4, z, circular ? 10.3 : 2.84, 8, white, yaw);
      const width = circular ? 1.82 : 3.15;
      for (const y of [top - 2.68, top - 0.18]) block(trim, x, y, z, width, 0.28, width, yaw, circular ? round : cube);
      lancet(x + sin * 1.67, top - 2.24, z + cos * 1.67, yaw, 0.59, v > 0);
      block(slate, x, top, z, 1, 1, 1, 0, cap);
      block(gold, x, top + 3.62, z, 0.052, 1.43, 0.052, 0, round);
      block(gold, x, top + 3.18, z, 0.19, 0.32, 0.19, 0, round);
      block(gold, x + 0.29, top + 4, z, 0.98, 0.24, 0.08, 0, cube, 0.14);
    }
  }

  function bastion(x: number, z: number, r: number, h: number) {
    masonry(new THREE.CylinderGeometry(r, r + 0.16, h, 36), x, h / 2, z, Math.PI * 2 * r, h);
    for (const [y, w, d] of [
      [0.52, 0.42, 0.91],
      [h - 0.78, 0.15, 0.15],
      [h - 0.29, 0.33, 0.48],
    ]) {
      block(trim, x, y, z, r + w, d, r + w, 0, round);
    }
    const count = Math.round(r * 4.6);
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      const px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      block(trim, px, h + 0.37, pz, 0.78, 0.83, 0.54, a);
      block(trim, px, h + 0.83, pz, 0.87, 0.11, 0.62, a);
      block(trim, px, h - 0.89, pz, 0.26, 0.72, 0.49, a);
    }
    const level = h - 3.24;
    for (const a of [-1.53, -0.79, 0, 0.79, 1.53]) {
      const px = x + Math.sin(a) * (r + 0.11),
        pz = z + Math.cos(a) * (r + 0.11);
      if (a === 0) {
        block(silk, px, level - 0.84, pz, 1.48, 3.85, 0.09);
        block(gold, px, level + 1.15, pz, 1.94, 0.093, 0.15);
      } else {
        block(dark, px, level, pz, 0.26, 1.52, 0.15, a);
        block(dark, px, level + 0.19, pz, 0.71, 0.17, 0.18, a);
        block(amber, px + Math.sin(a) * 0.09, level + 0.04, pz + Math.cos(a) * 0.09, 0.076, 1.15, 0.05, a);
      }
    }
  }
  for (const side of [-1, 1]) {
    bastion(side * 7.67, -21.7, 3.23, 9.07);
    bastion(side * 21.2, -27.7, 3.85, side === 1 ? 14.3 : 11.65);
    masonry(new THREE.BoxGeometry(32, 6.1, 3), side * 21, 3.05, -23.5, 32, 6.1);
    block(trim, side * 21, 5.94, -23.5, 32, 0.29, 3.36);
    for (let i = 0; i < 22; i++) block(trim, side * (6 + i * 1.46), 6.48, -22.34, 0.9, 0.83, 0.67);
  }
}
