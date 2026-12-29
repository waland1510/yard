import * as THREE from 'three';
import { CONE, DISC, DRUM } from './front-shapes';
import { statue, statuesAhead } from './memorial-statues';
import { makeRng } from './rng';
import { type Point, type StreetKit, tinted } from './street-kit';

const MARBLE = 0xc9c3b6;
const BRONZE = 0x73603f;

const STEP = new THREE.CylinderGeometry(1, 1, 1, 40).translate(0, 0.5, 0);
const WALL = new THREE.CylinderGeometry(1, 1.02, 1, 40, 1, false, 0.5, 2.2).translate(0, 0.5, 0);
const FEATHER = new THREE.OctahedronGeometry(1);

const STATUES = [
  ['queen', true],
  ['shelter', true],
  ['bearer', true],
  ['bearer', false],
  ['herald', false],
] as const;

export const memorialAhead = () => statuesAhead(STATUES);

function throne(kit: StreetKit) {
  const shade = tinted(MARBLE, 0.92);
  kit.box('solid', shade, [0, 2.68, 1.9], [1.7, 0.3, 1.3], MARBLE);
  kit.box('solid', shade, [0, 2.98, 1.72], [1.1, 0.6, 0.66], MARBLE);
  kit.box('solid', MARBLE, [0, 2.98, 1.44], [1.2, 1.9, 0.12]);
  for (const side of [-1, 1]) {
    kit.box('solid', MARBLE, [side * 0.52, 2.98, 1.78], [0.16, 0.98, 0.72]);
    kit.shape(DRUM, 'solid', MARBLE, [side * 0.52, 3.98, 1.42], [0.1, 0.72, 0.1], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'solid', MARBLE, [side * 0.52, 3.98, 2.14], [0.1, 0.1, 1]);
    kit.ball('solid', MARBLE, [side * 0.52, 4.97, 1.44], [0.09, 0.09, 0.09]);
  }
  const { right, left, crown } = statue(kit, MARBLE, [0, 2.98, 1.62], { pose: 'queen', height: 2.35, near: true });
  kit.post('solid', MARBLE, [0, crown - 0.04, 1.6], 0.1, 0.07);
  for (let i = 0; i < 8; i++) {
    const turn = (i * Math.PI) / 4;
    kit.ball(
      'solid',
      MARBLE,
      [Math.sin(turn) * 0.095, crown + 0.05, 1.6 + Math.cos(turn) * 0.095],
      [0.02, 0.035, 0.02]
    );
  }
  kit.ball('solid', MARBLE, [left[0], left[1] + 0.1, left[2]], [0.09, 0.09, 0.09]);
  const [foot, tip]: Point[] = [
    [right[0] + 0.05, right[1] - 0.25, right[2] + 0.02],
    [right[0] - 0.16, right[1] + 0.75, right[2] - 0.04],
  ];
  kit.rod('solid', MARBLE, foot, tip, 0.022);
  kit.ball('solid', MARBLE, tip, [0.05, 0.065, 0.05]);
}

type Gift = (kit: StreetKit, hand: Point) => void;

const sheaf: Gift = (kit, [x, y, z]) => {
  for (let i = 0; i < 9; i++) {
    const [turn, out] = [i * 2.4, i ? 0.05 + (i % 3) * 0.02 : 0];
    const [u, v] = [Math.cos(turn) * out, Math.sin(turn) * out];
    kit.rod('solid', BRONZE, [x - u * 1.3, y - 0.3, z - v * 1.3], [x + u * 1.6, y + 0.4, z + v * 1.6], 0.011);
    kit.shape(FEATHER, 'solid', BRONZE, [x + u * 1.8, y + 0.46, z + v * 1.8], [0.03, 0.1, 0.03]);
  }
};
const hammer: Gift = (kit, [x, y, z]) => {
  kit.rod('solid', BRONZE, [x, y - 0.42, z], [x, y + 0.42, z], 0.024);
  kit.box('solid', BRONZE, [x, y + 0.36, z], [0.13, 0.14, 0.32]);
};
const torch: Gift = (kit, [x, y, z]) => {
  kit.shape(CONE, 'solid', BRONZE, [x, y + 0.24, z], [0.075, 0.62, 0.075], [Math.PI, 0, 0]);
  kit.post('solid', BRONZE, [x, y + 0.22, z], 0.095, 0.05);
  for (const [dx, tall] of [
    [0, 0.2],
    [0.04, 0.13],
    [-0.04, 0.15],
  ])
    kit.shape(FEATHER, 'solid', BRONZE, [x + dx, y + 0.25 + tall * 0.7, z + dx * 0.6], [0.045, tall, 0.045]);
};
const branch: Gift = (kit, [x, y, z]) => {
  kit.rod('solid', BRONZE, [x, y - 0.12, z], [x - 0.1, y + 0.56, z], 0.012);
  for (let i = 0; i < 9; i++) {
    const [up, side] = [i / 9, i % 2 ? 1 : -1];
    const at: Point = [x - 0.1 * up + side * 0.06, y + 0.04 + up * 0.5, z];
    kit.shape(FEATHER, 'solid', BRONZE, at, [0.032, 0.095, 0.012], [0, side * 0.5, -side * 0.8]);
  }
};
const GIFTS = [sheaf, hammer, torch, branch];

export function victoriaMemorial(stone: StreetKit, gilt: StreetKit, x: number, z: number): void {
  const grain = makeRng(1911);
  stone.at(x, 0, z, -0.6, () => {
    for (let i = 0; i < 6; i++) {
      const tone = tinted(MARBLE, 0.8 + grain() * 0.14);
      stone.shape(STEP, 'solid', tone, [0, i * 0.16, 0], [5.6 - i * 0.42, 0.16, 5.6 - i * 0.42]);
    }
    for (let i = 0; i < 4; i++) {
      stone.at(0, 0.96, 0, (i * Math.PI) / 2, () => {
        stone.shape(WALL, 'solid', MARBLE, [0, 0, 0], [3.3, 0.9, 3.3]);
        stone.shape(WALL, 'solid', tinted(MARBLE, 1.04), [0, 0.9, 0], [3.42, 0.14, 3.42]);
      });
    }
    stone.box('solid', tinted(MARBLE, 0.9), [0, 0.96, 0], [3.5, 1.5, 3.5], MARBLE);
    stone.box('solid', MARBLE, [0, 2.46, 0], [3.8, 0.22, 3.8]);
    stone.box('solid', tinted(MARBLE, 0.94), [0, 2.68, 0], [2.7, 3.4, 2.7], MARBLE);
    stone.box('solid', MARBLE, [0, 6.08, 0], [3.1, 0.26, 3.1]);
    stone.box('solid', MARBLE, [0, 6.34, 0], [2.3, 0.7, 2.3]);
    stone.box('solid', tinted(MARBLE, 0.95), [0, 7.04, 0], [1.6, 2.6, 1.6], MARBLE);
    stone.box('solid', MARBLE, [0, 9.64, 0], [2, 0.24, 2]);
    stone.shape(STEP, 'solid', MARBLE, [0, 9.88, 0], [0.62, 0.7, 0.62]);
    for (let i = 0; i < 4; i++) {
      stone.at(0, 0, 0, (i * Math.PI) / 2, () => {
        stone.box('solid', tinted(MARBLE, 0.62), [0, 3.1, 1.36], [1.5, 2.5, 0.04]);
        stone.ball('solid', tinted(MARBLE, 0.8), [0, 5.45, 1.36], [0.75, 0.75, 0.05]);
        for (const side of [-1, 1]) stone.box('solid', MARBLE, [side * 0.92, 2.9, 1.4], [0.26, 2.9, 0.2]);
        if (i === 0) {
          throne(stone);
        } else {
          stone.box('solid', MARBLE, [0, 2.2, 2.05], [1.7, 0.5, 1]);
          statue(stone, MARBLE, [0, 2.7, 1.88], { pose: 'shelter', height: 2.4, near: true, glance: (i - 2) * 0.4 });
          for (const side of [-1, 1]) {
            stone.at(side * 0.58, 2.7, 2.16, side * -0.5, () =>
              statue(stone, MARBLE, [0, 0, 0], { pose: 'bearer', height: 1.3, near: false, glance: side * -0.4 })
            );
          }
        }
      });
      stone.at(0, 0, 0, Math.PI / 4 + (i * Math.PI) / 2, () => {
        stone.box('solid', tinted(MARBLE, 0.9), [0, 0.96, 3.5], [1.1, 1.05, 1.5]);
        const { right } = statue(stone, BRONZE, [0, 2.01, 3.55], { pose: 'bearer', height: 2.1, near: true });
        GIFTS[i](stone, right);
      });
    }
  });
  gilt.at(x, 10.58, z, -0.6, () => {
    const gold = 0xe0aa45;
    gilt.ball('solid', gold, [0, 0.26, 0], [0.34, 0.34, 0.34]);
    statue(gilt, gold, [0, 0.5, 0], { pose: 'herald', height: 2.9, near: false });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const lean = 0.35 + i * 0.2;
        const long = 1.5 - i * 0.13;
        const at: Point = [side * (0.26 + Math.sin(lean) * long * 0.72), 2.72 + Math.cos(lean) * long * 0.72, -0.24];
        gilt.shape(FEATHER, 'solid', gold, at, [0.15, long * 0.72, 0.05], [0, 0, -side * lean]);
      }
    }
  });
}
