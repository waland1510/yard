import * as THREE from 'three';
import type { Vec } from './figure-maths';
import { type Grain, mix, smooth } from './figure-sculpt';
import { CLOTH } from './lion-cloth';

export const RUMP = 2.1;
const CORNER = 0.2;

interface Ridge {
  at: Vec;
  left: Vec;
}

const WIDEST = 1 + CLOTH.fringe / CLOTH.side;

function overTheRump(s: number): [along: number, fall: number] {
  const bend = s - RUMP + CORNER;
  if (bend <= 0) return [s, 0];
  const angle = Math.min(bend / CORNER, Math.PI / 2);
  return [RUMP - CORNER * (1 - Math.sin(angle)), CORNER * (1 - Math.cos(angle)) + bend - CORNER * angle];
}

function overTheFlank(s: number, k: number): [out: number, fall: number] {
  const flat = mix(0.06, 0.16, smooth(0, 0.16, k));
  const round = mix(0.3, 0.27, smooth(0.2, 0.5, k));
  if (s < flat) return [s, 0];
  const angle = Math.min((s - flat) / round, Math.PI / 2);
  const hangs = s - flat - round * angle;
  return [flat + round * Math.sin(angle) + hangs * 0.05, round * (1 - Math.cos(angle)) + hangs];
}

export function lionCape(grain: Grain) {
  const [rows, half] = grain === 'near' ? [46, 14] : [26, 8];
  const columns = half * 2 + 1;
  const across = Array.from({ length: columns }, (_, c) => (c / half - 1) * WIDEST);
  const places = new Float32Array(rows * columns * 3);
  const normals = new Float32Array(rows * columns * 3);
  const tones = new Float32Array(rows * columns * 3);
  const uv = new Float32Array(rows * columns * 2);
  const faces: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * columns + c;
      const wide = Math.abs(across[c]) / WIDEST;
      tones.fill(0.9 + 0.1 * Math.sin(r * 2.3 + c), a * 3, a * 3 + 3);
      uv.set([r / (rows - 1), wide], a * 2);
      if (r === rows - 1 || c === columns - 1) continue;
      faces.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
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

  function hang(ridge: (k: number) => Ridge, t: number) {
    for (let r = 0; r < rows; r++) {
      const u = r / (rows - 1);
      const [along, behind] = overTheRump(u * CLOTH.long);
      const k = along / RUMP;
      const { at, left } = ridge(k);
      const longer = mix(1.24, 1, smooth(0, 0.4, k));
      for (let c = 0; c < columns; c++) {
        const v = across[c];
        const wide = Math.abs(v);
        const [out, beside] = overTheFlank(wide * CLOTH.side * longer, k);
        const fold = Math.sin(u * 27 + v * 2 - t * 5) * 0.5 + Math.sin(u * 13 - v * 3 - t * 3.1) * 0.5;
        const aside = Math.sign(v) * (out + 0.028 * fold * wide * wide);
        const fall = Math.cbrt(behind ** 3 + beside ** 3) + 0.008 * Math.sin(u * 47);
        const i = (r * columns + c) * 3;
        places[i] = at[0] + left[0] * aside;
        places[i + 1] = at[1] + left[1] * aside - fall;
        places[i + 2] = at[2] + left[2] * aside;
      }
    }
    drape();
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  }
  return { geometry, hang };
}
