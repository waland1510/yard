import * as THREE from 'three';
import { CONE, FINE_RING, RING } from '../front-shapes';
import type { Point, StreetKit } from '../street-kit';
import { GOLD, gem, PEARL } from './buckingham-palace-crown';

const ROSE = 0xff7ab8;
const HOT = 0xf0408f;
const LEAF = 0x7fd6b4;
const LOBES = 9;
const MIDDLE = 1.95;

/** The skin of the pumpkin: `up` from -1 to 1. */
function rind(turn: number, up: number, out = 0): Point {
  const lean = (up * Math.PI) / 2;
  const lobe = 0.9 + 0.13 * Math.abs(Math.cos((turn * LOBES) / 2)) ** 0.7;
  const wide = (1.36 * Math.cos(lean) ** 0.85 + 0.02) * lobe + out;
  const pinch = 0.16 * Math.max(0, 1 - Math.cos(lean) * 2.4);
  return [Math.sin(turn) * wide, MIDDLE + Math.sin(lean) * 1.12 - Math.sign(up) * pinch, Math.cos(turn) * wide * 0.92];
}

export function pumpkinGlass(fine: boolean) {
  const glass = new THREE.PlaneGeometry(1, 1, fine ? LOBES * 8 : LOBES * 4, fine ? 14 : 8);
  const { position, uv } = glass.attributes;
  for (let i = 0; i < position.count; i++)
    position.setXYZ(i, ...rind(uv.getX(i) * Math.PI * 2, uv.getY(i) * 1.98 - 0.99));
  glass.computeVertexNormals();
  return glass;
}

function wheel(kit: StreetKit, x: number, z: number, r: number, hoop: THREE.BufferGeometry) {
  kit.at(x, r + 0.09, z, 0, () => {
    kit.shape(hoop, 'solid', GOLD, [0, 0, 0], [r, r, 1.1]);
    kit.shape(hoop, 'solid', ROSE, [0, 0, 0], [r * 0.86, r * 0.86, 0.6]);
    kit.ball('solid', HOT, [0, 0, 0], [0.13, 0.13, 0.12]);
    for (let i = 0; i < 8; i++) {
      const turn = (i / 8) * Math.PI * 2;
      const [u, v] = [Math.sin(turn), Math.cos(turn)];
      kit.rod('solid', GOLD, [u * 0.1, v * 0.1, 0], [u * r * 0.86, v * r * 0.86, 0], 0.024);
      kit.bud('solid', PEARL, [u * r * 0.5, v * r * 0.5, 0.02], 0.05, i);
    }
  });
}

function curl(kit: StreetKit, [x, y, z]: Point, r: number, way: number, turns: number) {
  let [turn, reach] = [Math.PI, r];
  let from: Point = [x + way * Math.cos(turn) * reach, y + Math.sin(turn) * reach, z];
  for (let i = 0; i < turns; i++) {
    turn -= 7.36 / turns;
    reach *= 0.185 ** (1 / turns);
    const to: Point = [x + way * Math.cos(turn) * reach, y + Math.sin(turn) * reach, z];
    kit.rod('solid', GOLD, from, to, 0.05 * (1 - (i / turns) * 0.5));
    from = to;
  }
  kit.ball('solid', PEARL, from, [0.075, 0.075, 0.075]);
}

/** Drives towards minus x. The glass itself is a mesh of its own. */
export function carriage(kit: StreetKit, fine: boolean) {
  const [steps, hoop] = [fine ? 14 : 6, fine ? FINE_RING : RING];
  for (let i = 0; i < LOBES; i++) {
    const turn = ((i + 0.5) / LOBES) * Math.PI * 2;
    for (let k = 0; k < steps; k++) {
      const [a, b] = [(k / steps) * 1.96 - 0.98, ((k + 1) / steps) * 1.96 - 0.98];
      kit.rod('solid', GOLD, rind(turn, a, 0.01), rind(turn, b, 0.01), 0.036);
    }
  }
  kit.shape(hoop, 'solid', GOLD, [0, 0.96, 0], [0.62, 0.62, 1], [Math.PI / 2, 0, 0]);
  kit.ball('solid', HOT, [0, 1.02, 0], [0.75, 0.16, 0.68]);
  kit.ball('solid', ROSE, [0.25, 1.36, 0], [0.62, 0.24, 0.56]);
  kit.ball('solid', ROSE, [0.72, 1.85, 0], [0.2, 0.55, 0.5]);
  kit.ball('solid', PEARL, [-0.1, 1.63, 0.1], [0.24, 0.05, 0.2]);
  kit.shape(CONE, 'solid', 0xc4f0f4, [-0.16, 1.68, 0.1], [0.05, 0.3, 0.05], [0, 0, 1.25]);

  kit.rod('solid', LEAF, [0, 2.92, 0], [0.05, 3.2, 0], 0.13);
  kit.rod('solid', LEAF, [0.05, 3.18, 0], [0.24, 3.36, 0], 0.09);
  for (const side of [-1, 1])
    kit.shape(CONE, 'solid', LEAF, [side * 0.06, 2.96, 0.1], [0.16, 0.62, 0.04], [0.3, 0, -side * 1.15]);
  kit.shape(gem(fine), 'solid', HOT, [0, 1.7, 1.31], [0.62, 0.6, 0.5]);
  kit.shape(hoop, 'solid', GOLD, [0, 2.0, 1.3], [0.44, 0.47, 0.6]);

  for (const z of [-0.82, 0.82]) {
    wheel(kit, 1.25, z, 0.78, hoop);
    wheel(kit, -1.35, z, 0.58, hoop);
    kit.rod('solid', GOLD, [1.3, 0.87, z * 0.8], [-1.4, 0.7, z * 0.8], 0.055);
    curl(kit, [1.62, 1.6, z * 0.75], 0.62, -1, steps + 2);
    curl(kit, [-1.72, 1.42, z * 0.75], 0.55, 1, steps + 2);
    kit.shape(RING, 'solid', GOLD, [-1.2, 2.05, z * 0.9], [0.14, 0.2, 0.8]);
    kit.ball('solid', 0xffe9b8, [-1.2, 2.05, z * 0.9], [0.11, 0.17, 0.11]);
  }
  for (const x of [1.25, -1.35])
    kit.rod('solid', GOLD, [x, x > 0 ? 0.87 : 0.67, -0.82], [x, x > 0 ? 0.87 : 0.67, 0.82], 0.06);
  kit.ball('solid', HOT, [-1.62, 1.3, 0], [0.3, 0.1, 0.5]);
  kit.rod('solid', GOLD, [-1.4, 0.72, 0], [-4.7, 1.05, 0], 0.045);
}
