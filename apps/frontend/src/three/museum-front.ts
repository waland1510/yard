import * as THREE from 'three';
import { carvedFront } from './carved-front';
import { ARCHIVOLT } from './front-shapes';
import { type StreetKit, tinted } from './street-kit';
import { BLUE, BUFF, colonnette, PALE, PLINTH, RUST, stripedRing, stripedSkin, TERRACOTTA_TILE } from './terracotta';

type Rng = () => number;

const SLATE = 0x3c4650;
const FRAME = 0x2f3a40;
const SPRING = 7.4;
const PORTAL = 11.5;
const ORDERS = 4;
const STEP = 0.42;
const OUTER = PORTAL + ORDERS * STEP;

const SPIRE = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);

const gableAt = (x: number) => 21.9 - Math.abs(x) * 0.6;

function gableWall(): THREE.BufferGeometry {
  const steps = 48;
  const [position, normal, uv]: [number[], number[], number[]] = [[], [], []];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI;
    const [x, y] = [Math.cos(angle) * OUTER, SPRING + Math.sin(angle) * OUTER];
    for (const top of [y, gableAt(x)]) {
      position.push(x, top, 0);
      normal.push(0, 0, 1);
      uv.push(x / TERRACOTTA_TILE, top / TERRACOTTA_TILE);
    }
    if (i < steps) index.push(i * 2, i * 2 + 3, i * 2 + 1, i * 2, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

const GABLE = gableWall();

function portal(kit: StreetKit) {
  for (let k = 0; k < ORDERS; k++) {
    const radius = PORTAL + (k + 1) * STEP;
    const z = -0.95 + k * 0.32;
    stripedRing(
      kit,
      { x: 0, spring: SPRING, radius, thick: STEP + 0.06, z, out: 0.32, stones: 49 },
      k % 2 ? RUST : PALE
    );
    for (const side of [-1, 1]) {
      const x = side * (radius - STEP / 2);
      kit.box('solid', k % 2 ? tinted(BUFF, 0.9) : BUFF, [x, 1.1, z], [STEP + 0.02, SPRING - 1.5, 0.3]);
      colonnette(kit, [x - side * 0.08, 1.1, z + 0.22], SPRING - 1.1, 0.115, k % 2 ? RUST : PALE);
    }
  }
  for (const side of [-1, 1]) {
    kit.box('solid', PLINTH, [side * (PORTAL + 0.86), 0, -0.4], [2.1, 1.1, 1.5]);
    kit.slab('solid', PALE, [side * (PORTAL + 0.86), SPRING - 0.1, -0.4], [2.2, 0.34, 1.6]);
  }
  kit.shape(GABLE, 'wall', tinted(BUFF, 1), [0, 0, 0.02], [1, 1, 1]);
  for (const side of [-1, 1]) {
    const [x, y] = [side * 6.7, gableAt(6.7) + 0.1];
    kit.slab('solid', PALE, [x, y, 0.06], [15.6, 0.34, 0.5], [0, 0, -side * Math.atan(0.6)]);
  }
  kit.box('solid', PALE, [0, gableAt(0) - 0.3, 0.06], [0.7, 1.4, 0.7]);
  kit.shape(SPIRE, 'solid', RUST, [0, gableAt(0) + 1.1, 0.06], [0.9, 1.5, 0.9]);
}

function courses(kit: StreetKit, width: number, columns: number, opening: number, from: number, to: number) {
  const gap = width / columns;
  for (let y = from; y < to; y += 0.92) {
    for (let i = 0; i <= columns; i++) {
      const middle = i * gap - width / 2;
      const half = (gap - opening) / 2 - 0.14;
      const [a, b] = [Math.max(-width / 2, middle - half), Math.min(width / 2, middle + half)];
      kit.box('solid', BLUE, [(a + b) / 2, y, 0], [b - a, 0.2, 0.05]);
    }
  }
}

const arched = (height: number, columns: number, width: number, kind: 'office' | 'shop' = 'office') => ({
  height,
  columns,
  course: true,
  opening: {
    width,
    height: height * 0.62,
    sill: height * 0.2,
    arched: true,
    panes: [2, 4] as const,
    head: 'keystone' as const,
    kind,
  },
});

function tower(kit: StreetKit, rng: Rng) {
  const wide = 6;
  const storeys = [arched(5.4, 2, 1.5, 'shop'), arched(4.6, 2, 1.4), arched(4, 3, 1), arched(3.6, 3, 0.9)];
  const total = storeys.reduce((sum, { height }) => sum + height, 0);
  const look = {
    wall: BUFF,
    wallTop: tinted(BUFF, 1.08),
    trim: PALE,
    frame: FRAME,
    home: 0.4,
    warmth: 1,
    drapes: 0,
    reveal: 0.36,
  };
  carvedFront(kit, { width: wide, storeys, ...look, cornice: 'plain' }, rng);
  let base = 0;
  for (const { height, columns, opening } of storeys) {
    courses(kit, wide, columns, opening.width, base + 0.5, base + height - 0.3);
    base += height;
  }
  for (const side of [-1, 1]) {
    kit.at((side * wide) / 2, 0, -wide / 2, (side * Math.PI) / 2, () => {
      const wall = stripedSkin(kit);
      wall(-wide / 2, 0, wide / 2, total);
      for (const x of [-1.5, 0, 1.5]) {
        kit.sheet('solid', tinted(BUFF, 0.36), [x - 0.45, 14.4, 0.02], [0.9, 0, 0], [0, 1.6, 0]);
        kit.shape(ARCHIVOLT, 'solid', PALE, [x, 16, 0.02], [0.9, 0.9, 0.1]);
      }
      kit.slab('solid', PALE, [0, total, 0.14], [wide + 0.6, 0.3, 0.6]);
    });
    kit.box('solid', tinted(BUFF, 1.04), [side * (wide / 2 - 0.1), 0, -0.05], [0.7, total, 0.5]);
    for (const [y, height] of [
      [1.1, 4],
      [5.5, 4.4],
      [10.1, 3.8],
      [14.1, 3.4],
    ])
      colonnette(kit, [side * (wide / 2 + 0.12), y, 0.26], height, 0.13, y > 9 ? RUST : PALE);
  }
  kit.box('solid', PLINTH, [0, 0, 0.02], [wide + 0.7, 1, 0.5]);
  kit.at(0, total, -wide / 2, 0, () => {
    kit.box('solid', tinted(BUFF, 0.5), [0, 0, 0], [wide - 1.4, 2.7, wide - 1.4]);
    for (let face = 0; face < 4; face++) {
      kit.at(0, 0, 0, (face * Math.PI) / 2, () => {
        for (let i = 0; i < 6; i++)
          colonnette(kit, [(i - 2.5) * 0.98, 0.15, wide / 2 - 0.3], 2.1, 0.11, i % 2 ? RUST : PALE);
        for (let i = 0; i < 5; i++)
          kit.shape(ARCHIVOLT, 'solid', PALE, [(i - 2) * 0.98, 2.2, wide / 2 - 0.42], [0.78, 0.78, 0.26]);
        kit.slab('solid', PALE, [0, 2.86, wide / 2 - 0.24], [wide + 0.3, 0.32, 0.7]);
      });
    }
    kit.shape(SPIRE, 'solid', SLATE, [0, 3, 0], [wide + 0.1, 6.4, wide + 0.1]);
    kit.post('solid', 0xc9933f, [0, 9.2, 0], 0.06, 1.3);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        kit.box('solid', PALE, [x * 2.8, 3, z * 2.8], [0.5, 1, 0.5]);
        kit.shape(SPIRE, 'solid', RUST, [x * 2.8, 4, z * 2.8], [0.66, 1.3, 0.66]);
      }
  });
}

function wing(kit: StreetKit, rng: Rng) {
  const wide = 4.3;
  const storeys = [arched(5.4, 2, 1.3, 'shop'), arched(4.6, 2, 1.2), arched(3.4, 2, 1)];
  const look = {
    wall: BUFF,
    wallTop: tinted(BUFF, 1.06),
    trim: PALE,
    frame: FRAME,
    home: 0.4,
    warmth: 1,
    drapes: 0,
    reveal: 0.32,
  };
  carvedFront(kit, { width: wide, storeys, ...look, cornice: 'plain' }, rng);
  let base = 0;
  for (const { height, columns, opening } of storeys) {
    courses(kit, wide, columns, opening.width, base + 0.5, base + height - 0.3);
    base += height;
  }
  kit.box('solid', PLINTH, [0, 0, 0.02], [wide, 1, 0.4]);
  kit.sheet('solid', SLATE, [-wide / 2, base + 0.1, 0.1], [wide, 0, 0], [0, 4, -3.4], tinted(SLATE, 0.8));
  kit.at(0, base, 0, 0, () => {
    kit.box('solid', BUFF, [0, 0, -0.1], [1.7, 1.9, 1.2]);
    kit.sheet('solid', 0x1c262c, [-0.45, 0.4, 0.52], [0.9, 0, 0], [0, 1.1, 0]);
    kit.shape(SPIRE, 'solid', SLATE, [0, 1.9, -0.1], [2, 1.6, 1.5]);
  });
}

export function museumFront(kit: StreetKit, rng: Rng): void {
  kit.at(0, 0, -5.72, 0, () => portal(kit));
  for (const side of [-1, 1]) {
    kit.at(side * 16.3, 0, -5.55, 0, () => tower(kit, rng));
    kit.at(side * 21.45, 0, -6.3, 0, () => wing(kit, rng));
  }
}
