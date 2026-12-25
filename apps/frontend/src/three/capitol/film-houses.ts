import * as THREE from 'three';
import type { CityLook, CityShape } from '../city-look';
import { makeRng, pickFloat } from '../rng';

type Corner = readonly [number, number, number];
type Span = readonly [from: number, to: number];

/** The numbers that the shader in aerial-paint.ts tests for. */
const FACE = { front: 0, back: 1, roof: 2, stone: 3, gravel: 4, glass: 5, garden: 7 } as const;

class Block {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly faces: number[] = [];
  private readonly index: number[] = [];

  /** Counter-clockwise from its lower left corner. Windows are counted from `origin`. */
  quad(corners: readonly [Corner, Corner, Corner, Corner], kind: number, origin: Corner = corners[0]) {
    const [a, b, , d] = corners.map((at) => new THREE.Vector3(...at));
    const along = b.clone().sub(a);
    const normal = along.clone().cross(d.clone().sub(a)).normalize();
    along.normalize();
    const lies = Math.abs(normal.y) > 0.9;
    const up = new THREE.Vector3().crossVectors(normal, along);
    const base = this.positions.length / 3;
    const start = new THREE.Vector3(...origin);
    for (const at of corners) {
      const away = new THREE.Vector3(...at).sub(start);
      this.positions.push(...at);
      this.normals.push(normal.x, normal.y, normal.z);
      this.faces.push(away.dot(along), lies ? away.dot(up) : at[1], kind);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  flat([l, r]: Span, [f, n]: Span, y: number, kind: number) {
    this.quad(
      [
        [l, y, n],
        [r, y, n],
        [r, y, f],
        [l, y, f],
      ],
      kind
    );
  }

  /** Windows in front and behind, blind walls at the sides. */
  box([l, r]: Span, [f, n]: Span, [y, u]: Span, { front = FACE.front, top = FACE.gravel }: Skin = {}, from = l) {
    const wall = (a: Span, b: Span, kind: number, origin?: Corner) =>
      this.quad(
        [
          [a[0], y, a[1]],
          [b[0], y, b[1]],
          [b[0], u, b[1]],
          [a[0], u, a[1]],
        ],
        kind,
        origin
      );
    wall([l, n], [r, n], front, [from, y, n]);
    wall([r, f], [l, f], front === FACE.front ? FACE.back : front);
    wall([r, n], [r, f], front === FACE.front ? FACE.stone : front);
    wall([l, f], [l, n], front === FACE.front ? FACE.stone : front);
    this.flat([l, r], [f, n], u, top);
  }

  /** Round with many sides, cut off where `shrink` says. */
  turret([x, y, z]: Corner, radius: number, tall: number, sides: number, shrink: number, kind: number) {
    const ring = (i: number, k: number, h: number): Corner => {
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      return [x + Math.sin(angle) * radius * k, h, z + Math.cos(angle) * radius * k];
    };
    for (let i = 0; i < sides; i++)
      this.quad([ring(i, 1, y), ring(i + 1, 1, y), ring(i + 1, shrink, y + tall), ring(i, shrink, y + tall)], kind);
  }

  dome([x, y, z]: Corner, radius: number, tall: number, sides: number) {
    this.turret([x, y, z], radius, tall * 0.62, sides, 0.8, FACE.stone);
    this.turret([x, y + tall * 0.62, z], radius * 0.8, tall * 0.38, sides, 0.02, FACE.stone);
  }

  /** A round roof along x. */
  vault([l, r]: Span, [f, n]: Span, y: number, rise: number, kind: number) {
    const bends = 4;
    const at = (i: number): Span => {
      const angle = (i / bends) * Math.PI;
      return [(n + f) / 2 + (Math.cos(angle) * (n - f)) / 2, y + Math.sin(angle) * rise];
    };
    for (let i = 0; i < bends; i++) {
      const [[z, h], [far, up]] = [at(i), at(i + 1)];
      this.quad(
        [
          [l, h, z],
          [r, h, z],
          [r, up, far],
          [l, up, far],
        ],
        kind
      );
    }
    for (const side of [l, r])
      for (let i = 0; i < bends / 2; i++) {
        const [[z, h], [far, up]] = [at(i), at(i + 1)];
        const mirror = n + f;
        const lunette: [Corner, Corner, Corner, Corner] = [
          [side, h, z],
          [side, h, mirror - z],
          [side, up, mirror - far],
          [side, up, far],
        ];
        this.quad(side === r ? lunette : [lunette[1], lunette[0], lunette[3], lunette[2]], FACE.stone);
      }
  }

  shape(wide: number, deep: number): CityShape {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('face', new THREE.Float32BufferAttribute(this.faces, 3));
    geometry.setIndex(this.index);
    return { geometry, wide, deep };
  }
}

interface Skin {
  front?: number;
  top?: number;
}

/** A long white terrace: a set-back top floor, a pavilion at either end and hanging gardens behind. */
function terrace(wide: number, deep: number, seed: number): CityShape {
  const rng = makeRng(seed);
  const block = new Block();
  const [l, r, f, n] = [-wide / 2, wide / 2, -deep / 2, deep / 2];
  block.box([l, r], [f, n], [0, 0.9]);
  if (wide > 1) {
    block.box([l + 0.34, r - 0.34], [f + 0.05, n - 0.09], [0.9, 1.16], undefined, l);
    for (const x of [l + 0.15, r - 0.15]) {
      block.box([x - 0.15, x + 0.15], [f + 0.02, n + 0.02], [0.9, 1.26]);
      if (seed % 2) block.dome([x, 1.26, 0], 0.12, 0.26, 8);
      else block.turret([x, 1.26, 0], 0.17, 0.26, 4, 0.04, FACE.roof);
    }
    if (seed % 3 === 0) block.vault([-0.42, 0.42], [f + 0.03, n - 0.05], 1.16, 0.2, FACE.roof);
  } else block.vault([l, r], [f, n], 0.9, pickFloat(rng, 0.22, 0.34), FACE.roof);
  block.flat([l - 0.1, r + 0.1], [n - 0.02, n + 0.17], 0.05, FACE.stone);
  block.flat([l - 0.1, r + 0.1], [f - 0.21, f + 0.02], 0.05, FACE.garden);
  return block.shape(wide, deep);
}

/** The front of an avenue: columns the whole height, a heavy cornice and something vain on the roof. */
function palazzo(wide: number, deep: number, seed: number): CityShape {
  const block = new Block();
  const [l, r, f, n] = [-wide / 2, wide / 2, -deep / 2, deep / 2];
  block.box([l, r], [f, n - 0.03], [0, 0.94]);
  const columns = Math.max(3, Math.round(wide / 0.3));
  for (let i = 0; i <= columns; i++) {
    const x = l + 0.03 + (i / columns) * (wide - 0.06);
    block.box([x - 0.024, x + 0.024], [n - 0.03, n + 0.01], [0.16, 0.94], { front: FACE.stone, top: FACE.stone });
  }
  block.box([l - 0.02, r + 0.02], [f, n + 0.03], [0.94, 1.02], { front: FACE.stone, top: FACE.gravel });
  if (seed === 0) block.dome([0, 1.02, 0], 0.19, 0.4, 10);
  if (seed === 1) {
    block.box([l + 0.1, r - 0.1], [f + 0.06, n - 0.09], [1.02, 1.24], undefined, l);
    block.vault([l + 0.1, r - 0.1], [f + 0.06, n - 0.09], 1.24, 0.14, FACE.roof);
  }
  if (seed === 2) for (const x of [l + 0.16, r - 0.16]) block.turret([x, 1.02, 0], 0.05, 0.62, 4, 0.12, FACE.stone);
  if (seed === 3) {
    block.box([-0.3, 0.3], [f + 0.04, n - 0.02], [1.02, 1.3], undefined, l);
    block.dome([0, 1.3, 0], 0.17, 0.34, 10);
  }
  return block.shape(wide, deep);
}

/** Steps with gardens on them, or a round hall with a dome. */
function court(seed: number): CityShape {
  const block = new Block();
  if (seed) {
    for (const [half, from, to] of [
      [0.5, 0, 0.42],
      [0.37, 0.42, 0.74],
      [0.23, 0.74, 1],
    ])
      block.box([-half, half], [-half, half], [from, to], { top: FACE.garden }, -0.5);
    return block.shape(1, 1);
  }
  block.box([-0.5, 0.5], [-0.5, 0.5], [0, 0.4]);
  block.turret([0, 0.4, 0], 0.36, 0.36, 14, 1, FACE.front);
  block.turret([0, 0.76, 0], 0.4, 0.05, 14, 0.96, FACE.stone);
  block.dome([0, 0.81, 0], 0.35, 0.36, 14);
  return block.shape(1, 1);
}

/** Black glass: a blade, a stack of drums or a leaning pair. */
function tower(seed: number): CityShape {
  const block = new Block();
  if (seed === 0) {
    block.turret([0, 0, 0], 0.66, 0.72, 4, 0.82, FACE.glass);
    block.turret([0, 0.72, 0], 0.54, 0.28, 4, 0.04, FACE.glass);
  } else if (seed === 1) {
    for (const [radius, from, to] of [
      [0.5, 0, 0.4],
      [0.4, 0.42, 0.7],
      [0.28, 0.72, 0.94],
    ]) {
      block.turret([0, from, 0], radius, to - from, 12, 1, FACE.glass);
      block.turret([0, to, 0], radius * 1.12, 0.02, 12, 0.02, FACE.stone);
    }
  } else {
    block.box([-0.5, -0.06], [-0.4, 0.4], [0, 1], { front: FACE.glass });
    block.box([0.06, 0.5], [-0.4, 0.4], [0, 0.82], { front: FACE.glass });
    block.box([-0.06, 0.06], [-0.2, 0.2], [0.5, 0.58], { front: FACE.stone });
  }
  block.turret([0, 0.94, 0], 0.025, 0.24, 4, 0.1, FACE.stone);
  return block.shape(1, 1);
}

/** The workshops that keep the town in feathers and lamp oil: sheds with a saw-tooth roof. */
function sheds(): CityShape {
  const block = new Block();
  for (const z of [-0.31, 0.31]) {
    const [f, n] = [z - 0.19, z + 0.19];
    block.box([-0.5, 0.5], [f, n], [0, 0.8]);
    for (const x of [-0.5, -0.17, 0.16]) {
      block.quad(
        [
          [x, 0.8, n],
          [x + 0.33, 1.28, n],
          [x + 0.33, 1.28, f],
          [x, 0.8, f],
        ],
        FACE.roof
      );
    }
  }
  return block.shape(1, 1);
}

export const marbleHouses: NonNullable<CityLook['houses']> = () => ({
  rows: [terrace(2.3, 0.36, 3), terrace(2.3, 0.36, 4), terrace(2.3, 0.36, 5), terrace(0.7, 0.36, 1)],
  frontages: [palazzo(0.62, 0.44, 0), palazzo(0.95, 0.44, 1), palazzo(1.25, 0.44, 2), palazzo(1.6, 0.44, 3)],
  blocks: [court(0), court(1)],
  towers: [tower(0), tower(1), tower(2)],
  outskirts: [sheds()],
});
