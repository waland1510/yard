import * as THREE from 'three';
import { BOWL, BOX, DRUM, GABLE, POLE, SPIRE } from '../aerial-sights';
import { makeRng, pickFloat } from '../rng';
import { lampRing, square } from './film-ground';
import { ABBEY, CLOCK, FORTRESS, GLASSHOUSE, MARKET, WANDS } from './film-site';
import type { Smoke } from './film-smoke';
import { COPPER, DAUB, GILT, HAT, PALE, RING, SHAFT, SLATE, STONE, type Stonework, TIMBER } from './film-stonework';

const WAND = 0x9fd0ff;
const PLUM = 0x6a3a4a;
const GLASS = [0xff8ad0, 0xffb060, 0x8ab8ff] as const;

function abbey(m: Stonework) {
  m.stand({ ...ABBEY, turn: 0.85 });
  square(m, 3.2, new THREE.Color(0.13, 0.07, 0.08));
  const along = { turn: Math.PI / 2 };
  m.hall([0, 0, 0], [4.1, 1.25, 1], 1.05, along);
  m.hall([0, 0, -0.5], [2.7, 1.2, 0.8], 0.9);
  for (const side of [-1, 1]) {
    m.put(BOX, STONE, [side * 0.72, 0, 0.1], [0.5, 0.62, 3.5]);
    m.put(BOX, SLATE, [side * 0.74, 0.58, 0.1], [0.62, 0.05, 3.5], [0, 0, side * -0.42]);
    for (let i = 0; i < 7; i++) {
      const z = -1.5 + i * 0.52;
      m.lamp([side * 0.51, 0.8, z], [0.02, 0.36, 0.17], 0, GLASS[i % 3]);
      m.lamp([side * 0.975, 0.14, z], [0.02, 0.32, 0.15], 0, 0xffa049);
      m.put(BOX, PALE, [side * 0.98, 0, z + 0.26], [0.16, 0.76, 0.08]);
      m.put(HAT, PALE, [side * 0.98, 0.76, z + 0.26], [0.07, 0.3, 0.07]);
    }
    m.tower({ at: [side * 0.62, 0, 2.02], girth: 0.31, tall: 1.95, hat: 1.05, awake: 0.6 });
    m.tower({ at: [side * 1.35, 0, -0.5], girth: 0.2, tall: 1.5, hat: 0.75, awake: 0.5 });
  }
  m.tower({ at: [0, 1.5, -0.5], girth: 0.42, tall: 0.75, hat: 1.5, roof: COPPER, awake: 0.9 });
  m.put(DRUM, 0xff7ac0, [0, 1.3, 2.055], [0.3, 0.03, 0.3], [Math.PI / 2, 0, 0], m.bright);
  m.put(DRUM, 0xffd08a, [0, 1.3, 2.06], [0.13, 0.04, 0.13], [Math.PI / 2, 0, 0], m.bright);
  m.lamp([0, 0, 2.06], [0.34, 0.56, 0.03]);
}

function clockHall(m: Stonework) {
  m.stand({ ...CLOCK, turn: 0.75 });
  square(m, 3.3, new THREE.Color(0.16, 0.1, 0.05));
  lampRing(m, 2.8, 8);
  m.hall([0.95, 0, 0], [2.7, 0.95, 1.05], 0.95);
  m.hall([1.25, 0, 0.35], [1.3, 0.95, 0.7], 0.8, { turn: Math.PI / 2 });
  for (let i = 0; i < 7; i++) {
    if (i > 2 && i < 6) continue;
    m.lamp([0.05 + i * 0.35, 0.2, 0.53], [0.15, 0.5, 0.02]);
  }
  m.lamp([1.25, 0.16, 1.005], [0.32, 0.56, 0.02]);
  m.tower({ at: [2.3, 0, 0.35], girth: 0.28, tall: 1.5, hat: 0.95, awake: 0.7 });
  m.tower({ at: [2.2, 0, -0.5], girth: 0.22, tall: 1.2, hat: 0.7, awake: 0.7 });
  const lean = 0.11;
  const up = (y: number) => -0.75 - Math.sin(lean) * y;
  const tilt = [0, 0, lean] as const;
  m.put(BOX, STONE, [up(0), 0, 0], [0.78, 1.7, 0.78], tilt);
  for (const y of [0.6, 1.2]) m.put(BOX, PALE, [up(y), y, 0], [0.84, 0.07, 0.84], tilt);
  m.put(BOX, PALE, [up(1.65), 1.65, 0], [1, 0.86, 1], tilt);
  m.put(BOX, STONE, [up(2.5), 2.49, 0], [1.1, 0.07, 1.1], tilt);
  m.put(HAT, SLATE, [up(2.55), 2.55, 0], [0.76, 1.15, 0.76], [0, 0, lean * 1.8]);
  for (const [x, z] of [
    [0.47, 0.47],
    [-0.47, 0.47],
    [0.47, -0.47],
    [-0.47, -0.47],
  ])
    m.put(HAT, PALE, [up(2.55) + x, 2.55 - x * lean, z], [0.12, 0.42, 0.12], tilt);
  for (const [x, z, turn] of [
    [0, 0.505, 0],
    [0, -0.505, 0],
    [0.505, 0, Math.PI / 2],
    [-0.505, 0, Math.PI / 2],
  ]) {
    const middle = [up(2.07) + x, 2.07, z] as const;
    m.put(DRUM, 0xffdca0, middle, [0.36, 0.02, 0.36], [Math.PI / 2, 0, turn], m.bright);
    const [ox, oz] = [Math.sign(x) * 0.02, Math.sign(z) * 0.02];
    for (const [size, spin] of [
      [0.27, 0.5],
      [0.19, -1.9],
    ])
      m.put(
        BOX,
        0x2a1c18,
        [middle[0] + ox, 2.07, z + oz],
        [turn ? 0.02 : 0.05, size, turn ? 0.05 : 0.02],
        turn ? [spin, 0, 0] : [0, 0, spin]
      );
  }
  for (const y of [0.24, 0.82, 1.34]) {
    m.lamp([up(y), y, 0.4], [0.12, 0.24, 0.02]);
    m.lamp([up(y) + 0.4, y, 0], [0.02, 0.26, 0.12]);
  }
}

function fortress(m: Stonework) {
  m.stand({ ...FORTRESS, turn: 0.3 });
  square(m, 2.7, new THREE.Color(0.15, 0.09, 0.06));
  const corners = Array.from({ length: 6 }, (_, i) => {
    const turn = (i / 6) * Math.PI * 2;
    return [Math.sin(turn) * 1.9, Math.cos(turn) * 1.9] as const;
  });
  corners.forEach((corner, i) => {
    m.wall(corner, corners[(i + 1) % 6], 0, 0.55, 0.16);
    m.tower({ at: [corner[0], 0, corner[1]], girth: 0.27, tall: 1, hat: 0.68, roof: PLUM, awake: 0.6 });
  });
  m.hall([0, 0, 0], [1.4, 1.15, 1.1], 0.85, { slates: PLUM });
  for (const [x, z, tall] of [
    [-0.7, -0.55, 1.9],
    [0.7, -0.55, 1.5],
    [-0.7, 0.55, 1.35],
    [0.7, 0.55, 2.3],
  ])
    m.tower({ at: [x, 0, z], girth: 0.31, tall, hat: 0.95, roof: PLUM, awake: 0.7 });
  for (let i = -1; i <= 1; i++) m.lamp([i * 0.32, 0.4, 0.56], [0.13, 0.4, 0.02]);
}

function striped(sides: number, first: THREE.Color, second: THREE.Color) {
  const cone = new THREE.ConeGeometry(1, 1, sides, 1, true).toNonIndexed().translate(0, 0.5, 0);
  const tints: number[] = [];
  for (let i = 0; i < cone.attributes.position.count; i++) {
    const { r, g, b } = Math.floor(i / 6) % 2 ? first : second;
    tints.push(r, g, b);
  }
  cone.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  return cone;
}

function nightMarket(m: Stonework) {
  const rng = makeRng(0x3a7);
  m.stand({ ...MARKET, turn: 0.4 });
  square(m, 3.4, new THREE.Color(0.28, 0.085, 0.03));
  const cream = new THREE.Color(0xf4dcb8);
  const tents = [
    { x: 0, z: -0.3, wide: 1.25, tall: 2.5, cloth: 0xc8402a },
    { x: 1.65, z: 0.9, wide: 0.72, tall: 1.5, cloth: 0xd87a24 },
    { x: -1.6, z: 0.95, wide: 0.78, tall: 1.6, cloth: 0x8a3a6a },
  ];
  for (const { x, z, wide, tall, cloth } of tents) {
    const roof = striped(14, new THREE.Color(cloth), cream);
    m.put(roof, 0xffffff, [x, tall * 0.34, z], [wide * 1.14, tall * 0.56, wide * 1.14]);
    roof.dispose();
    m.put(SHAFT, 0xe88a3c, [x, 0, z], [wide * 0.98, tall * 0.36, wide * 0.98], [0, 0, 0], m.bright);
    for (let i = 0; i < 10; i++) {
      const turn = (i / 10) * Math.PI * 2;
      m.put(
        BOX,
        cloth,
        [x + Math.sin(turn) * wide, 0, z + Math.cos(turn) * wide],
        [wide * 0.28, tall * 0.36, 0.03],
        [0, turn, 0]
      );
    }
    m.put(POLE, GILT, [x, tall * 0.88, z], [0.02, 0.4, 0.02]);
    m.put(BOX, cloth, [x + 0.15, tall * 0.88 + 0.26, z], [0.28, 0.13, 0.012]);
  }
  for (let i = 0; i < 15; i++) {
    const turn = (i / 15) * Math.PI * 2;
    const [x, z] = [Math.sin(turn) * 2.65, Math.cos(turn) * 2.65];
    m.put(BOX, TIMBER, [x, 0, z], [0.44, 0.22, 0.26], [0, turn, 0]);
    m.put(GABLE, [0xa83a34, 0xc87a2c, 0x3a7a72, 0x8a4a86][i % 4], [x, 0.4, z], [0.56, 0.24, 0.42], [0, turn, 0]);
    m.lamp([x, 0.25, z], [0.32, 0.09, 0.2], turn, 0xff8a34);
  }
  const top = [0, 2.1, -0.3] as const;
  for (let k = 0; k < 9; k++) {
    const turn = (k / 9) * Math.PI * 2 + 0.2;
    const foot = [Math.sin(turn) * 2.35, 0.75, Math.cos(turn) * 2.35] as const;
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const sag = Math.sin(t * Math.PI) * 0.34;
      const size = pickFloat(rng, 0.06, 0.085);
      m.lamp(
        [top[0] + (foot[0] - top[0]) * t, top[1] + (foot[1] - top[1]) * t - sag, top[2] + (foot[2] - top[2]) * t],
        [size, size * 1.2, size],
        0,
        [0xff8a3a, 0xff5a5a, 0xffb050][i % 3]
      );
    }
  }
}

function wandworks(m: Stonework, smoke: Smoke) {
  m.stand({ ...WANDS, turn: 0.8 });
  square(m, 2.6, new THREE.Color(0.018, 0.04, 0.1));
  const storeys = [
    { x: 0, y: 0, girth: 0.78, tall: 0.85 },
    { x: 0.1, y: 0.85, girth: 0.6, tall: 0.78 },
    { x: -0.02, y: 1.63, girth: 0.44, tall: 0.7 },
  ];
  for (const [i, { x, y, girth, tall }] of storeys.entries()) {
    m.put(SHAFT, i % 2 ? DAUB : STONE, [x, y, 0], [girth, tall, girth]);
    m.put(RING, TIMBER, [x, y + tall - 0.14, 0], [girth * 1.16, 0.16, girth * 1.16]);
    for (let k = 0; k < 9; k++) {
      const turn = (k / 9) * Math.PI * 2 + i;
      m.lamp(
        [x + Math.sin(turn) * girth, y + tall * 0.34, Math.cos(turn) * girth],
        [0.14, 0.34, 0.03],
        turn,
        k % 3 ? 0x6ab0ff : WAND
      );
    }
  }
  m.put(HAT, 0x35507a, [-0.02, 2.31, 0], [0.7, 1.05, 0.7], [0, 0, -0.08]);
  m.put(POLE, GILT, [0.06, 3.3, 0], [0.024, 0.3, 0.024]);
  const star = new THREE.OctahedronGeometry(1, 0);
  m.put(star, 0xe0f2ff, [0.06, 3.68, 0], [0.13, 0.3, 0.13], [0, 0, 0], m.bright);
  m.put(star, 0xe0f2ff, [0.06, 3.68, 0], [0.26, 0.11, 0.11], [0, 0, 0], m.bright);
  m.put(star, 0xe0f2ff, [0.06, 3.68, 0], [0.11, 0.11, 0.26], [0, 0, 0], m.bright);
  star.dispose();
  for (const [turn, wide] of [
    [0.4, 0.95],
    [2.2, 0.8],
    [4.1, 0.9],
  ]) {
    const [x, z] = [Math.sin(turn) * 1.25, Math.cos(turn) * 1.25];
    m.hall([x, 0, z], [wide, 0.52, 0.6], 0.55, { wall: DAUB, slates: 0x35507a, turn });
    for (const side of [-0.2, 0.2])
      m.lamp(
        [x + Math.cos(turn) * side + Math.sin(turn) * 0.31, 0.2, z - Math.sin(turn) * side + Math.cos(turn) * 0.31],
        [0.15, 0.2, 0.02],
        turn,
        0x8ac4ff
      );
  }
  for (let i = 0; i < 4; i++)
    smoke.add([WANDS.x, 2.4, WANDS.z], [0.14, 0.26, 0.6], { rise: 2.6, from: 0.5, to: 1.6, pace: 0.13, thick: 0.2 });
}

function glasshouse(m: Stonework) {
  m.stand({ ...GLASSHOUSE, turn: 0.95 });
  square(m, 3.6, new THREE.Color(0.07, 0.025, 0.085));
  const vault = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI)
    .rotateZ(Math.PI / 2)
    .rotateX(-Math.PI / 2);
  const pane = 0x7c3c96;
  m.put(BOX, STONE, [0, 0, 0], [4.7, 0.16, 2]);
  m.put(vault, pane, [0, 0.16, 0], [4.5, 0.95, 0.9], [0, 0, 0], m.bright);
  vault.dispose();
  const hoop = new THREE.TorusGeometry(1, 0.03, 4, 16, Math.PI);
  for (let i = 0; i <= 12; i++) m.put(hoop, PALE, [-2.25 + i * 0.375, 0.16, 0], [0.92, 0.97, 1], [0, Math.PI / 2, 0]);
  m.put(DRUM, PALE, [0, 0, 0], [1.3, 0.62, 1.3]);
  m.put(BOWL, 0x9a4696, [0, 0.62, 0], [1.22, 1.15, 1.22], [0, 0, 0], m.bright);
  for (let i = 0; i < 6; i++) m.put(hoop, PALE, [0, 0.62, 0], [1.25, 1.18, 1.1], [0, (i / 6) * Math.PI, 0]);
  hoop.dispose();
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    m.lamp([Math.sin(turn) * 1.3, 0.12, Math.cos(turn) * 1.3], [0.34, 0.36, 0.02], turn, 0xe07ad0);
  }
  const stem = new THREE.CatmullRomCurve3(
    [
      [0.2, 1.3, 0.1],
      [0.1, 2.1, 0.2],
      [0.5, 2.8, 0.5],
      [0.95, 3, 0.95],
    ].map((at) => new THREE.Vector3(...at))
  );
  const vine = new THREE.TubeGeometry(stem, 12, 0.1, 6);
  m.put(vine, 0x4a9a4a, [0, 0, 0], [1, 1, 1]);
  vine.dispose();
  const jaw = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  m.put(jaw, 0x8ac04a, [1.1, 3.02, 1.1], [0.42, 0.36, 0.5], [0.15, Math.PI / 4, 0]);
  m.put(jaw, 0x8ac04a, [1.08, 2.93, 1.08], [0.4, 0.26, 0.48], [Math.PI + 0.55, Math.PI / 4, 0]);
  m.put(jaw, 0xd84a6a, [1.1, 3, 1.1], [0.37, 0.08, 0.45], [0.15, Math.PI / 4, 0]);
  for (let i = 0; i < 7; i++) {
    const turn = Math.PI / 4 + (i - 3) * 0.42;
    m.put(
      SPIRE,
      0xf6ecd0,
      [1.1 + Math.sin(turn) * 0.4, 3, 1.1 + Math.cos(turn) * 0.4],
      [0.035, 0.17, 0.035],
      [Math.PI, 0, 0]
    );
  }
  for (const [x, y, z, tilt] of [
    [0.18, 2.1, 0.45, 0.5],
    [0.3, 2.45, 0.1, -0.7],
    [-0.3, 1.8, 0.2, 0.9],
  ])
    m.put(jaw, 0x3a8a4a, [x, y, z], [0.34, 0.05, 0.16], [0.3, tilt, tilt]);
  jaw.dispose();
}

export function raiseQuarters(m: Stonework, smoke: Smoke) {
  abbey(m);
  clockHall(m);
  fortress(m);
  nightMarket(m);
  wandworks(m, smoke);
  glasshouse(m);
}
