import * as THREE from 'three';
import type { landmarkDetails } from './landmark-details';

const FRONT = 23;

export function plainPremiere(
  group: THREE.Group,
  { block, cube }: ReturnType<typeof landmarkDetails>,
  brass: THREE.Material,
  wine: THREE.Material
) {
  const slate = new THREE.MeshStandardMaterial({ color: 0x211726, roughness: 0.37 });
  const bulbs = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.1, 2.77, 0.79) });
  const ruby = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.15, 0.023, 0.055) });
  const cream = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.95, 0.31) });
  const round = new THREE.SphereGeometry(1, 10, 7);

  block(slate, 0, 5.1, -FRONT - 3.5, 24.5, 10.2, 7);
  for (let i = 0; i < 4; i++) {
    const width = 14.4 - i * 2.87;
    const y = 10.21 + i * 0.86;
    block(slate, 0, y, -FRONT - 2, width, 1.08, 4.3);
    block(brass, 0, y + 0.49, -FRONT + 0.18, width, 0.16, 0.3);
    block(cream, 0, y + 0.53, -FRONT + 0.37, width, 0.052, 0.07);
  }
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.191;
    const length = 2.52 + Math.abs(i) * 0.19;
    block(
      i % 2 === 0 ? cream : brass,
      Math.sin(a) * length * 0.5,
      10.06 + Math.cos(a) * length * 0.5,
      -22.51,
      0.082,
      length,
      0.13,
      0,
      cube,
      -a
    );
  }
  const star = new THREE.Shape();
  star.moveTo(0, 1.32);
  for (let i = 1; i < 10; i++) {
    const r = i % 2 ? 0.59 : 1.32;
    star.lineTo(r * Math.sin((i * Math.PI) / 5), r * Math.cos((i * Math.PI) / 5));
  }
  star.closePath();
  const emblem = new THREE.Mesh(
    new THREE.ExtrudeGeometry(star, { depth: 0.13, bevelSize: 0.049, bevelThickness: 0.03, bevelSegments: 1 }),
    bulbs
  );
  emblem.position.set(0, 10.67, -22.23);
  group.add(emblem);
  block(wine, 0, 8.13, -22.59, 14.8, 2.64, 0.58);
  for (const y of [7.02, 9.26]) block(brass, 0, y, -22.19, 14.63, 0.13, 0.2);

  for (const side of [-1, 1]) {
    const x = side * 9.66;
    block(slate, x, 5.7, -23.9, 5.24, 11.4, 3.63);
    block(wine, x, 5.47, -22, 4.42, 10.49, 0.27);
    for (const dx of [-2.43, -2.16, 2.16, 2.43]) {
      block(brass, x + dx, 5.78, -21.82, 0.17, 11.5, 0.37);
      block(cream, x + dx, 5.78, -21.62, 0.055, 11.5, 0.07);
    }
    for (let j = 0; j < 3; j++) {
      block(brass, x, 11.46 + 0.32 * j, -22.7, 5.36 - 0.86 * j, 0.31, 2.04);
      block(ruby, x, 11.46 + 0.32 * j, -21.66, 5.37 - 0.86 * j, 0.09, 0.16);
    }
    block(brass, x, 6.17, -21.77, 4.02, 7.04, 0.31);
    for (let i = 0; i < 6; i++) block(cream, x, 10.04 + i * 0.18, -21.75, 3.84 - 0.53 * i, 0.055, 0.13);
    for (const dx of [4.59, 5.25, 5.91, 6.57]) {
      block(wine, side * dx, 2.1, -22.79, 0.59, 4.1, 0.65);
      block(brass, side * dx, 2.1, -22.37, 0.103, 4.1, 0.25);
    }
    for (const dx of [4.18, 6.92]) {
      block(brass, side * dx, 2.04, -22.64, 0.26, 4, 0.64);
      block(bulbs, side * dx, 2.57, -22.14, 0.28, 1.82, 0.32);
    }
  }

  block(slate, 0, 5.31, -21.34, 14.6, 2.63, 3.58);
  for (const y of [4.11, 6.51]) {
    block(brass, 0, y, -19.48, 14.71, 0.24, 0.34);
    block(ruby, 0, y + (y > 5 ? 0.2 : -0.2), -19.51, 14.72, 0.095, 0.37);
    for (let i = -28; i <= 28; i++) block(bulbs, i * 0.254, y, -19.29, 0.083, 0.083, 0.084, 0, round);
  }
  for (let i = -14; i <= 14; i++) block(bulbs, i * 0.48, 3.97, -20.59, 0.108, 0.047, 0.108, 0, round);
}
