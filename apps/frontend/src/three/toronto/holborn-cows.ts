import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { DARK } from './pieces';

const SIDES = [-1, 1] as const;
const ROUND = new THREE.SphereGeometry(1, 16, 11);
const [HIDE, PATCH, PINK, HORN, IRON, STONE] = [0xfaf6ee, 0x1b191b, 0xe9a3a0, 0xe6d3a8, 0x1a1f24, 0xd2c8b2];

interface Cow {
  size?: number;
  yaw: number;
  /** How far the head is turned to the cow's left. */
  look?: number;
  counsel?: boolean;
}

/** Stands 1.5 m at the shoulder and faces +z. */
export function cow(kit: StreetKit, [x, y, z]: Point, { size = 1, yaw, look = 0, counsel = false }: Cow) {
  const oval = (tone: number, at: Point, radii: Point, tilt: Point = [0, 0, 0]) =>
    kit.shape(ROUND, 'solid', tone, at, radii, tilt);
  const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  kit.within(place.scale(new THREE.Vector3(size, size, size)), () => {
    const coat = counsel ? 0x17161a : HIDE;
    oval(coat, [0, 1.03, 0], [0.42, 0.44, 0.86]);
    oval(coat, [0, 1.12, -0.6], [0.37, 0.36, 0.4]);
    oval(coat, [0, 1.13, 0.52], [0.36, 0.38, 0.42]);
    if (!counsel) {
      for (const side of SIDES) {
        oval(PATCH, [side * 0.2, 1.16, 0.12 * side], [0.25, 0.31, 0.36], [0, 0, side * -0.25]);
        oval(PATCH, [side * 0.2, 1.06, -0.66], [0.21, 0.26, 0.24]);
      }
      oval(PATCH, [0.04, 1.33, 0.56], [0.27, 0.2, 0.25]);
    }
    oval(PINK, [0, 0.66, -0.42], [0.2, 0.16, 0.22]);
    for (const side of SIDES)
      for (const at of [-0.62, 0.52]) {
        kit.rod('solid', HIDE, [side * 0.22, 0.95, at], [side * 0.23, 0.12, at + 0.02], 0.085);
        kit.shape(DRUM, 'solid', DARK, [side * 0.23, 0, at + 0.03], [0.105, 0.14, 0.12]);
      }
    kit.rod('solid', HIDE, [0, 1.36, -0.96], [0.08, 0.72, -1.1], 0.032);
    oval(PATCH, [0.08, 0.64, -1.1], [0.07, 0.15, 0.07]);
    kit.rod('solid', coat, [0, 1.2, 0.66], [Math.sin(look) * 0.2, 1.56, 0.98], 0.22);

    kit.at(Math.sin(look) * 0.24, 1.62, 1.02, look, () => {
      oval(HIDE, [0, 0.03, 0.02], [0.2, 0.21, 0.24]);
      oval(HIDE, [0, -0.07, 0.24], [0.15, 0.15, 0.24], [0.35, 0, 0]);
      oval(PINK, [0, -0.15, 0.4], [0.155, 0.12, 0.13]);
      for (const side of SIDES) {
        oval(PATCH, [side * 0.115, 0.05, 0.13], [0.11, 0.14, 0.15]);
        oval(0xffffff, [side * 0.135, 0.07, 0.255], [0.052, 0.058, 0.035]);
        oval(0x0c0b0c, [side * 0.142, 0.065, 0.282], [0.028, 0.034, 0.02]);
        oval(DARK, [side * 0.06, -0.12, 0.515], [0.025, 0.03, 0.02]);
        oval(counsel ? HIDE : PATCH, [side * 0.3, 0.07, -0.03], [0.15, 0.065, 0.05], [0, 0, side * -0.25]);
        kit.shape(CONE, 'solid', HORN, [side * 0.12, 0.2, -0.02], [0.04, 0.2, 0.04], [0, 0, side * -0.5]);
      }
      if (!counsel) return;
      oval(0xf3efe6, [0, 0.2, -0.02], [0.22, 0.12, 0.23]);
      for (const side of SIDES)
        for (let i = 0; i < 4; i++) oval(0xe6e0d2, [side * 0.215, 0.12 - i * 0.1, -0.06], [0.065, 0.058, 0.13]);
    });
    if (counsel)
      for (const side of SIDES)
        kit.slab('solid', 0xffffff, [side * 0.075, 1.16, 1.0], [0.12, 0.4, 0.03], [-0.25, 0, side * 0.14]);
    else {
      kit.rod('solid', 0xb3262a, [-0.24, 1.32, 0.84], [0.24, 1.32, 0.84], 0.05);
      kit.shape(CONE, 'solid', 0xd9a441, [0, 1.06, 0.92], [0.11, 0.22, 0.11]);
    }
  });
}

function bars(kit: StreetKit, from: number, to: number, step: number, tall: number) {
  const count = Math.round((to - from) / step);
  for (let i = 0; i <= count; i++) {
    const x = from + (i / count) * (to - from);
    kit.rod('solid', IRON, [x, 0, 0], [x, tall, 0], 0.026);
    kit.shape(CONE, 'solid', 0xc79a45, [x, tall, 0], [0.05, 0.2, 0.05]);
  }
  for (const y of [0.22, tall - 0.42, tall - 0.12]) kit.rod('solid', IRON, [from, y, 0], [to, y, 0], 0.034);
}

function pier(kit: StreetKit, x: number, z: number) {
  kit.box('solid', STONE, [x, 0, z], [0.52, 2.2, 0.52]);
  kit.box('solid', tinted(STONE, 0.82), [x, 0, z], [0.64, 0.42, 0.64], STONE);
  kit.box('solid', tinted(STONE, 1.1), [x, 2.2, z], [0.68, 0.16, 0.68]);
}

export const GAP = 1.5;

export function cowFence(kit: StreetKit, z: number, reach: number) {
  const [plinth, tall, bay] = [0.36, 1.45, 3.9];
  const step = kit.fine ? 0.2 : 0.34;
  for (const side of SIDES) {
    pier(kit, side * GAP, z);
    const from = GAP + 0.26;
    kit.box('solid', STONE, [(side * (from + reach)) / 2, 0, z], [reach - from, plinth, 0.34], tinted(STONE, 1.1));
    kit.at(0, plinth, z, 0, () => {
      const [a, b] = side < 0 ? [-reach, -from] : [from, reach];
      bars(kit, a, b, step, tall);
      for (let x = from + bay; x < reach; x += bay) {
        kit.box('solid', IRON, [side * x, 0, 0], [0.13, tall + 0.1, 0.13]);
        kit.ball('solid', 0xc79a45, [side * x, tall + 0.22, 0], [0.12, 0.14, 0.12]);
      }
    });
    for (let i = 0; i <= 9; i++) {
      const turn = (i / 9) * 1.15;
      const [bx, bz] = [side * (GAP - 0.2 - Math.sin(turn) * 0.62), z - 0.25 - (1 - Math.cos(turn)) * 1.5];
      kit.rod('solid', IRON, [bx, 0, bz], [bx, 1.72, bz], 0.026);
      kit.shape(CONE, 'solid', 0xc79a45, [bx, 1.72, bz], [0.045, 0.17, 0.045]);
      if (i === 0) continue;
      const before = ((i - 1) / 9) * 1.15;
      const [px, pz] = [side * (GAP - 0.2 - Math.sin(before) * 0.62), z - 0.25 - (1 - Math.cos(before)) * 1.5];
      for (const y of [0.18, 1.2, 1.55]) kit.rod('solid', IRON, [px, y, pz], [bx, y, bz], 0.032);
    }
  }
}
