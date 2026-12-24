import * as THREE from 'three';
import { makeRng, pickFloat } from './rng';

type Corner = readonly [number, number, number];

/** The shader in aerial-paint.ts tests for these numbers. */
const FACE = { front: 0, back: 1, slate: 2, blank: 3, flat: 4, glass: 5, lane: 6, garden: 7 } as const;

class Shell {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly faces: number[] = [];
  private readonly index: number[] = [];

  poly(corners: readonly Corner[], kind: number, origin = corners[0], flat = false) {
    const [a, b, c] = corners.map((at) => new THREE.Vector3(...at));
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const along = b.clone().sub(a).normalize();
    const up = flat ? new THREE.Vector3().crossVectors(normal, along) : null;
    const base = this.positions.length / 3;
    const start = new THREE.Vector3(...origin);
    for (const at of corners) {
      this.positions.push(...at);
      this.normals.push(normal.x, normal.y, normal.z);
      const away = new THREE.Vector3(...at).sub(start);
      this.faces.push(away.dot(along), up ? away.dot(up) : at[1], kind);
    }
    for (let i = 1; i < corners.length - 1; i++) this.index.push(base, base + i, base + i + 1);
  }

  box([x, y, z]: Corner, [w, h, d]: Corner, walls: number, top: number) {
    const [l, r, n, f, u] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2, y + h];
    this.poly(
      [
        [l, y, n],
        [r, y, n],
        [r, u, n],
        [l, u, n],
      ],
      walls
    );
    this.poly(
      [
        [r, y, f],
        [l, y, f],
        [l, u, f],
        [r, u, f],
      ],
      walls === FACE.front ? FACE.back : walls
    );
    this.poly(
      [
        [r, y, n],
        [r, y, f],
        [r, u, f],
        [r, u, n],
      ],
      walls === FACE.front ? FACE.back : walls
    );
    this.poly(
      [
        [l, y, f],
        [l, y, n],
        [l, u, n],
        [l, u, f],
      ],
      walls === FACE.front ? FACE.back : walls
    );
    this.poly(
      [
        [l, u, n],
        [r, u, n],
        [r, u, f],
        [l, u, f],
      ],
      top,
      [l, u, n],
      true
    );
  }

  taper([x, y, z]: Corner, [w, h, d]: Corner, shrink: number, walls: number, top: number) {
    const ring = (k: number, at: number): Corner[] => [
      [x - (w / 2) * k, at, z + (d / 2) * k],
      [x + (w / 2) * k, at, z + (d / 2) * k],
      [x + (w / 2) * k, at, z - (d / 2) * k],
      [x - (w / 2) * k, at, z - (d / 2) * k],
    ];
    const [foot, head] = [ring(1, y), ring(shrink, y + h)];
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      this.poly([foot[i], foot[next], head[next], head[i]], walls);
    }
    this.poly(head, top, head[0], true);
  }

  geometry() {
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    made.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    made.setAttribute('face', new THREE.Float32BufferAttribute(this.faces, 3));
    made.setIndex(this.index);
    return made;
  }
}

const HOUSE = 0.23;

/** One unit tall to the eaves: a plot stretches it to its own height. */
export function terrace(wide: number, deep: number, seed: number, stacks: number, kitchens: boolean) {
  const rng = makeRng(seed);
  const shell = new Shell();
  const [l, r, n, f] = [-wide / 2, wide / 2, deep / 2, -deep / 2];
  const ridge = 1 + pickFloat(rng, 0.3, 0.42);
  shell.poly(
    [
      [l, 0, n],
      [r, 0, n],
      [r, 1, n],
      [l, 1, n],
    ],
    FACE.front
  );
  shell.poly(
    [
      [r, 0, f],
      [l, 0, f],
      [l, 1, f],
      [r, 1, f],
    ],
    FACE.back
  );
  shell.poly(
    [
      [r, 0, n],
      [r, 0, f],
      [r, 1, f],
      [r, ridge, 0],
      [r, 1, n],
    ],
    FACE.blank
  );
  shell.poly(
    [
      [l, 0, f],
      [l, 0, n],
      [l, 1, n],
      [l, ridge, 0],
      [l, 1, f],
    ],
    FACE.blank
  );
  const [eave, lap] = [0.02, 0.94];
  shell.poly(
    [
      [l, lap, n + eave],
      [r, lap, n + eave],
      [r, ridge, 0],
      [l, ridge, 0],
    ],
    FACE.slate
  );
  shell.poly(
    [
      [r, lap, f - eave],
      [l, lap, f - eave],
      [l, ridge, 0],
      [r, ridge, 0],
    ],
    FACE.slate
  );
  for (let i = 0; i < stacks; i++) {
    const x = l + HOUSE * Math.round(((i + 0.5) / stacks) * (wide / HOUSE));
    const z = pickFloat(rng, -0.05, 0.05);
    shell.box([x, 0.98, z], [0.042, ridge - 0.98 + pickFloat(rng, 0.16, 0.26), 0.1], FACE.blank, FACE.blank);
  }
  if (kitchens) {
    const [near, low] = [0.13, 0.05];
    const apart = (from: number, to: number, kind: number) =>
      shell.poly(
        [
          [l - near, low, from],
          [r + near, low, from],
          [r + near, low, to],
          [l - near, low, to],
        ],
        kind,
        undefined,
        true
      );
    apart(n + 0.17, n - 0.02, FACE.lane);
    apart(f + 0.02, f - 0.21, FACE.garden);
    for (let x = l + HOUSE * 1.5; x < r - 0.12; x += HOUSE * 2) {
      shell.box([x, 0, f - 0.065], [0.13, pickFloat(rng, 0.42, 0.7), 0.13], FACE.blank, FACE.flat);
    }
  }
  return shell.geometry();
}

export function flatBlock(seed: number) {
  const rng = makeRng(seed);
  const shell = new Shell();
  shell.box([0, 0, 0], [1, 1, 1], FACE.front, FACE.flat);
  shell.box([pickFloat(rng, -0.24, 0.24), 1, pickFloat(rng, -0.2, 0.2)], [0.3, 0.16, 0.3], FACE.blank, FACE.flat);
  shell.box([pickFloat(rng, -0.36, 0.36), 1, 0.3], [0.1, 0.09, 0.14], FACE.blank, FACE.flat);
  shell.box([pickFloat(rng, -0.36, 0.36), 1, -0.32], [0.14, 0.07, 0.1], FACE.blank, FACE.flat);
  return shell.geometry();
}

export function glassTower(seed: number) {
  const rng = makeRng(seed);
  const shell = new Shell();
  const waist = pickFloat(rng, 0.55, 0.8);
  shell.taper([0, 0, 0], [1, waist, 1], pickFloat(rng, 0.9, 1), FACE.glass, FACE.flat);
  shell.taper([0, waist, 0], [0.84, 1 - waist, 0.84], pickFloat(rng, 0.45, 0.95), FACE.glass, FACE.flat);
  shell.box([0, 1, 0], [0.3, 0.04, 0.3], FACE.blank, FACE.flat);
  return shell.geometry();
}

export function farBlock() {
  const shell = new Shell();
  for (const z of [-0.31, 0.31]) {
    const [n, f] = [z + 0.19, z - 0.19];
    shell.poly(
      [
        [-0.5, 0, n],
        [0.5, 0, n],
        [0.5, 1, n],
        [-0.5, 1, n],
      ],
      FACE.front
    );
    shell.poly(
      [
        [0.5, 0, f],
        [-0.5, 0, f],
        [-0.5, 1, f],
        [0.5, 1, f],
      ],
      FACE.back
    );
    shell.poly(
      [
        [-0.5, 1, n],
        [0.5, 1, n],
        [0.5, 1.35, z],
        [-0.5, 1.35, z],
      ],
      FACE.slate
    );
    shell.poly(
      [
        [0.5, 1, f],
        [-0.5, 1, f],
        [-0.5, 1.35, z],
        [0.5, 1.35, z],
      ],
      FACE.slate
    );
  }
  return shell.geometry();
}
