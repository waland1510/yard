import * as THREE from 'three';
import { BOWL, BOX, DRUM, GABLE, POLE, SPIRE } from '../aerial-sights';
import type { CityStage } from '../city-look';
import { makeRng, pickFloat } from '../rng';
import { lampRing, square } from './film-ground';
import { raiseQuarters } from './film-quarters';
import { CAULDRON, COMMON, LAIR, OBSERVATORY } from './film-site';
import type { Smoke } from './film-smoke';
import { COPPER, GILT, HAT, PALE, RING, SHAFT, STONE, Stonework, TIMBER } from './film-stonework';

const BREW = 0x3fd07a;
const DRAGON = 0x4d7a52;
const ORRERY = 1.4;

function pines(m: Stonework, rng: () => number, count: number, from: number, to: number) {
  for (let i = 0; i < count; i++) {
    const [turn, out] = [rng() * Math.PI * 2, pickFloat(rng, from, to)];
    const tall = pickFloat(rng, 0.6, 1.25);
    m.put(
      HAT,
      [0x1c4038, 0x23483a, 0x183834][i % 3],
      [Math.sin(turn) * out, 0, Math.cos(turn) * out],
      [tall * 0.27, tall, tall * 0.27]
    );
  }
}

function cauldron(m: Stonework, smoke: Smoke) {
  m.stand({ ...CAULDRON, turn: 0.4 });
  square(m, 3.4, new THREE.Color(0.03, 0.11, 0.065));
  lampRing(m, 3, 9);
  const iron = 0x3d3a4c;
  const pot = new THREE.LatheGeometry(
    [
      [0.01, 0.34],
      [0.7, 0.42],
      [1.14, 0.78],
      [1.28, 1.2],
      [1.14, 1.62],
      [1.02, 1.74],
      [1.2, 1.86],
      [1.06, 1.9],
      [1, 1.8],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    22
  );
  m.put(pot, iron, [0, 0, 0], [1, 1, 1]);
  pot.dispose();
  m.put(DRUM, BREW, [0, 1.72, 0], [1.01, 0.09, 1.01], [0, 0, 0], m.bright);
  for (const [x, z, size] of [
    [0.35, 0.4, 0.26],
    [-0.42, 0.2, 0.19],
    [0.05, -0.42, 0.22],
    [-0.1, 0.62, 0.13],
  ])
    m.put(BOWL, 0x7fe8a4, [x, 1.8, z], [size, size * 0.8, size], [0, 0, 0], m.bright);
  for (const [turn, long] of [
    [0.3, 0.62],
    [0.75, 0.36],
    [2.6, 0.5],
    [-1.4, 0.7],
  ])
    m.put(
      BOX,
      BREW,
      [Math.sin(turn) * 1.2, 1.84 - long, Math.cos(turn) * 1.2],
      [0.17, long, 0.12],
      [0, turn, 0],
      m.bright
    );
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2 + 0.5;
    m.put(DRUM, iron, [Math.sin(turn) * 0.86, 0, Math.cos(turn) * 0.86], [0.11, 0.7, 0.11]);
  }
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * Math.PI * 2;
    m.put(
      SPIRE,
      i % 2 ? 0xff7a2c : 0xffa840,
      [Math.sin(turn) * 0.44, 0.03, Math.cos(turn) * 0.44],
      [0.15, 0.42, 0.15],
      [0, 0, 0],
      m.bright
    );
  }
  m.put(BOX, 0x8a6238, [0.62, 1.1, 0.3], [0.09, 2.3, 0.09], [0.3, 0, -0.42]);
  for (const side of [-0.13, 0.13]) m.put(BOX, 0x8a6238, [side - 0.5, 0, 1.86], [0.05, 2, 0.05], [-0.34, 0, 0]);
  for (let i = 1; i < 9; i++) m.put(BOX, 0x8a6238, [-0.5, i * 0.2, 1.86 - i * 0.071], [0.3, 0.035, 0.035]);
  for (const [turn, awning] of [
    [2.3, 0x9a3a4a],
    [3.1, 0x3a6a6a],
    [3.9, 0x6a4a8a],
    [5, 0x9a6a34],
  ] as const) {
    const [x, z] = [Math.sin(turn) * 2.35, Math.cos(turn) * 2.35];
    m.put(BOX, TIMBER, [x, 0, z], [0.5, 0.24, 0.3], [0, turn, 0]);
    m.put(GABLE, awning, [x, 0.42, z], [0.62, 0.24, 0.44], [0, turn, 0]);
    m.lamp([x, 0.27, z], [0.36, 0.08, 0.24], turn, 0xc87a38);
  }
  const [c, s] = [Math.cos(0.4), Math.sin(0.4)];
  for (let i = 0; i < 9; i++) {
    const [u, v] = [Math.sin(i * 2.4) * 0.6, Math.cos(i * 2.4) * 0.6];
    smoke.add([CAULDRON.x + u * c + v * s, 1.85, CAULDRON.z - u * s + v * c], [0.14, 0.62, 0.34], {
      rise: 3,
      from: 0.5,
      to: 2.1,
      pace: 0.16,
      thick: 0.36,
    });
  }
}

function lair(m: Stonework, smoke: Smoke) {
  m.stand({ ...LAIR, turn: 0.5, scale: 1.45 });
  square(m, 2.6, new THREE.Color(0.2, 0.085, 0.045));
  m.put(RING, STONE, [0, 0, 0], [1.02, 0.2, 1.02]);
  m.tower({ at: [0, 0, 0], girth: 0.6, tall: 1.4, hat: 0.95, awake: 0.6 });
  m.tower({ at: [-0.6, 0, -0.36], girth: 0.26, tall: 1.05, hat: 0.65, awake: 0.7 });
  const coil = (t: number) => {
    const turn = -1.1 + t * 6.1;
    const out = 1.62 - 0.12 * t + 0.12 * Math.sin(t * 9);
    return new THREE.Vector3(Math.sin(turn) * out, 0, Math.cos(turn) * out);
  };
  const girth = (t: number) => (t < 0.62 ? 0.05 + 0.5 * (t / 0.62) ** 1.4 : 0.55 - 0.35 * ((t - 0.62) / 0.38) ** 0.75);
  const scale = new THREE.SphereGeometry(1, 10, 7);
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [at, next] = [coil(t), coil(t + 0.02)];
    const turn = Math.atan2(next.x - at.x, next.z - at.z);
    const size = girth(t);
    m.put(
      scale,
      i % 2 ? DRAGON : 0x456f4c,
      [at.x, size * 0.72, at.z],
      [size, size * 0.86, size * 1.05 + 0.12],
      [0, turn, 0]
    );
    if (i > 3 && i % 2 && i < steps - 2)
      m.put(
        SPIRE,
        0xc09a5a,
        [at.x, size * 1.45, at.z],
        [0.035 + size * 0.09, 0.1 + size * 0.42, 0.05 + size * 0.16],
        [-0.35, turn, 0]
      );
  }
  const [chin, before] = [coil(1.035), coil(1)];
  const gaze = Math.atan2(chin.x - before.x, chin.z - before.z);
  m.put(scale, DRAGON, [chin.x, 0.24, chin.z], [0.23, 0.2, 0.3], [0, gaze, 0]);
  const snout = [chin.x + Math.sin(gaze) * 0.32, chin.z + Math.cos(gaze) * 0.32] as const;
  m.put(scale, 0x5f8f60, [snout[0], 0.17, snout[1]], [0.16, 0.13, 0.24], [0, gaze, 0]);
  for (const side of [-1, 1]) {
    const [ox, oz] = [Math.cos(gaze) * side, -Math.sin(gaze) * side];
    m.put(SPIRE, 0xe0cfa8, [chin.x + ox * 0.13, 0.36, chin.z + oz * 0.13], [0.05, 0.36, 0.05], [-0.95, gaze, 0]);
    m.lamp(
      [snout[0] + ox * 0.07 + Math.sin(gaze) * 0.17, 0.2, snout[1] + oz * 0.07 + Math.cos(gaze) * 0.17],
      [0.05, 0.04, 0.05],
      gaze,
      0xff6a2a
    );
  }
  const back = coil(0.6);
  const lie = Math.atan2(coil(0.62).x - back.x, coil(0.62).z - back.z);
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      m.put(
        GABLE,
        i % 2 ? 0x7f4a4a : 0x8f5752,
        [
          back.x + Math.cos(lie) * side * (0.2 + i * 0.09),
          0.62 - i * 0.12,
          back.z - Math.sin(lie) * side * (0.2 + i * 0.09),
        ],
        [1.35 - i * 0.18, 0.09, 0.3],
        [0, lie + Math.PI / 2 + side * i * 0.1, side * 0.25]
      );
  scale.dispose();
  const [c, s] = [Math.cos(0.5), Math.sin(0.5)];
  for (let i = 0; i < 4; i++)
    smoke.add(
      [LAIR.x + (snout[0] * c + snout[1] * s) * 1.45, 0.5, LAIR.z + (snout[1] * c - snout[0] * s) * 1.45],
      [0.3, 0.27, 0.36],
      {
        rise: 1.7,
        from: 0.16,
        to: 1.1,
        pace: 0.2,
        thick: 0.5,
      }
    );
}

function observatory(m: Stonework) {
  m.stand({ ...OBSERVATORY, turn: 0, scale: ORRERY });
  square(m, 2.5, new THREE.Color(0.17, 0.1, 0.065));
  lampRing(m, 2.05, 8);
  m.put(DRUM, STONE, [0, 0, 0], [1.5, 0.12, 1.5]);
  m.put(DRUM, PALE, [0, 0.12, 0], [1.12, 0.8, 1.12]);
  m.put(RING, PALE, [0, 0.9, 0], [1.28, 0.1, 1.28]);
  m.put(BOWL, COPPER, [0, 1, 0], [1.05, 0.52, 1.05]);
  m.put(SHAFT, GILT, [0, 1.45, 0], [0.09, 0.62, 0.09]);
  for (let i = 0; i < 14; i++) {
    const turn = (i / 14) * Math.PI * 2;
    m.put(POLE, STONE, [Math.sin(turn) * 1.2, 0.12, Math.cos(turn) * 1.2], [0.045, 0.8, 0.045]);
    m.lamp([Math.sin(turn + 0.22) * 1.12, 0.3, Math.cos(turn + 0.22) * 1.12], [0.14, 0.38, 0.03], turn + 0.22);
  }
  for (let i = 0; i < 4; i++) {
    const turn = (i / 4) * Math.PI * 2 + 0.78;
    m.tower({ at: [Math.sin(turn) * 1.5, 0, Math.cos(turn) * 1.5], girth: 0.2, tall: 1.05, hat: 0.62, awake: 0.7 });
  }
}

function common(m: Stonework, rng: () => number) {
  m.stand({ ...COMMON, turn: 0 });
  square(m, 4.3, new THREE.Color(0.03, 0.05, 0.036));
  const pond = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  m.put(pond, 0x1c2c48, [0.1, 0.05, -0.1], [1.05, 1, 0.8], [0, 0, 0], m.bright);
  pond.dispose();
  pines(m, rng, 58, 3.15, 4.2);
  const gourd = new THREE.SphereGeometry(1, 7, 5);
  for (let i = 0; i < 22; i++) {
    const size = pickFloat(rng, 0.05, 0.11);
    const at = [-1.35 + (i % 6) * 0.24, size * 0.7, 0.72 + Math.floor(i / 6) * 0.26] as const;
    m.put(gourd, 0xd8702a, [at[0] + pickFloat(rng, -0.05, 0.05), at[1], at[2]], [size, size * 0.8, size]);
  }
  gourd.dispose();
}

export function raiseLandmarks(m: Stonework, smoke: Smoke) {
  cauldron(m, smoke);
  lair(m, smoke);
  observatory(m);
  common(m, makeRng(0xc0));
  raiseQuarters(m, smoke);
}

function planets(stone: THREE.ShaderMaterial, moon: THREE.Vector3) {
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const rings = (
    [
      [0.75, 0.13, 0xd87a5a, 0.5],
      [1.15, 0.19, 0x5a9ac0, -0.32],
      [1.6, 0.16, 0xb08ad0, 0.21],
    ] as const
  ).map(([out, size, colour, pace], i) => {
    const m = new Stonework(makeRng(i + 9));
    m.stand({ x: 0, z: 0, turn: 0 });
    const hoop = new THREE.TorusGeometry(out, 0.022, 4, 36).rotateX(Math.PI / 2);
    m.put(hoop, GILT, [0, 0, 0], [1, 1, 1]);
    hoop.dispose();
    m.put(ball, colour, [out, 0, 0], [size, size, size]);
    m.put(BOX, GILT, [0, -0.012, 0], [out * 2, 0.024, 0.024]);
    if (i === 2) {
      const halo = new THREE.TorusGeometry(size * 1.7, 0.03, 3, 20).rotateX(Math.PI / 2 - 0.4);
      m.put(halo, 0xe8d8a0, [out, 0, 0], [1, 1, 1]);
      halo.dispose();
    }
    if (i === 0) m.put(ball, 0xffc060, [0, 0, 0], [0.24, 0.24, 0.24], [0, 0, 0], m.bright);
    const ring = new THREE.Mesh(m.finish(moon, 0), stone);
    ring.name = `orrery-${i}`;
    ring.position.set(OBSERVATORY.x, 2.2 * ORRERY, OBSERVATORY.z);
    ring.scale.setScalar(ORRERY);
    ring.rotation.set([0.16, -0.2, 0.1][i], 0, [0.1, 0.12, -0.16][i]);
    return { ring, pace };
  });
  ball.dispose();
  return rings;
}

export function raiseOrrery({ group }: CityStage, stone: THREE.ShaderMaterial, moon: THREE.Vector3) {
  const orrery = planets(stone, moon);
  group.add(...orrery.map(({ ring }) => ring));
  return (t: number) => {
    for (const { ring, pace } of orrery) ring.rotation.y = t * pace;
  };
}
