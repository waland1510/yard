import * as THREE from 'three';
import type { landmarkDetails } from './landmark-details';
import type { makeRng } from './rng';

interface Finishes {
  red: THREE.Material;
  ashlar: THREE.Material;
  trim: THREE.Material;
  slate: THREE.Material;
  oak: THREE.Material;
  iron: THREE.Material;
  glass: THREE.Texture;
}

export function plainRanges(
  { block, round, cube }: ReturnType<typeof landmarkDetails>,
  { red, ashlar, trim, slate, oak, iron, glass }: Finishes,
  random: ReturnType<typeof makeRng>
) {
  const dark = new THREE.MeshBasicMaterial({ color: 0x08121c });
  const amber = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(1.59, 1.04, 0.6) });
  const shaded = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(0.39, 0.18, 0.14) });
  const pane = new THREE.PlaneGeometry();
  const hip = new THREE.CylinderGeometry(0.49, 1, 1, 4).rotateY(Math.PI / 4);
  function wing(cx: number, cz: number, yaw: number, width: number, bays: number, height: number) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    function part(
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      shape: THREE.BufferGeometry = cube,
      roll = 0
    ) {
      block(mat, cx + x * c + z * s, y, cz - x * s + z * c, w, h, d, yaw, shape, roll);
    }
    part(red, 0, height / 2, -2.28, width, height, 4.56);
    part(slate, 0, height + 0.86, -2.22, width * 0.75, 1.85, 3.68, hip);
    for (const y of [0.48, 4.21, 7.65, height]) {
      part(trim, 0, y, 0.11, width + 0.24, 0.16, 0.48);
      part(ashlar, 0, y - 0.19, 0.04, width + 0.13, 0.18, 0.24);
    }
    for (let i = 0; i < bays; i++) {
      const spacing = width / bays;
      const x = (i - (bays - 1) / 2) * spacing;
      part(ashlar, x - spacing / 2, height / 2, 0.14, 0.29, height, 0.43);
      if (i % 3 === 1) {
        part(red, x, height + 1.23, -1.78, 1.54, 3.94, 0.93);
        part(trim, x, height + 3.12, -1.78, 1.78, 0.19, 1.14);
        for (const k of [-1, 0, 1]) part(oak, x + k * 0.46, height + 3.55, -1.78, 0.172, 0.72, 0.172, round);
      } else {
        part(slate, x, height + 0.74, -0.46, 1.56, 1.61, 1.2);
        part(trim, x, height + 1.57, -0.2, 1.7, 0.13, 1.05);
        part(random() > 0.66 ? amber : dark, x, height + 0.78, 0.16, 1.01, 1.07, 1, pane);
        part(iron, x, height + 0.78, 0.19, 0.079, 1.09, 0.06);
      }
      for (let floor = 0; floor < 3; floor++) {
        const y = [2.27, 5.93, 9.21][floor];
        const h = floor === 0 ? 2.96 : 2.35;
        const w = 1.79;
        part(trim, x, y, 0.13, w + 0.29, h + 0.24, 0.24);
        part(iron, x, y, 0.262, w, h, 0.105);
        const brightness = random();
        part(brightness > 0.67 ? amber : brightness > 0.35 ? shaded : dark, x, y, 0.32, w - 0.14, h - 0.11, 1, pane);
        for (const dx of [-0.42, 0, 0.42]) part(iron, x + dx, y, 0.36, 0.057, h, 0.094);
        for (const dy of [-0.25, 0, 0.25]) part(iron, x, y + dy * h, 0.36, w, 0.073, 0.08);
        part(trim, x, y - h / 2 - 0.1, 0.27, w + 0.52, 0.19, 0.57);
        if (floor === 0) {
          for (let j = -5; j <= 5; j++)
            part(ashlar, x + j * 0.19, y + 1.72 - j * j * 0.006, 0.24, 0.181, 0.314, 0.31, cube, -j * 0.06);
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    wing(10.14 * side, -23.92, 0, 10.1, 3, 11.42);
    wing(14.28 * side, -16, (-side * Math.PI) / 2, 16.3, 5, 11.15);
  }
  wing(0, -43, 0, 29, 9, 12.32);
  for (const side of [-1, 1]) wing(side * 9.8, -34, (-side * Math.PI) / 2, 17.7, 6, 11.1);
}
