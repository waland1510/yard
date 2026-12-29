import * as THREE from 'three';
import type { Steps } from '../in-turns';
import { modelled } from '../modelled';
import { type Cast, clay, type Field, sculpt, sculptAhead } from '../sculpture';
import { AGED, CLAW, IVORY, Skeleton } from '../stagecraft/natural-history-museum-bones';
import type { Point } from '../street-kit';

const lerp = THREE.MathUtils.lerp;

const cranium = clay(
  [
    { at: [0, 0.2, -0.1], size: [0.56, 0.5, 0.66] },
    { from: [0, 0.16, 0.4], to: [0, -0.04, 2.3], thick: [0.36, 0.2] },
    { at: [0, 0.1, 2.34], size: [0.27, 0.22, 0.26] },
    ...[-1, 1].flatMap((side) => [
      { from: [side * 0.46, 0.5, 0.02], to: [side * 0.27, 0.36, 1.15], thick: [0.17, 0.09] } as const,
      { from: [side * 0.42, -0.14, 0.2], to: [side * 0.17, -0.2, 2.25], thick: [0.15, 0.11] } as const,
      { from: [side * 0.56, 0.05, -0.2], to: [side * 0.44, -0.2, 0.95], thick: [0.12, 0.1] } as const,
    ]),
  ],
  0.16
);
const skullField: Field = (x, y, z) => {
  const away = Math.abs(x);
  const socket = 0.29 - Math.hypot(away - 0.5, y - 0.2, (z - 0.7) * 0.85);
  const temple = 0.24 - Math.hypot(away - 0.62, y - 0.2, z + 0.02);
  const nostril = 0.1 - Math.hypot(away - 0.19, y - 0.15, (z - 2.38) * 0.6);
  return Math.max(cranium(x, y, z), socket, temple, nostril);
};
const jawField = clay(
  [-1, 1].flatMap((side) => [
    { from: [side * 0.46, 0.02, 0], to: [side * 0.2, -0.16, 2.05], thick: [0.13, 0.1] } as const,
    { from: [side * 0.2, -0.16, 2.02], to: [0, -0.17, 2.16], thick: [0.1, 0.12] } as const,
    { from: [side * 0.5, 0.2, -0.1], to: [side * 0.44, -0.06, 0.4], thick: [0.09, 0.12] } as const,
  ]),
  0.1
);

const [PALE, DUST] = [new THREE.Color(IVORY), new THREE.Color(0x8a6a40)];

const skullCast = (fine: boolean): Cast => ({
  low: [-0.95, -0.55, -0.95],
  high: [0.95, 0.95, 2.75],
  cell: fine ? 0.055 : 0.11,
  colour: PALE,
  patina: DUST,
});
const jawCast = (fine: boolean): Cast => ({
  low: [-0.75, -0.45, -0.35],
  high: [0.75, 0.45, 2.45],
  cell: fine ? 0.055 : 0.1,
  colour: PALE,
  patina: DUST,
});

export function* headAhead(fine: boolean): Steps<void> {
  yield* sculptAhead(skullField, skullCast(fine));
  yield* sculptAhead(jawField, jawCast(fine));
}

export const headShape = (fine: boolean) =>
  modelled((kit) => {
    const skull = sculpt(skullField, skullCast(fine));
    kit.shape(skull, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    skull.dispose();
    const skeleton = new Skeleton(kit, fine, IVORY, AGED);
    for (const side of [-1, 1]) {
      skeleton.curved(
        [
          [side * 0.36, 0.5, -0.3],
          [side * 0.62, 0.95, -0.95],
          [side * 0.92, 1.12, -1.75],
          [side * 0.98, 1.6, -2.5],
        ],
        (s) => 0.17 * (1 - s) + 0.004,
        CLAW
      );
      skeleton.curved(
        [
          [side * 0.58, 0.1, -0.35],
          [side * 0.95, 0.08, -0.85],
          [side * 1.18, 0.34, -1.4],
        ],
        (s) => 0.1 * (1 - s) + 0.004,
        CLAW
      );
      skeleton.spike([side * 0.42, 0.55, 0.5], [side * 0.6, 0.95, 0.2], 0.09, AGED);
      const teeth = 10;
      for (let i = 0; i < teeth; i++) {
        const t = i / (teeth - 1);
        const long = i === 8 ? 0.42 : 0.16 + ((i * 5) % 3) * 0.05;
        const at: Point = [side * lerp(0.42, 0.13, t), -0.24, lerp(0.75, 2.36, t)];
        skeleton.spike(at, [at[0], at[1] - long, at[2] + 0.03], 0.055, 0xfff6de);
      }
    }
    skeleton.spike([0, 0.24, 2.2], [0, 0.72, 2.12], 0.11, CLAW);
  });

export const jawShape = (fine: boolean) =>
  modelled((kit) => {
    const jaw = sculpt(jawField, jawCast(fine));
    kit.shape(jaw, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    jaw.dispose();
    const skeleton = new Skeleton(kit, fine, IVORY, AGED);
    for (const side of [-1, 1])
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const at: Point = [side * lerp(0.36, 0.13, t), lerp(-0.02, -0.08, t), lerp(0.7, 2.08, t)];
        skeleton.spike(at, [at[0], at[1] + (i === 6 ? 0.36 : 0.17), at[2]], 0.05, 0xfff6de);
      }
  });
