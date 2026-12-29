import * as THREE from 'three';
import { painted, stencil } from '../painted-letters';
import { lit, type StreetKit } from '../street-kit';

type Spot = readonly [x: number, y: number];
type Size2 = readonly [w: number, h: number];

const HALL = { l: 0.36, r: 0.64, t: 0.5, b: 0.8 };
const [WIDE, TALL] = [HALL.r - HALL.l, HALL.b - HALL.t];
const LAYER = 0.0012;

const toward = (t: number, x: number, y: number): Spot => [
  x + (HALL.l + x * WIDE - x) * t,
  y + (HALL.t + y * TALL - y) * t,
];
const inHall = (x: number, y: number): Spot => [HALL.l + x * WIDE, HALL.t + y * TALL];
const depth = (i: number) => 1 - 0.78 ** i;

class Scene {
  private readonly position: number[] = [];
  private readonly colour: number[] = [];
  private readonly tone = new THREE.Color();

  constructor(private readonly size: Size2) {}

  face(level: number, colour: number, strength: number, corners: readonly Spot[]) {
    const [w, h] = this.size;
    const at = corners.map(([x, y]) => [(x - 0.5) * w, (1 - y) * h] as const);
    const area = at.reduce((sum, [x, y], i) => {
      const [u, v] = at[(i + 1) % at.length];
      return sum + x * v - u * y;
    }, 0);
    if (area < 0) at.reverse();
    this.tone.setHex(colour).multiplyScalar(strength);
    for (let i = 1; i < at.length - 1; i++)
      for (const [x, y] of [at[0], at[i], at[i + 1]]) {
        this.position.push(x, y, level * LAYER);
        this.colour.push(this.tone.r, this.tone.g, this.tone.b);
      }
  }

  geometry(): THREE.BufferGeometry {
    const made = new THREE.BufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    made.setAttribute('color', new THREE.Float32BufferAttribute(this.colour, 3));
    made.computeVertexNormals();
    return made;
  }
}

const box = (x0: number, y0: number, x1: number, y1: number): Spot[] => [
  inHall(x0, y0),
  inHall(x1, y0),
  inHall(x1, y1),
  inHall(x0, y1),
];

const round = (x: number, y: number, rx: number, ry: number): Spot[] =>
  Array.from({ length: 10 }, (_, i) => inHall(x + Math.cos(i * 0.6283) * rx, y + Math.sin(i * 0.6283) * ry));

function walls(scene: Scene, fine: boolean) {
  const [slices, rows] = fine ? [13, 10] : [5, 0];
  for (const x of [0, 1]) {
    scene.face(0, 0xb9a779, 0.5, [toward(0, x, 0), toward(1, x, 0), toward(1, x, 1), toward(0, x, 1)]);
    for (let i = 0; i < slices; i++) {
      const step = 13 / slices;
      const [from, to] = [depth(i * step), i === slices - 1 ? 1 : depth((i + 1) * step)];
      const light = 0.42 + 0.5 * to;
      const bands: (readonly [number, number, number])[] = rows
        ? Array.from({ length: rows }, (_, r) => [r / rows, (r + 1) / rows, r === 3 ? 0x9a2027 : 0xf6e6b8] as const)
        : [
            [0, 0.3, 0xf6e6b8],
            [0.3, 0.4, 0x9a2027],
            [0.4, 1, 0xf6e6b8],
          ];
      bands.forEach(([top, foot, colour], r) => {
        const [gap, seam] = fine ? [0.05, 0.004] : [0, 0];
        const [a, b] = [from + (to - from) * gap, to];
        const tone = light * (fine ? 0.94 + ((i * 5 + r * 3) % 4) * 0.03 : 1);
        scene.face(1, colour, tone, [
          toward(a, x, top + seam),
          toward(b, x, top + seam),
          toward(b, x, foot - seam),
          toward(a, x, foot - seam),
        ]);
      });
    }
  }
}

function ceiling(scene: Scene) {
  for (let i = 0; i < 9; i++) {
    const [from, to] = [depth(i * 1.45), i === 8 ? 1 : depth((i + 1) * 1.45)];
    scene.face(1, i % 2 ? 0x4a443b : 0x565045, 0.5 + 0.4 * to, [
      toward(from, 0, 0),
      toward(from, 1, 0),
      toward(to, 1, 0),
      toward(to, 0, 0),
    ]);
    if (i === 8) continue;
    const [near, far] = [from + (to - from) * 0.28, from + (to - from) * 0.72];
    for (const x of [0.16, 0.68])
      scene.face(2, 0xfff4d6, 1.5, [
        toward(near, x, 0),
        toward(near, x + 0.16, 0),
        toward(far, x + 0.16, 0),
        toward(far, x, 0),
      ]);
  }
}

function steps(scene: Scene) {
  const count = 13;
  for (let i = 0; i < count; i++) {
    const [from, to] = [depth(i), i === count - 1 ? 1 : depth(i + 1)];
    const cross = (a: number, b: number, inset = 0) => [
      toward(from + (to - from) * a, inset, 1),
      toward(from + (to - from) * a, 1 - inset, 1),
      toward(from + (to - from) * b, 1 - inset, 1),
      toward(from + (to - from) * b, inset, 1),
    ];
    const light = 0.42 + 0.55 * to;
    scene.face(1, 0x8d8571, light, cross(0, 1));
    scene.face(2, 0xf0bf3c, light * 1.05, cross(0, 0.2, 0.012));
    scene.face(2, 0x2c2820, light, cross(0.2, 0.36));
  }
}

function rails(scene: Scene) {
  for (const x of [0, 1]) {
    for (let i = 1; i < 9; i++) {
      const [a, b] = [depth(i), depth(i + 0.1)];
      scene.face(2, 0x4d5154, 0.8, [toward(a, x, 0.63), toward(b, x, 0.63), toward(b, x, 0.7), toward(a, x, 0.7)]);
    }
    for (const [level, top, foot, colour] of [
      [3, 0.612, 0.645, 0x8f979c],
      [4, 0.612, 0.622, 0xdfe5e8],
    ])
      scene.face(level, colour, 0.9, [toward(0, x, top), toward(1, x, top), toward(1, x, foot), toward(0, x, foot)]);
  }
}

function platform(scene: Scene) {
  scene.face(1, 0xffe9b8, 0.95, box(0, 0, 1, 1));
  scene.face(2, 0xa39a86, 0.8, box(0, 0.8, 1, 1));
  scene.face(3, 0xf0bf3c, 1, box(0, 0.83, 1, 0.87));
  scene.face(2, 0x2b2a2c, 1, box(0.72, 0.2, 1, 0.8));
  scene.face(3, 0xb3202a, 1, box(0, 0.22, 0.78, 0.78));
  scene.face(4, 0xe9e6dc, 1, box(0, 0.6, 0.78, 0.64));
  scene.face(4, 0x3b1013, 1, box(0, 0.74, 0.78, 0.8));
  for (const from of [0.05, 0.24, 0.52]) {
    scene.face(4, 0xfff3cf, 1.25, box(from, 0.32, from + 0.15, 0.55));
    scene.face(5, 0x5b4637, 1, round(from + 0.08, 0.42, 0.028, 0.05));
    scene.face(
      5,
      [0x2f5d8c, 0x4c7a4a, 0x8c5a2a][Math.round(from * 4) % 3],
      1,
      box(from + 0.035, 0.47, from + 0.125, 0.55)
    );
  }
  scene.face(4, 0x7c1219, 1, box(0.42, 0.3, 0.49, 0.74));
  scene.face(5, 0xfff3cf, 1.1, box(0.43, 0.33, 0.452, 0.55));
  scene.face(5, 0xfff3cf, 1.1, box(0.458, 0.33, 0.48, 0.55));
}

export function flightDown(kit: StreetKit, size: Size2) {
  const scene = new Scene(size);
  walls(scene, kit.fine);
  ceiling(scene);
  steps(scene);
  rails(scene);
  platform(scene);
  const [w, h] = size;
  const board: Spot[] = [
    [0.26, 0.3],
    [0.74, 0.3],
    [0.74, 0.41],
    [0.26, 0.41],
  ];
  scene.face(6, 0xe9e6dc, 0.9, board);
  scene.face(7, 0x1d57a8, 1.1, [
    [0.264, 0.3044],
    [0.736, 0.3044],
    [0.736, 0.4056],
    [0.264, 0.4056],
  ]);
  const view = scene.geometry();
  kit.shape(view, 'glow', 0xffffff, [0, 0, 0], [1, 1, 1]);
  view.dispose();
  const words = 'TRAINS, IN THEORY';
  const high = Math.min(h * 0.095, (w * 0.44) / painted(words, 1).width);
  kit.shape(stencil(words, high), 'glow', lit(0xffffff, 1.2), [0, h * 0.645, 8 * LAYER], [1, 1, 1]);
}
