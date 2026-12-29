import * as THREE from 'three';
import { HEART } from '../confections';
import type { Steps } from '../in-turns';
import { modelled } from '../modelled';
import { type Cast, clay, type Field, sculpt, sculptAhead } from '../sculpture';
import { Skeleton } from '../stagecraft/natural-history-museum-bones';
import type { Point } from '../street-kit';
import { bow } from './ribbon-bow';

const SUGAR = 0xfff0f4;
const BLUSH = 0xff9ccb;
const POLISH = 0xff2f8e;

const cranium = clay(
  [
    { at: [0, 0.3, -0.12], size: [0.5, 0.48, 0.6] },
    { from: [0, 0.26, 0.35], to: [0, 0.1, 1.86], thick: [0.42, 0.3] },
    { from: [0, -0.04, 0.35], to: [0, -0.05, 1.8], thick: [0.36, 0.27] },
    ...[-1, 1].flatMap((side) => [
      { from: [side * 0.42, 0.62, 0.05], to: [side * 0.26, 0.5, 0.95], thick: [0.13, 0.08] } as const,
      { from: [side * 0.52, 0, -0.25], to: [side * 0.4, -0.18, 1.1], thick: [0.12, 0.1] } as const,
    ]),
  ],
  0.14
);
const skullField: Field = (x, y, z) => {
  const away = Math.abs(x);
  const orbit = 0.23 - Math.hypot(away - 0.5, y - 0.32, z - 0.36);
  const window = 0.23 - Math.hypot(away - 0.45, y - 0.12, (z - 1.02) * 0.8);
  const nostril = 0.1 - Math.hypot(away - 0.2, y - 0.3, (z - 1.92) * 0.7);
  return Math.max(cranium(x, y, z), orbit, window, nostril);
};
const jawField = clay(
  [-1, 1].flatMap((side) => [
    { from: [side * 0.42, 0, 0], to: [side * 0.19, -0.12, 1.7], thick: [0.18, 0.13] } as const,
    { from: [side * 0.19, -0.12, 1.68], to: [0, -0.12, 1.78], thick: [0.13, 0.13] } as const,
  ]),
  0.1
);
const [PALE, ROSY] = [new THREE.Color(SUGAR), new THREE.Color(0xff8fc2)];

const skullCast = (fine: boolean): Cast => ({
  low: [-0.85, -0.5, -0.9],
  high: [0.85, 1, 2.35],
  cell: fine ? 0.055 : 0.11,
  colour: PALE,
  patina: ROSY,
});
const jawCast = (fine: boolean): Cast => ({
  low: [-0.75, -0.45, -0.35],
  high: [0.75, 0.35, 2.1],
  cell: fine ? 0.055 : 0.1,
  colour: PALE,
  patina: ROSY,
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
    const skeleton = new Skeleton(kit, fine, SUGAR, BLUSH);
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const at: Point = [side * THREE.MathUtils.lerp(0.38, 0.14, t), -0.24, THREE.MathUtils.lerp(0.5, 1.96, t)];
        skeleton.spike(at, [at[0], at[1] - 0.2 - ((i * 5) % 3) * 0.06, at[2]], 0.06, 0xffffff);
      }
    kit.within(new THREE.Matrix4().makeRotationZ(-0.2).setPosition(0.12, 1.2, -0.1), () => {
      kit.layers.set('trim', kit.layer('solid'));
      bow(kit, [0, 0, 0], 1.75, POLISH);
    });
  });

export const jawShape = (fine: boolean) =>
  modelled((kit) => {
    const jaw = sculpt(jawField, jawCast(fine));
    kit.shape(jaw, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    jaw.dispose();
    const skeleton = new Skeleton(kit, fine, SUGAR, BLUSH);
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const at: Point = [
          side * THREE.MathUtils.lerp(0.35, 0.13, t),
          0.02 - t * 0.06,
          THREE.MathUtils.lerp(0.5, 1.72, t),
        ];
        skeleton.spike(at, [at[0], at[1] + 0.2, at[2]], 0.05, 0xffffff);
      }
  });

export const glassesShape = () =>
  modelled((kit) => {
    for (const side of [-1, 1]) {
      kit.shape(HEART, 'solid', POLISH, [side * 0.4, -0.46, 0], [0.98, 0.98, 0.5]);
      kit.shape(HEART, 'solid', 0x4a1238, [side * 0.4, -0.37, 0.06], [0.76, 0.76, 0.4]);
      kit.slab('solid', 0xffd3e8, [side * 0.4 - 0.16, 0.13, 0.125], [0.07, 0.2, 0.01], [0, 0, -0.6]);
      kit.rod('solid', POLISH, [side * 0.8, 0.2, 0], [side * 0.62, 0.12, -1.15], 0.045);
    }
    kit.slab('solid', POLISH, [0, 0.18, 0], [0.24, 0.09, 0.1]);
  });
