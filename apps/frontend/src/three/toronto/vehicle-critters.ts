import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';

const FUR = 0x7c7a78;
const MASK = 0x1d1b1d;
const PALE = 0xe7e2da;

/** Leans over an edge at the origin with both paws on it. Faces +z. */
export function leaningRaccoon(kit: ShowKit) {
  kit.ball('satin', FUR, [0, 0.12, -0.14], [0.17, 0.2, 0.15]);
  kit.ball('satin', FUR, [0, 0.3, 0.02], [0.18, 0.15, 0.15]);
  kit.ball('satin', MASK, [0, 0.305, 0.1], [0.155, 0.05, 0.085]);
  kit.ball('satin', PALE, [0, 0.25, 0.155], [0.062, 0.052, 0.075]);
  kit.ball('satin', MASK, [0, 0.266, 0.226], 0.022);
  for (const side of [-1, 1]) {
    kit.ball('satin', MASK, [side * 0.125, 0.43, 0], [0.05, 0.062, 0.028]);
    kit.ball('lacquer', PALE, [side * 0.072, 0.315, 0.172], [0.022, 0.022, 0.014]);
    kit.ball('satin', MASK, [side * 0.16, 0.03, 0.05], [0.055, 0.035, 0.06]);
  }
  for (let i = 0; i < 5; i++)
    kit.ball(
      'satin',
      i % 2 ? MASK : FUR,
      [0.2 + i * 0.075, 0.1 - i * i * 0.012, -0.12 + i * 0.035],
      [0.055, 0.07 - i * 0.006, 0.07 - i * 0.006]
    );
}

const COAT = 0x7a6650;
const BREAST = 0xcfc2ab;
const BLACK = 0x17181b;

/** Stands on the origin, facing +z. */
export function sternGoose(kit: ShowKit) {
  const { fine } = kit;
  for (const side of [-1, 1]) {
    kit.rod('satin', BLACK, [side * 0.05, 0, 0.02], [side * 0.05, 0.2, 0], 0.014);
    kit.ball('satin', BLACK, [side * 0.05, 0.008, 0.05], [0.04, 0.012, 0.06]);
    kit.ball('satin', 0x5d4c3b, [side * 0.12, 0.34, -0.07], [0.04, 0.1, 0.24]);
  }
  kit.ball('satin', COAT, [0, 0.32, -0.04], [0.14, 0.15, 0.26]);
  kit.ball('satin', BREAST, [0, 0.31, 0.12], [0.115, 0.13, 0.12]);
  kit.ball('satin', 0xf4f0e6, [0, 0.29, -0.25], [0.08, 0.06, 0.08]);
  kit.ball('satin', BLACK, [0, 0.35, -0.33], [0.06, 0.03, 0.08]);
  kit.tube(
    'satin',
    BLACK,
    [
      [0, 0.38, 0.14],
      [0, 0.52, 0.21],
      [0, 0.68, 0.19],
      [0, 0.8, 0.2],
    ],
    fine ? 0.045 : 0.05
  );
  kit.ball('satin', BLACK, [0, 0.83, 0.225], [0.055, 0.055, 0.08]);
  for (const side of [-1, 1]) kit.ball('satin', 0xf4f0e6, [side * 0.034, 0.815, 0.205], [0.028, 0.036, 0.034]);
  kit.rod('satin', BLACK, [0, 0.825, 0.28], [0, 0.812, 0.37], 0.024, 0.01);
}

/**
 * A raccoon seen from behind, in parts that move: it looks away down -z. The head turns about its neck and the arm about
 * its shoulder, each of them at its own origin.
 */
export function passenger() {
  return {
    body: (kit: ShowKit) => {
      kit.ball('satin', FUR, [0, 0.08, 0], [0.13, 0.17, 0.11]);
      kit.ball('satin', FUR, [0, 0.19, -0.01], [0.09, 0.08, 0.08]);
      const tail = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.03, 0.09),
        new THREE.Vector3(-0.05, 0.2, 0.17),
        new THREE.Vector3(-0.09, 0.23, 0.26),
        new THREE.Vector3(-0.11, 0.1, 0.31),
        new THREE.Vector3(-0.1, -0.03, 0.31),
      ]);
      tail.getSpacedPoints(17).forEach(({ x, y, z }, i) => {
        kit.ball('satin', i % 4 < 2 ? FUR : MASK, [x, y, z], 0.043 - Math.max(0, i - 13) * 0.005);
      });
    },
    head: (kit: ShowKit) => {
      kit.ball('satin', FUR, [0, 0.05, -0.02], [0.115, 0.095, 0.1]);
      kit.ball('satin', MASK, [0, 0.055, -0.07], [0.1, 0.034, 0.055]);
      kit.ball('satin', PALE, [0, 0.022, -0.105], [0.042, 0.034, 0.05]);
      kit.ball('satin', MASK, [0, 0.03, -0.152], 0.014);
      for (const side of [-1, 1]) {
        kit.ball('satin', FUR, [side * 0.08, 0.135, -0.005], [0.036, 0.044, 0.022]);
        kit.ball('satin', MASK, [side * 0.08, 0.133, 0.006], [0.024, 0.03, 0.016]);
        kit.ball('lacquer', PALE, [side * 0.046, 0.062, -0.117], [0.013, 0.013, 0.009]);
      }
    },
    arm: (kit: ShowKit) => {
      kit.rod('satin', FUR, [0, 0, 0], [0.02, -0.05, -0.12], 0.032, 0.026);
      kit.ball('satin', MASK, [0.022, -0.055, -0.14], [0.026, 0.02, 0.032]);
      for (let i = -1; i <= 1; i++)
        kit.rod('satin', MASK, [0.022 + i * 0.012, -0.055, -0.15], [0.022 + i * 0.02, -0.062, -0.19], 0.008, 0.005);
    },
  };
}
