import * as THREE from 'three';
import type { UvRect } from '../mesh-batch';
import { mount, type ShowKit, showPaints, showpiece } from '../panem-vehicles';
import { type Joint, limb } from '../stagecraft/bank-limb';
import type { Point, StreetKit } from '../street-kit';
import { rocco } from './rocco';

const SIDES = [-1, 1] as const;
const RED = 0xb3262a;
const CREAM = 0xf3e6c6;
const DARK = 0x191c20;
const STEEL = 0x7d868d;
const CHROME = 0xc8cdd0;
const GOLD = 0xd9a441;
const HORN = 0xf2ead6;
const TREAD = 0x2a2e33;
const TYRE = 0.3;

const SALOON = { middle: -0.55, half: 0.65, sill: 2.02, tall: 0.56, wide: 0.6, apart: 0.74 } as const;
const BROW = { x: 2.98, y: 2.76, wide: 1.02 } as const;
const windows = [-1.5, -0.5, 0.5, 1.5].map((at) => SALOON.middle + at * SALOON.apart);

function muscle(kit: ShowKit, finish: 'lacquer' | 'metal' | 'satin', colour: number, joints: readonly Joint[]) {
  kit.put(finish, colour, limb(joints, kit.fine ? { sides: 12 } : { sides: 6, steps: joints.length * 2 }));
}

function flesh(kit: ShowKit, at: Point, size: Point) {
  kit.put('lacquer', RED, new THREE.SphereGeometry(1, kit.fine ? 26 : 9, kit.fine ? 18 : 6), at, undefined, size);
}

function wheel(kit: ShowKit, [x, y, z]: Point, radius: number, thick: number) {
  const around = kit.fine ? 26 : 9;
  const lying: Point = [Math.PI / 2, 0, 0];
  kit.put('satin', DARK, new THREE.CylinderGeometry(radius, radius, thick, around), [x, y, z], lying);
  const disc = new THREE.CylinderGeometry(radius * 0.7, radius * 0.7, thick + 0.03, around);
  kit.put('metal', CHROME, disc, [x, y, z], lying);
  if (!kit.fine) return;
  const hub = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, thick + 0.08, 12);
  kit.put('metal', GOLD, hub, [x, y, z], lying);
  for (const side of SIDES) kit.hoop('satin', TREAD, radius * 0.93, radius * 0.075, [x, y, z + side * (thick / 2)]);
}

function fork(kit: ShowKit, [x, y, z]: Point, radius: number, thick: number) {
  const reach = radius + 0.1;
  for (const side of SIDES)
    kit.box('metal', STEEL, [0.13, reach, 0.035], [x, y + reach / 2, z + side * (thick / 2 + 0.05)], undefined, 0.012);
  kit.box('metal', STEEL, [0.17, 0.06, thick + 0.135], [x, y + reach, z], undefined, 0.02);
}

function carriage(kit: ShowKit) {
  const { middle, half, sill, tall, wide } = SALOON;
  kit.box('satin', DARK, [2.7, 0.24, 0.96], [middle, 1.06, 0], undefined, 0.05);
  kit.box('lacquer', RED, [3.36, 0.84, 1.38], [middle, 1.52, 0], undefined, 0.12);
  kit.box('metal', CHROME, [3.3, 0.045, 1.42], [middle, 1.93, 0], undefined, 0.015);
  kit.box('lacquer', CREAM, [3.24, 0.78, half * 2], [middle, 2.32, 0], undefined, 0.09);
  kit.box('lacquer', RED, [3.36, 0.17, 1.44], [middle, 2.75, 0], undefined, 0.075);
  kit.box('satin', 0x8d8a82, [2.6, 0.15, 0.84], [middle - 0.05, 2.89, 0], undefined, 0.05);
  for (const side of SIDES) {
    for (const x of windows)
      kit.box('satin', DARK, [wide + 0.08, tall + 0.08, 0.05], [x, sill + tall / 2, side * half], undefined, 0.012);
    kit.box('metal', GOLD, [2.9, 0.05, 0.03], [middle, 1.62, side * 0.69], undefined, 0.01);
  }
  flesh(kit, [-1.96, 1.7, 0], [0.6, 0.66, 0.74]);
  for (const side of SIDES) kit.ball('glow', 0xff6a4a, [-2.47, 1.92, side * 0.3], [0.07, 0.09, 0.09]);
}

function shoulders(kit: ShowKit) {
  flesh(kit, [1.24, 2.06, 0], [0.86, 0.98, 0.84]);
  flesh(kit, [1.14, 2.72, 0], [0.74, 0.5, 0.6]);
  for (const side of SIDES) {
    flesh(kit, [1.36, 1.72, side * 0.6], [0.52, 0.66, 0.36]);
    flesh(kit, [-1.7, 1.58, side * 0.5], [0.54, 0.62, 0.36]);
  }
  muscle(kit, 'lacquer', RED, [
    [1.5, 2.36, 0, 0.66],
    [2.05, 2.36, 0, 0.6],
    [2.5, 2.26, 0, 0.46],
  ]);
}

function legs(kit: ShowKit) {
  const top = TYRE * 2 + 0.06;
  for (const side of SIDES)
    for (const joints of [
      [
        [1.42, 1.5, 0.52, 0.3],
        [1.56, 1.08, 0.56, 0.18],
        [1.44, top, 0.56, 0.1],
      ],
      [
        [-1.72, 1.5, 0.5, 0.36],
        [-1.46, 1.08, 0.56, 0.2],
        [-1.74, top, 0.56, 0.1],
      ],
    ] as const) {
      const [hip, knee, foot] = joints.map(([x, y, z, r]): Joint => [x, y, z * side, r]);
      muscle(kit, 'metal', STEEL, [hip, knee, foot]);
      kit.ball('metal', GOLD, [knee[0], knee[1], knee[2]], knee[3] * 1.12);
      const axle: Point = [foot[0], TYRE, foot[2]];
      wheel(kit, axle, TYRE, 0.22);
      fork(kit, axle, TYRE, 0.22);
    }
}

function head(kit: ShowKit) {
  const nod: Point = [0, 0, -0.16];
  kit.box('lacquer', RED, [0.82, 0.86, 0.9], [2.74, 2.18, 0], nod, 0.18);
  kit.box('lacquer', CREAM, [0.56, 0.5, 0.74], [3.16, 1.84, 0], nod, 0.16);
  kit.box('satin', 0x3a2a24, [0.03, 0.035, 0.44], [3.41, 1.66, 0], nod, 0.01);
  kit.box('satin', DARK, [0.34, 0.36, BROW.wide], [BROW.x - 0.17, BROW.y, 0], undefined, 0.04);
  kit.hoop('metal', GOLD, 0.13, 0.026, [3.46, 1.62, 0], [0, Math.PI / 2, 0]);
  for (const side of SIDES) {
    kit.ball('satin', 0x3a2a24, [3.41, 1.86, side * 0.17], [0.05, 0.075, 0.06]);
    kit.ball('glow', 0xffffff, [3.12, 2.32, side * 0.27], [0.07, 0.13, 0.13]);
    kit.hoop('metal', CHROME, 0.135, 0.026, [3.13, 2.32, side * 0.27], [0, Math.PI / 2, 0]);
    kit.ball('lacquer', RED, [2.62, 2.44, side * 0.62], [0.09, 0.12, 0.26]);
    muscle(kit, 'lacquer', HORN, [
      [2.66, 2.66, side * 0.3, 0.15],
      [2.68, 2.74, side * 0.78, 0.14],
      [2.8, 3, side * 1.12, 0.11],
      [3.1, 3.32, side * 1.16, 0.06],
      [3.34, 3.46, side * 1.04, 0.006],
    ]);
    kit.hoop('metal', GOLD, 0.15, 0.03, [2.67, 2.71, side * 0.56]);
  }
}

function tail(kit: ShowKit) {
  muscle(kit, 'satin', DARK, [
    [-2.1, 2.72, 0, 0.07],
    [-2.7, 3.3, 0.06, 0.055],
    [-3.2, 3.62, 0.16, 0.045],
    [-3.5, 3.5, 0.24, 0.04],
  ]);
  kit.box('satin', DARK, [0.4, 0.16, 0.3], [-2.08, 2.78, 0], undefined, 0.04);
  wheel(kit, [-3.58, 3.4, 0.25], 0.15, 0.09);
}

function bull(kit: ShowKit) {
  carriage(kit);
  shoulders(kit);
  legs(kit);
  head(kit);
  tail(kit);
}

function broker(kit: StreetKit, at: Point, yaw: number) {
  rocco(kit, at, { size: 1.55, yaw });
  kit.at(...at, yaw, () => {
    kit.slab('solid', 0xffffff, [0, 0.76, 0.24], [0.3, 0.1, 0.1], [0.3, 0, 0]);
    kit.slab('solid', 0x2f6fc4, [0, 0.72, 0.31], [0.11, 0.1, 0.06]);
    kit.slab('solid', 0x2f6fc4, [0, 0.46, 0.36], [0.15, 0.46, 0.04], [-0.12, 0, 0]);
    kit.box('solid', 0x4a3424, [0.52, 0, 0.1], [0.16, 0.36, 0.5]);
    kit.box('solid', 0xc9a24a, [0.52, 0.36, 0.1], [0.05, 0.05, 0.16]);
  });
}

interface Pictures {
  blind: UvRect;
  riders: readonly UvRect[];
}

/** Looks towards +x. */
export function streetcarBull(
  kit: StreetKit,
  group: THREE.Group,
  [x, y, z]: Point,
  yaw: number,
  { blind, riders }: Pictures
) {
  const beast = new THREE.Group();
  beast.name = 'streetcar-bull';
  mount(beast, showpiece('streetcar-bull', kit.fine, bull), showPaints(0xffe2ac, 1.7, 0.7));
  beast.position.set(x, y, z);
  beast.rotation.y = yaw;
  group.add(beast);
  const { half, sill, tall, wide } = SALOON;
  kit.at(x, y, z, yaw, () => {
    for (const [turn, way] of [
      [0, 1],
      [Math.PI, -1],
    ])
      kit.at(0, 0, 0, turn, () => {
        windows.forEach((at, i) => {
          kit.pane(riders[i % riders.length], at * way, sill, half + 0.028, wide, tall);
        });
      });
    kit.at(BROW.x, 0, 0, Math.PI / 2, () => kit.pane(blind, 0, BROW.y - 0.15, 0.006, BROW.wide - 0.08, 0.3));
    broker(kit, [-0.6, 2.96, 0], 0.5);
  });
}
