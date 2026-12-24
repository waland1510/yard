import * as THREE from 'three';
import { ARCHIVOLT } from './front-shapes';
import { type StreetKit, tinted } from './street-kit';

const STONE = 0xb79a72;
const PALE = 0xcdb48c;
const SHADE = 0x5e4a38;
const SLATE = 0x2f3440;
const GILT = 0xd9a648;

const SPIRE = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const HIP = new THREE.CylinderGeometry(0.6 * Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true)
  .rotateY(Math.PI / 4)
  .translate(0, 0.5, 0);

export const DIAL = { y: 14.2, out: 1.86, radius: 1.42 } as const;

function pinnacle(kit: StreetKit, x: number, y: number, z: number, height: number, wide = 0.26) {
  kit.box('solid', PALE, [x, y, z], [wide, height * 0.52, wide]);
  kit.shape(SPIRE, 'solid', STONE, [x, y + height * 0.52, z], [wide * 1.25, height * 0.48, wide * 1.25]);
}

function panelled(kit: StreetKit, half: number, from: number, to: number, ribs: number) {
  for (let i = 0; i <= ribs; i++) {
    const x = (i / ribs - 0.5) * half * 2;
    const main = i === 0 || i === ribs;
    kit.box('solid', main ? PALE : STONE, [x, from, half], [main ? 0.34 : 0.1, to - from, main ? 0.3 : 0.14]);
  }
  const bays = Math.round((to - from) / 1.9);
  for (let bay = 0; bay < bays; bay++) {
    const y = from + ((bay + 0.94) * (to - from)) / bays;
    kit.box('solid', PALE, [0, y, half], [half * 2, 0.1, 0.17]);
    for (let i = 0; i < ribs; i++) {
      const x = ((i + 0.5) / ribs - 0.5) * half * 2;
      kit.sheet('solid', SHADE, [x - 0.13, y - 1.45, half + 0.012], [0.26, 0, 0], [0, 1.25, 0], tinted(SHADE, 0.7));
    }
  }
}

export function clockTower(kit: StreetKit): void {
  const half = 1.62;
  kit.box('solid', tinted(STONE, 0.8), [0, 0, 0], [half * 2, 12.3, half * 2], STONE);
  kit.box('solid', tinted(STONE, 0.6), [0, 12.3, 0], [half * 2 + 0.2, 3.7, half * 2 + 0.2], STONE);
  kit.box('solid', 0x2a221c, [0, 16.3, 0], [half * 1.5, 1.9, half * 1.5]);
  for (let side = 0; side < 4; side++) {
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      panelled(kit, half, 0.4, 12.1, 6);
      kit.box('solid', PALE, [0, 12.1, half], [half * 2 + 0.5, 0.28, 0.5]);
      const dial = half + 0.1;
      for (const x of [-1.62, 1.62]) kit.box('solid', PALE, [x, 12.4, dial], [0.3, 3.7, 0.36]);
      for (const y of [12.42, 15.72]) kit.box('solid', GILT, [0, y, dial], [2.9, 0.12, 0.2]);
      for (const [x, y] of [
        [-1.12, 12.9],
        [1.12, 12.9],
        [-1.12, 15.28],
        [1.12, 15.28],
      ])
        kit.shape(SPIRE, 'solid', GILT, [x, y, dial + 0.02], [0.4, 0.4, 0.06]);
      kit.slab('solid', PALE, [0, 16.1, half + 0.12], [half * 2 + 0.7, 0.3, 0.5]);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.44;
        kit.box('solid', PALE, [x + 0.22, 16.24, half - 0.1], [0.13, 1.85, 0.24]);
        kit.shape(ARCHIVOLT, 'solid', STONE, [x, 17.72, half - 0.08], [0.32, 0.36, 0.14]);
        kit.sheet(
          'glow',
          tinted(0xffb866, 0.85),
          [x - 0.15, 16.3, half - 0.38],
          [0.3, 0, 0],
          [0, 1.5, 0],
          tinted(0x8a5426, 0.5)
        );
      }
      kit.slab('solid', PALE, [0, 18.2, half - 0.02], [half * 2 + 0.44, 0.3, 0.5]);
      kit.sheet('solid', GILT, [-1.5, 18.36, half + 0.18], [3, 0, 0], [0, 0.16, 0]);
      kit.box('solid', SLATE, [0, 18.9, half * 0.62], [0.72, 0.9, 0.5]);
      kit.shape(SPIRE, 'solid', SLATE, [0, 19.8, half * 0.62], [0.95, 0.6, 0.7]);
    });
  }
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    pinnacle(kit, x * (half + 0.12), 18.2, z * (half + 0.12), 2.3);
  kit.shape(HIP, 'solid', SLATE, [0, 18.35, 0], [half * 2, 2.1, half * 2]);
  kit.box('solid', GILT, [0, 20.45, 0], [2.02, 0.12, 2.02]);
  kit.box('solid', 0x3a2d22, [0, 20.57, 0], [1.3, 0.78, 1.3]);
  kit.box('glow', tinted(0xfff0cc, 1.15), [0, 20.7, 0], [1, 0.5, 1.32]);
  for (const x of [-0.72, -0.24, 0.24, 0.72])
    for (const z of [-0.72, 0.72]) kit.box('solid', GILT, [x, 20.5, z], [0.09, 0.9, 0.09]);
  kit.shape(SPIRE, 'solid', SLATE, [0, 21.35, 0], [2, 3.1, 2]);
  kit.post('solid', GILT, [0, 24.2, 0], 0.045, 1);
  kit.ball('solid', GILT, [0, 24.55, 0], [0.13, 0.13, 0.13]);
}

export function parliamentFront(kit: StreetKit, bays: number, rng: () => number): void {
  const bay = 1.62;
  for (let i = 0; i < bays; i++) {
    const x = i * bay;
    const tall = i % 8 === 7 ? 9.6 : i > 4 ? 6.4 : 5.2;
    kit.box('solid', tinted(STONE, 0.78), [x, 0, -1.3], [bay, tall, 2.6], STONE);
    kit.box('solid', PALE, [x - bay / 2, 0, 0.1], [0.24, tall + 0.3, 0.46]);
    pinnacle(kit, x - bay / 2, tall + 0.3, 0.1, 1.3, 0.22);
    kit.box('solid', PALE, [x, tall - 0.16, 0.02], [bay, 0.2, 0.2]);
    for (let j = 0; j < 4; j++) kit.box('solid', PALE, [x + (j - 1.5) * 0.4, tall + 0.04, -0.04], [0.2, 0.3, 0.12]);
    const storeys = Math.floor((tall - 1) / 2);
    for (let row = 0; row < storeys; row++) {
      const y = 0.75 + row * 2;
      for (const side of [-1, 1]) {
        const at = x + side * 0.31;
        kit.room(
          { kind: 'home', room: [1.6, 2, 3, 0.4], panes: [2, 4], light: rng() < 0.46 ? 1 : 0, drapes: 0 },
          [at, y, 0.02],
          [0.42, 1.36],
          rng()
        );
        kit.shape(ARCHIVOLT, 'solid', PALE, [at, y + 1.18, 0.03], [0.42, 0.46, 0.08]);
      }
      kit.box('solid', PALE, [x, y - 0.24, 0.02], [bay, 0.14, 0.16]);
      kit.box('solid', PALE, [x, y, 0.02], [0.12, 1.5, 0.14]);
    }
  }
}
