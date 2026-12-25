import * as THREE from 'three';
import type { Sight, SightName } from '../aerial-plan';
import { BOX, DRUM, GABLE } from '../aerial-sights';
import type { CityStage } from '../city-look';
import { makeRng, pickFloat } from '../rng';
import type { Smoke } from './film-smoke';
import { BRICK, CANDLE, COPPER, DAUB, PALE, RING, SHAFT, SLATE, Stonework, TIMBER } from './film-stonework';

const manors: Record<SightName, (m: Stonework, rng: () => number, smoke: Smoke, at: Sight) => void> = {
  palace: (m) => {
    m.hall([0, 0, 0.16], [1.8, 0.5, 0.5], 0.46);
    m.hall([0, 0, -0.3], [1.3, 0.42, 0.4], 0.4);
    for (const x of [-0.95, 0.95])
      for (const z of [-0.34, 0.36]) m.tower({ at: [x, 0, z], girth: 0.19, tall: 0.68, hat: 0.4, awake: 0.7 });
    m.tower({ at: [0, 0, 0.42], girth: 0.23, tall: 1.05, hat: 0.7, awake: 0.8 });
    for (let i = -4; i <= 4; i++) if (i) m.lamp([i * 0.17, 0.14, 0.415], [0.06, 0.2, 0.012]);
  },
  parliament: (m) => {
    m.hall([0.25, 0, 0], [2.5, 0.48, 0.6], 0.56);
    for (let i = 0; i < 9; i++) {
      for (const side of [-1, 1]) {
        m.lamp([-0.75 + i * 0.25, 0.12, side * 0.302], [0.09, 0.26, 0.012]);
        m.put(BOX, PALE, [-0.87 + i * 0.25, 0, side * 0.32], [0.05, 0.56, 0.07]);
      }
    }
    for (const x of [-1.2, 1.5]) m.tower({ at: [x, 0, 0.1], girth: 0.2, tall: 0.95, hat: 0.62, awake: 0.7 });
  },
  stPauls: (m) => {
    m.hall([-0.1, 0, 0], [2.1, 0.52, 0.5], 0.52);
    m.hall([0.2, 0, 0], [1.3, 0.52, 0.44], 0.5, { turn: Math.PI / 2 });
    m.tower({ at: [0.2, 0.5, 0], girth: 0.27, tall: 0.75, hat: 1, roof: COPPER, awake: 0.9 });
    for (const z of [-0.26, 0.26]) m.tower({ at: [-1.12, 0, z], girth: 0.15, tall: 0.95, hat: 0.66, awake: 0.6 });
    for (let i = 0; i < 6; i++)
      for (const side of [-1, 1]) if (i !== 3) m.lamp([-0.9 + i * 0.32, 0.12, side * 0.252], [0.1, 0.3, 0.012]);
    m.put(DRUM, 0xff9ac8, [0.2, 0.42, 0.655], [0.14, 0.014, 0.14], [Math.PI / 2, 0, 0], m.bright);
  },
  tower: (m) => {
    const corners = [
      [-1, -0.9],
      [1, -0.9],
      [1, 0.9],
      [-1, 0.9],
    ] as const;
    corners.forEach(([x, z], i) => {
      const [u, v] = corners[(i + 1) % 4];
      m.wall([x, z], [u, v], 0, 0.34, 0.1);
      m.tower({ at: [x, 0, z], girth: 0.2, tall: 0.72, hat: 0.46, awake: 0.6 });
    });
    m.hall([0, 0, -0.1], [0.9, 0.6, 0.6], 0.5);
    m.tower({ at: [0.4, 0, 0.24], girth: 0.24, tall: 1.2, hat: 0.7, awake: 0.8 });
    m.tower({ at: [-0.45, 0, -0.35], girth: 0.18, tall: 0.95, hat: 0.55, awake: 0.8 });
  },
  powerStation: (m, _, smoke, { x, z }) => {
    m.hall([0, 0, 0], [1.4, 0.5, 0.8], 0.5, { wall: BRICK });
    m.hall([0.2, 0, 0.42], [0.5, 0.42, 0.5], 0.4, { wall: BRICK, turn: Math.PI / 2 });
    [
      [-0.6, -0.42, 0.08, 1],
      [0.66, -0.4, -0.1, 1.2],
      [-0.72, 0.4, -0.06, 1],
      [0.72, 0.36, 0.09, 1.3],
    ].forEach(([sx, sz, lean, tall], i) => {
      m.put(SHAFT, BRICK, [sx, 0, sz], [0.13, tall, 0.13], [0, 0, lean]);
      const top = sx - Math.sin(lean) * tall;
      m.put(RING, 0xb07060, [top, tall - 0.04, sz], [0.18, 0.1, 0.18]);
      for (let k = 0; k < 3; k++)
        smoke.add(
          [x + top, tall + 0.12, z + sz],
          (
            [
              [0.52, 0.2, 0.42],
              [0.16, 0.42, 0.5],
              [0.4, 0.3, 0.62],
              [0.56, 0.34, 0.18],
            ] as const
          )[i],
          {
            rise: 2.4,
            from: 0.2,
            to: 1.2,
            pace: 0.15,
            thick: 0.42,
          }
        );
    });
    for (let i = -3; i <= 3; i++) m.lamp([i * 0.18, 0.1, 0.405], [0.08, 0.26, 0.012]);
  },
  wheel: (m) => {
    m.hall([0.05, 0, 0.02], [0.8, 0.5, 0.42], 0.44, { wall: DAUB });
    m.put(BOX, TIMBER, [0.05, 0.24, 0.24], [0.82, 0.03, 0.02]);
    m.chimney([-0.2, 0.7, -0.06], 0.42);
    for (const x of [-0.2, 0.05, 0.3]) m.lamp([x, 0.3, 0.232], [0.09, 0.12, 0.012]);
  },
  bridge: (m, rng) => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const at = -2 + i * 0.42 + pickFloat(rng, -0.03, 0.03);
        const tall = pickFloat(rng, 0.34, 0.54);
        const [x, deep] = [side * 0.4, 0.3];
        m.put(BOX, [DAUB, BRICK, 0x8c7a92][i % 3], [x, 0.12, at], [deep, tall, 0.38]);
        m.put(BOX, TIMBER, [x, 0.12 + tall * 0.5, at], [deep + 0.02, 0.025, 0.4]);
        m.put(GABLE, [SLATE, 0x6a3a4a, 0x3a6264][(i + 1) % 3], [x, 0.12 + tall, at], [deep * 1.2, 0.42, 0.44]);
        for (const face of [-1, 1])
          for (const up of [0.24, 0.66])
            m.lamp(
              [x + face * (deep / 2 + 0.002), 0.12 + tall * up, at + pickFloat(rng, -0.08, 0.08)],
              [0.012, 0.09, 0.07],
              0,
              (i + up * 100) % 4 < 1 ? 0x7ad8c0 : CANDLE
            );
        if (i % 2) m.chimney([x, 0.3 + tall, at + 0.1], 0.34, 0.06);
      }
      for (const end of [-0.45, 0.45]) {
        m.tower({ at: [side * 0.64, 0, end], girth: 0.27, tall: 1.6, hat: 1, roof: 0x6a3a4a, awake: 0.8 });
        m.tower({ at: [side * 0.95, 0, end], girth: 0.14, tall: 1.2, hat: 0.6, roof: 0x6a3a4a, awake: 0.8 });
      }
    }
  },
};

export function raiseManors(m: Stonework, smoke: Smoke, sights: readonly Sight[]) {
  const rng = makeRng(0x3a);
  for (const sight of sights) {
    m.stand(sight);
    manors[sight.name](m, rng, smoke, sight);
  }
}

function millWheel(stone: THREE.ShaderMaterial, moon: THREE.Vector3, { x, z }: Sight) {
  const m = new Stonework(makeRng(8));
  m.stand({ x: 0, z: 0, turn: 0 });
  for (const side of [-0.09, 0.09]) {
    const hoop = new THREE.TorusGeometry(0.62, 0.03, 4, 24);
    m.put(hoop, 0x7a5a44, [0, 0, side], [1, 1, 1]);
    hoop.dispose();
  }
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    m.put(BOX, 0x8a6a50, [Math.cos(turn) * 0.62, Math.sin(turn) * 0.62, 0], [0.18, 0.02, 0.22], [0, 0, turn]);
    if (i % 2) m.put(BOX, 0x6a4c3c, [0, 0, 0], [0.03, 0.62, 0.03], [0, 0, turn]);
  }
  const wheel = new THREE.Mesh(m.finish(moon, 0), stone);
  wheel.name = 'mill-wheel';
  wheel.position.set(x + 0.05, 0.56, z + 0.42);
  return wheel;
}

/** Only where there is a street plan to say where the river bank is free. */
export function raiseMill(
  { group }: CityStage,
  stone: THREE.ShaderMaterial,
  moon: THREE.Vector3,
  sights: readonly Sight[]
) {
  const site = sights.find(({ name }) => name === 'wheel');
  if (!site) return null;
  const wheel = millWheel(stone, moon, site);
  group.add(wheel);
  return (t: number) => {
    wheel.rotation.z = -t * 0.5;
  };
}
