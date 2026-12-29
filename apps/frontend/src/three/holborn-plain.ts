import * as THREE from 'three';
import { YARD_WALLS } from './holborn-garden';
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
  const framed =
    (cx: number, cz: number, yaw: number) =>
    (
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      shape: THREE.BufferGeometry = cube,
      roll = 0
    ) => {
      const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
      block(mat, cx + x * c + z * s, y, cz - x * s + z * c, w, h, d, yaw, shape, roll);
    };
  function plainWindows(part: ReturnType<typeof framed>, width: number, columns: number) {
    for (let i = 0; i < columns; i++) {
      const x = ((i + 0.5) / columns - 0.5) * width;
      for (const [y, h] of [
        [2.27, 2.5],
        [5.93, 2.1],
        [9.21, 1.8],
      ]) {
        part(trim, x, y, 0.03, 1.5, h + 0.2, 0.14);
        part(random() > 0.7 ? amber : dark, x, y, 0.11, 1.26, h, 1, pane);
        part(iron, x, y, 0.12, 0.06, h, 0.04);
        part(iron, x, y, 0.12, 1.26, 0.06, 0.04);
      }
    }
  }
  interface Wing {
    at: readonly [x: number, z: number];
    yaw: number;
    width: number;
    bays: number;
    height: number;
    rear?: number;
    ends?: boolean;
  }
  function wing({ at: [cx, cz], yaw, width, bays, height, rear = 0, ends = false }: Wing) {
    const part = framed(cx, cz, yaw);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    plainWindows(framed(cx - 4.56 * s, cz - 4.56 * c, yaw + Math.PI), width, rear);
    for (const end of ends ? [-1, 1] : []) {
      const [x, z] = [(end * width) / 2, -2.28];
      plainWindows(framed(cx + x * c + z * s, cz - x * s + z * c, yaw + (end * Math.PI) / 2), 4.56, 1);
    }
    part(red, 0, height / 2, -2.28, width, height, 4.56);
    part(slate, 0, height + 0.86, -2.22, width * 0.75, 1.85, 3.68, hip);
    for (const y of [0.48, 4.21, 7.65, height]) {
      part(trim, 0, y, -2.17, width + 0.24, 0.16, 5.04);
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
  function yardWall([x0, z0, x1, z1]: readonly [number, number, number, number], side: number) {
    const long = Math.hypot(x1 - x0, z1 - z0);
    const part = framed((side * (x0 + x1)) / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, side * (x1 - x0)));
    part(red, 0, 1.2, 0, long, 2.4, 0.34);
    part(trim, 0, 2.46, 0, long, 0.13, 0.5);
    const count = Math.round(long / 3.4);
    for (let i = 0; i <= count; i++) part(ashlar, (i / count - 0.5) * long, 1.34, 0, 0.54, 2.68, 0.54);
  }
  function nextStreet(side: number) {
    const [x, z, width, height] = [side * 28.5, -37, 24, 10.8];
    const part = framed(x, z, 0);
    part(red, 0, height / 2, -2.28, width, height, 4.56);
    part(slate, 0, height + 0.86, -2.22, width * 0.75, 1.85, 3.68, hip);
    for (const y of [4.21, 7.65, height]) part(trim, 0, y, 0, width + 0.2, 0.16, 0.4);
    plainWindows(part, width, 7);
    for (const at of [-8, 0, 8]) part(red, at, height + 1.4, -2.2, 1.5, 2.8, 0.9);
  }
  for (const side of [-1, 1]) {
    const inward = (-side * Math.PI) / 2;
    wing({ at: [10.14 * side, -23.92], yaw: 0, width: 10.1, bays: 3, height: 11.42, rear: 3 });
    wing({ at: [14.28 * side, -16], yaw: inward, width: 16.3, bays: 5, height: 11.15, rear: 5, ends: true });
    wing({ at: [side * 9.8, -34], yaw: inward, width: 17.7, bays: 6, height: 11.1, rear: 4 });
    for (const wall of YARD_WALLS) yardWall(wall, side);
    nextStreet(side);
  }
  wing({ at: [0, -43], yaw: 0, width: 29, bays: 9, height: 12.32 });
}
