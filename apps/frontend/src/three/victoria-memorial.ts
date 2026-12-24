import * as THREE from 'three';
import { makeRng } from './rng';
import { type Point, type StreetKit, tinted } from './street-kit';

const MARBLE = 0xc9c3b6;
const BRONZE = 0x5a4a35;

const STEP = new THREE.CylinderGeometry(1, 1, 1, 40).translate(0, 0.5, 0);
const WALL = new THREE.CylinderGeometry(1, 1.02, 1, 40, 1, false, 0.5, 2.2).translate(0, 0.5, 0);
const ROBE = new THREE.CylinderGeometry(0.34, 1, 1, 22, 3, true).translate(0, 0.5, 0);
for (let i = 0; i < ROBE.attributes.position.count; i++) {
  const { position } = ROBE.attributes;
  const fold = i % 2 ? 0.88 : 1;
  const waist = 1 - 0.24 * Math.sin(position.getY(i) * Math.PI);
  position.setXYZ(i, position.getX(i) * fold * waist, position.getY(i), position.getZ(i) * fold * waist);
}
ROBE.computeVertexNormals();
const FEATHER = new THREE.OctahedronGeometry(1);

interface Figure {
  height: number;
  arms: readonly (readonly [number, number])[];
}

function figure(kit: StreetKit, tone: number, [x, y, z]: Point, { height: h, arms }: Figure) {
  kit.shape(ROBE, 'solid', tone, [x, y, z], [h * 0.2, h * 0.66, h * 0.18]);
  kit.ball('solid', tone, [x, y + h * 0.7, z], [h * 0.1, h * 0.14, h * 0.075]);
  kit.ball('solid', tone, [x, y + h * 0.92, z + h * 0.01], [h * 0.055, h * 0.075, h * 0.06]);
  for (const [out, up] of arms) {
    const shoulder: Point = [x + Math.sign(out) * h * 0.09, y + h * 0.78, z];
    const elbow: Point = [x + out * h * 0.55, y + h * (0.76 + up * 0.35), z + h * 0.08];
    kit.rod('solid', tone, shoulder, elbow, h * 0.034);
    kit.rod('solid', tone, elbow, [x + out * h, y + h * (0.78 + up), z + h * 0.06], h * 0.026);
  }
}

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
          stone.box('solid', MARBLE, [0, 2.68, 1.75], [1.3, 0.85, 0.9]);
          figure(stone, MARBLE, [0, 3.2, 1.75], {
            height: 2.5,
            arms: [
              [-0.2, -0.32],
              [0.2, -0.3],
            ],
          });
        } else {
          stone.box('solid', MARBLE, [0, 2.2, 2.05], [1.7, 0.5, 1]);
          figure(stone, MARBLE, [0, 2.7, 2], {
            height: 2.4,
            arms: [
              [-0.3, 0],
              [0.26, -0.24],
            ],
          });
          for (const side of [-1, 1])
            figure(stone, MARBLE, [side * 0.55, 2.7, 2.2], { height: 1.4, arms: [[side * 0.2, 0.05]] });
        }
      });
      stone.at(0, 0, 0, Math.PI / 4 + (i * Math.PI) / 2, () => {
        stone.box('solid', tinted(MARBLE, 0.9), [0, 0.96, 3.5], [1.1, 1.05, 1.5]);
        figure(stone, BRONZE, [0, 2, 3.5], {
          height: 2.1,
          arms: [
            [-0.3, 0.05],
            [0.24, -0.2],
          ],
        });
      });
    }
  });
  gilt.at(x, 10.58, z, -0.6, () => {
    const gold = 0xe0aa45;
    gilt.ball('solid', gold, [0, 0.26, 0], [0.34, 0.34, 0.34]);
    figure(gilt, gold, [0, 0.5, 0], {
      height: 3.1,
      arms: [
        [0.18, 0.36],
        [-0.3, -0.12],
      ],
    });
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
