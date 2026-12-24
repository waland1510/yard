import * as THREE from 'three';
import type { Grain, Tone } from './figure-sculpt';
import { mix, smooth } from './figure-sculpt';

type Ridge = (u: number) => readonly [x: number, y: number, z: number];

const HALF = 0.42;
const DROP = 0.62;

function patterned(u: number, v: number, scales: number): Tone {
  const wide = Math.abs(v);
  if (wide > 1) return u * 60 - Math.floor(u * 60) > 0.5 ? [0.74, 0.69, 0.56] : [0.6, 0.53, 0.38];
  if (wide > 0.93) return [0.72, 0.67, 0.55];
  if (wide > 0.85) return [0.6, 0.36, 0.06];
  if (wide < 0.07) return [0.62, 0.38, 0.06];
  const [row, column] = [u * scales, wide * scales * 0.46 + (Math.floor(u * scales) % 2) * 0.5];
  const [a, b] = [row - Math.floor(row), column - Math.floor(column) - 0.5];
  const scale = Math.hypot(a - 0.1, b * 1.1);
  if (scale > 0.52 && scale < 0.68) return [0.64, 0.4, 0.07];
  if (scale < 0.16) return [0.02, 0.22, 0.18];
  return [0.36 + 0.06 * scale, 0.012, 0.02];
}

export function lionCape(grain: Grain) {
  const [rows, columns, scales] = grain === 'near' ? [58, 45, 13] : [40, 23, 8];
  const fringe = grain === 'near' ? 2 : 1;
  const across = Array.from({ length: columns }, (_, c) => {
    const inner = columns - fringe * 2;
    if (c < fringe) return -1 - (0.2 * (fringe - c)) / fringe;
    if (c >= columns - fringe) return 1 + (0.2 * (c - columns + fringe + 1)) / fringe;
    return ((c - fringe) / (inner - 1)) * 2 - 1;
  });
  const places = new Float32Array(rows * columns * 3);
  const tones = new Float32Array(rows * columns * 3);
  const faces: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const tone = patterned(r / (rows - 1), across[c], scales);
      const shade = 0.92 + 0.12 * Math.sin(r * 2.3 + c);
      const at = (r * columns + c) * 3;
      for (let i = 0; i < 3; i++) tones[at + i] = (typeof tone === 'number' ? tone : tone[i]) * shade;
      if (r === rows - 1 || c === columns - 1) continue;
      const a = r * columns + c;
      faces.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  const normals = new Float32Array(rows * columns * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  geometry.setIndex(faces);

  function drape() {
    for (let r = 0; r < rows; r++) {
      const [before, after] = [Math.max(0, r - 1) * columns, Math.min(rows - 1, r + 1) * columns];
      for (let c = 0; c < columns; c++) {
        const [a, b] = [(before + c) * 3, (after + c) * 3];
        const at = r * columns;
        const [p, q] = [(at + Math.max(0, c - 1)) * 3, (at + Math.min(columns - 1, c + 1)) * 3];
        const [ux, uy, uz] = [places[b] - places[a], places[b + 1] - places[a + 1], places[b + 2] - places[a + 2]];
        const [vx, vy, vz] = [places[q] - places[p], places[q + 1] - places[p + 1], places[q + 2] - places[p + 2]];
        const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const length = Math.hypot(nx, ny, nz) || 1;
        normals[(at + c) * 3] = nx / length;
        normals[(at + c) * 3 + 1] = ny / length;
        normals[(at + c) * 3 + 2] = nz / length;
      }
    }
  }

  function hang(ridge: Ridge, [sx, sz]: readonly [number, number], t: number) {
    for (let r = 0; r < rows; r++) {
      const u = r / (rows - 1);
      const [x, y, z] = ridge(u);
      const girth = mix(1.05, 0.86, smooth(0.6, 1, u)) - 0.05 * Math.sin(u * Math.PI);
      for (let c = 0; c < columns; c++) {
        const v = across[c];
        const wide = Math.abs(v);
        const fold = Math.sin(u * 23 + v * 2 - t * 5) * 0.5 + Math.sin(u * 11 - v * 3 - t * 3.1) * 0.5;
        const out = Math.sign(v) * HALF * girth * Math.sin(Math.min(1, wide) * 1.35) + fold * 0.03 * v * wide;
        const jagged = wide > 1.15 && r % 2 ? 0.05 : 0;
        const at = (r * columns + c) * 3;
        places[at] = x + sx * out;
        places[at + 1] = y - DROP * girth * wide ** 1.9 * (1 + 0.05 * fold) + jagged + 0.008 * Math.sin(u * 40);
        places[at + 2] = z + sz * out;
      }
    }
    drape();
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  }
  return { geometry, hang };
}
