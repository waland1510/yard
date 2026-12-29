import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { skullPoint } from '../figure-heads';
import { type Grain, mix, smooth } from '../figure-sculpt';
import { dyed, Tresses } from './covent-garden-hair';

const TAU = Math.PI * 2;

function hairline(angle: number) {
  const away = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  return mix(mix(0.146, 0.05, smooth(0.5, 1.35, away)), 0.0, smooth(1.7, 2.7, away));
}

interface Coiffure {
  rows: number;
  columns: number;
  height: number;
  reach: (t: number) => number;
  strand: (angle: number, t: number) => number;
  rise?: number;
}

function coiffure({ rows, columns, height, reach, strand, rise = 0.85 }: Coiffure) {
  const [position, colour, uv, index]: number[][] = [[], [], [], []];
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    for (let c = 0; c <= columns; c++) {
      const angle = Math.PI + (c / columns) * TAU;
      const root = hairline(angle);
      const [x, , z] = skullPoint(angle, Math.max(0.02, root), 0.008);
      const free = smooth(0.02, 0.34, t);
      const crest = strand(angle, t);
      const out = reach(t) * (0.84 + 0.16 * crest);
      position.push(
        mix(x, Math.sin(angle) * out, free),
        mix(root, height, t ** rise),
        mix(z, Math.cos(angle) * out - 0.018, free)
      );
      const shade = 0.36 + 0.64 * crest;
      colour.push(shade, shade, shade);
      uv.push(c / columns, t);
    }
  }
  const across = columns + 1;
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < columns; c++) {
      const a = r * across + c;
      index.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const plump = (wave: number) => Math.abs(wave) ** 0.5;

function joined(parts: THREE.BufferGeometry[]) {
  const made = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return made;
}

export function poufWig(grain: Grain) {
  const near = grain === 'near';
  const rolls = new Tresses();
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++)
      rolls.curl(
        [side * (0.13 + 0.01 * i), 0.17 - i * 0.085, -0.01 - i * 0.03],
        [0.25, 0.1 * side, 1],
        [side, 0.5, 0],
        0.045 - i * 0.004,
        0.12,
        { dye: dyed(0x9a9a9a, 0xffffff, 0.95 + i * 0.1), rows: near ? 20 : 11, columns: near ? 6 : 4 }
      );
  const crown = coiffure({
    rows: near ? 18 : 10,
    columns: near ? 72 : 36,
    height: 0.46,
    reach: (t) => 0.148 * Math.sin(Math.PI * (0.2 + 0.8 * t)) ** 0.55,
    strand: (angle, t) => plump(Math.sin(6 * (angle + 0.8 * t))),
  });
  return joined([crown, rolls.geometry()]);
}

export function whirlWig(grain: Grain) {
  const near = grain === 'near';
  return coiffure({
    rows: near ? 60 : 27,
    columns: near ? 26 : 13,
    height: 0.52,
    rise: 1.25,
    reach: (t) => 0.132 * (1 - smooth(0.12, 1.02, t)) ** 0.72 + 0.004,
    strand: (angle, t) => plump(Math.sin(angle / 2 + t * TAU * 2.4)),
  });
}
