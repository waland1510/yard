import type { UvRect } from '../mesh-batch';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { CAR_RED, CREAM, DARK, raccoon, STEEL } from './pieces';

const SIDES = [-1, 1] as const;
const BRONZE = 0x8a6a42;
const RED = tinted(CAR_RED, 1.25);

const chain = (kit: StreetKit, tone: number, joints: readonly (readonly [...Point, number])[]) =>
  joints.slice(1).forEach(([x, y, z, r], i) => {
    const [px, py, pz] = joints[i];
    kit.rod('solid', tone, [px, py, pz], [x, y, z], r);
  });

function wheel(kit: StreetKit, [x, y, z]: Point, radius: number) {
  kit.rod('solid', DARK, [x, y, z - 0.1], [x, y, z + 0.1], radius);
  for (const side of SIDES) {
    kit.at(x, y, z + side * 0.1, side > 0 ? 0 : Math.PI, () => {
      kit.rod('solid', STEEL, [0, 0, 0], [0, 0, 0.03], radius * 0.7);
      kit.ball('solid', BRONZE, [0, 0, 0.02], [radius * 0.36, radius * 0.36, 0.06]);
    });
  }
}

function broker(kit: StreetKit, at: Point, yaw: number) {
  raccoon(kit, at, { size: 1.55, yaw });
  kit.at(...at, yaw, () => {
    kit.slab('solid', 0xffffff, [0, 0.76, 0.24], [0.3, 0.1, 0.1], [0.3, 0, 0]);
    kit.slab('solid', 0x2f6fc4, [0, 0.72, 0.31], [0.11, 0.1, 0.06]);
    kit.slab('solid', 0x2f6fc4, [0, 0.46, 0.36], [0.15, 0.46, 0.04], [-0.12, 0, 0]);
    kit.box('solid', 0x4a3424, [0.52, 0, 0.1], [0.16, 0.36, 0.5]);
  });
}

/** Looks towards +x. */
export function streetcarBull(kit: StreetKit, [x, y, z]: Point, yaw: number, blind: UvRect) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', RED, [-0.3, 1.15, 0], [3.5, 0.85, 1.36]);
    kit.box('solid', CREAM, [-0.3, 2, 0], [3.4, 0.72, 1.3]);
    kit.box('solid', RED, [-0.3, 2.72, 0], [3.5, 0.22, 1.36], 0x8f8a80);
    kit.box('solid', RED, [1.25, 1, 0], [1.1, 2.3, 1.56], tinted(CAR_RED, 0.9));
    for (const side of SIDES) {
      for (let i = 0; i < 4; i++)
        kit.slab('glow', lit(0xffe2ac, 1), [-1.72 + i * 0.68, 2.36, side * 0.655], [0.52, 0.46, 0.02]);
      kit.slab('solid', CREAM, [-0.3, 1.58, side * 0.69], [3.4, 0.08, 0.02]);
      for (const [lx, lean] of [
        [-1.6, -0.24],
        [1.2, 0.2],
      ]) {
        chain(kit, 0x5d6770, [
          [lx, 1.4, side * 0.5, 0.2],
          [lx + lean, 0.74, side * 0.54, 0.17],
          [lx - lean * 0.4, 0.26, side * 0.54, 0.13],
        ]);
        wheel(kit, [lx - lean * 0.4, 0.28, side * 0.54], 0.28);
      }
      chain(kit, 0xeef1f2, [
        [2.42, 2.62, side * 0.36, 0.13],
        [2.5, 2.74, side * 0.86, 0.13],
        [2.78, 3.12, side * 1.08, 0.1],
        [3.1, 3.4, side * 0.94, 0.055],
      ]);
      kit.slab('solid', RED, [2.12, 2.4, side * 0.64], [0.22, 0.14, 0.34], [side * 0.3, 0, 0]);
    }
    kit.rod('solid', 0x5d6770, [1.5, 2.2, 0], [2.4, 2.1, 0], 0.5);
    kit.box('solid', RED, [2.4, 1.72, 0], [0.86, 0.98, 0.94]);
    kit.box('solid', CREAM, [2.84, 1.5, 0], [0.5, 0.56, 0.78]);
    kit.at(2.835, 2.32, 0, Math.PI / 2, () => kit.pane(blind, 0, 0, 0.012, 0.9, 0.3));
    for (const side of SIDES) {
      kit.ball('glow', lit(0xfff0cc, 2.2), [2.84, 2.19, side * 0.3], [0.09, 0.13, 0.13]);
      kit.ball('solid', DARK, [3.1, 1.86, side * 0.18], [0.04, 0.07, 0.07]);
    }
    kit.at(3.1, 1.62, 0, Math.PI / 2, () => kit.rod('solid', BRONZE, [-0.16, 0, 0.03], [0.16, 0, 0.03], 0.04));
    chain(kit, DARK, [
      [-2, 2.7, 0, 0.05],
      [-2.9, 3.6, 0.1, 0.05],
      [-3.3, 3.5, 0.2, 0.05],
    ]);
    wheel(kit, [-3.36, 3.44, 0.2], 0.16);
    broker(kit, [-0.5, 2.94, 0], 0.5);
  });
}
