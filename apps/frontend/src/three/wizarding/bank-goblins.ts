import * as THREE from 'three';
import { CONE, DISC, DRUM, FINE_RING } from '../front-shapes';
import { type Joint, limb } from '../stagecraft/bank-limb';
import type { Layer, Point, Shade, StreetKit } from '../street-kit';

const HAT = 0x17141c;
const SKIN = 0xa98a6a;
const [LIVERY, GILT, SHIRT, BOOT] = [0x561221, 0xc8923a, 0xd8cdb8, 0x1c1a22];

export interface GoblinPose {
  at: Point;
  yaw?: number;
  size?: number;
  coat?: Shade;
  /** Where the hands are, his right one first. */
  hands: readonly [Point, Point];
  nod?: number;
  glance?: number;
}

/** A metre tall, in a tailcoat. */
export function goblin(
  kit: StreetKit,
  layer: Layer,
  { at, yaw = 0, size = 1, coat = LIVERY, hands, nod = 0.1, glance = 0 }: GoblinPose
) {
  const [sides, grain] = kit.fine ? [8, 3] : [5, 2];
  const part = (joints: readonly Joint[], colour: Shade, squash = 1) => {
    const made = limb(joints, { sides, steps: joints.length * grain });
    kit.shape(made, layer, colour, [0, 0, 0], [1, 1, squash]);
    made.dispose();
  };
  const place = new THREE.Matrix4()
    .makeRotationY(yaw)
    .scale(new THREE.Vector3(size, size, size))
    .setPosition(...at);
  kit.within(place, () => {
    for (const side of [-1, 1]) {
      part(
        [
          [side * 0.09, 0.42, 0, 0.075],
          [side * 0.11, 0.2, 0.03, 0.055],
          [side * 0.11, 0.05, 0, 0.05],
        ],
        0x2c2836
      );
      kit.ball(layer, BOOT, [side * 0.12, 0.045, 0.07], [0.06, 0.05, 0.13]);
      const hand = hands[side < 0 ? 0 : 1];
      const elbow: Joint = [
        (side * 0.24 + hand[0]) / 2 + side * 0.07,
        (0.68 + hand[1]) / 2 - 0.07,
        hand[2] / 2 - 0.05,
        0.05,
      ];
      part([[side * 0.15, 0.72, 0, 0.07], elbow, [...hand, 0.045]], coat);
      kit.ball(layer, SKIN, hand, [0.055, 0.06, 0.055]);
      kit.shape(CONE, layer, coat, [side * 0.09, 0.5, -0.13], [0.09, -0.36, 0.04], [0.12, 0, side * 0.08]);
    }
    part(
      [
        [0, 0.38, 0, 0.13],
        [0, 0.5, 0.02, 0.19],
        [0, 0.64, 0, 0.165],
        [0, 0.77, 0, 0.11],
        [0, 0.82, 0, 0.05],
      ],
      coat,
      0.86
    );
    kit.ball(layer, SHIRT, [0, 0.66, 0.1], [0.075, 0.13, 0.06]);
    for (const y of [0.5, 0.58]) kit.ball(layer, GILT, [0.05, y, 0.165], [0.018, 0.018, 0.018]);
    const head = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(nod, glance, 0, 'YXZ'))
      .setPosition(0, 0.93, 0.03);
    kit.within(head, () => {
      kit.shape(DISC, layer, HAT, [0, 0.165, -0.01], [0.23, 0.23, 1], [-Math.PI / 2, 0, 0]);
      kit.shape(DRUM, layer, HAT, [0, 0.15, -0.01], [0.225, 0.015, 0.225]);
      kit.shape(DRUM, layer, HAT, [0, 0.165, -0.01], [0.135, 0.27, 0.135]);
      kit.shape(DRUM, layer, coat, [0, 0.17, -0.01], [0.14, 0.05, 0.14]);
      kit.shape(DISC, layer, HAT, [0, 0.435, -0.01], [0.135, 0.135, 1], [-Math.PI / 2, 0, 0]);
      kit.ball(layer, SKIN, [0, 0.06, 0], [0.155, 0.16, 0.165]);
      kit.ball(layer, SKIN, [0, -0.04, 0.07], [0.1, 0.08, 0.09]);
      kit.shape(CONE, layer, SKIN, [0, 0.04, 0.12], [0.04, 0.27, 0.045], [2.05, 0, 0]);
      for (const side of [-1, 1]) {
        kit.shape(CONE, layer, SKIN, [side * 0.12, 0.05, 0], [0.055, 0.28, 0.03], [0, 0, side * -0.95]);
        kit.ball(layer, 0xe8e2da, [side * 0.12, 0.13, -0.07], [0.06, 0.07, 0.08]);
        kit.ball(layer, 0x120d12, [side * 0.06, 0.085, 0.145], [0.022, 0.026, 0.02]);
        if (kit.fine) kit.shape(FINE_RING, layer, GILT, [side * 0.06, 0.082, 0.168], [0.042, 0.042, 0.06]);
      }
    });
  });
}

function halberd(kit: StreetKit, [x, y, z]: Point) {
  kit.rod('trim', 0x4a3020, [x, y, z], [x, y + 2.3, z], 0.035);
  kit.shape(CONE, 'trim', 0xc8ccd4, [x, y + 2.3, z], [0.07, 0.42, 0.03]);
  kit.shape(CONE, 'trim', 0xc8ccd4, [x + 0.34, y + 2.12, z], [0.24, 0.34, 0.025], [0, 0, Math.PI / 2]);
  kit.shape(CONE, 'trim', GILT, [x, y + 2.12, z], [0.05, 0.24, 0.025], [0, 0, Math.PI / 2]);
}

function deskAndScales(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0, z, -0.3, () => {
    kit.box('trim', 0x5a3520, [0, 0, 0], [1.5, 1.5, 0.75]);
    kit.box('trim', 0x7a4a2c, [0, 1.5, 0], [1.72, 0.09, 0.95]);
    kit.box('trim', 0x3e2416, [0, 0.2, 0.39], [1.15, 1.1, 0.04]);
    kit.shape(DISC, 'trim', GILT, [0, 0.78, 0.42], [0.24, 0.24, 1]);
    kit.box('trim', SHIRT, [-0.4, 1.59, 0.1], [0.6, 0.07, 0.42]);
    goblin(kit, 'trim', {
      at: [-0.32, 1.02, -0.5],
      size: 1.15,
      coat: 0x23202c,
      hands: [
        [-0.26, 0.56, 0.42],
        [0.42, 0.62, 0.44],
      ],
      nod: 0.42,
      glance: 0.2,
    });
    kit.rod('trim', GILT, [0.45, 1.59, 0.05], [0.45, 2.5, 0.05], 0.035);
    kit.rod('trim', GILT, [0.05, 2.34, 0.05], [0.85, 2.5, 0.05], 0.028);
    for (const [at, top] of [
      [0.05, 2.34],
      [0.85, 2.5],
    ]) {
      for (const out of [-0.13, 0.13]) kit.rod('trim', GILT, [at, top, 0.05], [at + out, top - 0.42, 0.05], 0.01);
      kit.shape(CONE, 'trim', GILT, [at, top - 0.52, 0.05], [0.17, 0.09, 0.17], [0, 0, 0]);
      kit.shape(DRUM, 'trim', 0xf0b83c, [at, top - 0.43, 0.05], [0.12, at < 0.4 ? 0.16 : 0.04, 0.12]);
    }
  });
}

export function goblinStaff(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const at: Point = [side * 2.15, 0.98, -23.1];
    goblin(kit, 'trim', {
      at,
      size: 1.3,
      yaw: side * -0.12,
      hands: [
        [-0.36, 0.62, 0.14],
        [0.24, 0.48, 0.1],
      ],
      glance: side * -0.3,
    });
    halberd(kit, [at[0] - 0.47, at[1], at[2] + 0.2]);
  }
  deskAndScales(kit, 12.4, -23.6);
  if (!kit.fine) return;
  goblin(kit, 'trim', {
    at: [9, 0.02, -20.9],
    size: 1.25,
    yaw: -2.5,
    coat: 0x2f4a3a,
    hands: [
      [-0.2, 0.55, 0.3],
      [0.2, 0.7, 0.34],
    ],
    nod: 0.35,
  });
  kit.within(new THREE.Matrix4().makeRotationY(-2.5).setPosition(9, 0.02, -20.9), () => {
    kit.rod('trim', 0x7a4f2e, [0.45, 1.05, 0.35], [-0.5, 0.42, 0.62], 0.03);
    kit.slab('trim', 0x9aa0aa, [-0.66, 0.32, 0.67], [0.36, 0.05, 0.32], [0, 0, 0.55]);
  });
}
