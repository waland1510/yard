import * as THREE from 'three';
import { peg, WHOLE } from '../court-kit';
import { BALL } from '../goods-shapes';
import type { UvRect } from '../mesh-batch';
import { bracket, type PubSign, REACH, sawn, straps } from '../pub-signs';
import { canoe } from './canoe';
import { hungBin } from './kerb-finds';

export const latchedBin =
  (label: UvRect): PubSign =>
  (kit, y) => {
    bracket(kit, y, { wide: 0.9 });
    straps(kit, y, REACH, [
      [-0.34, 0.5],
      [0.34, 0.5],
    ]);
    const tipped = new THREE.Matrix4().makeRotationX(0.36).setPosition(0, y - 1.62, REACH - 0.34);
    kit.within(tipped, () => hungBin(kit, label, [0, 0, 0], 1.46));
  };

const BLADE = [
  [-0.03, 0.2],
  [-0.075, 0.12],
  [-0.1, -0.08],
  [-0.08, -0.26],
  [0, -0.32],
  [0.08, -0.26],
  [0.1, -0.08],
  [0.075, 0.12],
  [0.03, 0.2],
] as const;
const OVER = new THREE.Matrix4().makeRotationX(Math.PI).scale(new THREE.Vector3(0.35, 0.78, 0.64));
const LYING = new THREE.Matrix4()
  .makeRotationZ(-1.5)
  .setPosition(-0.16, -0.48, 0)
  .scale(new THREE.Vector3(1.3, 1.3, 1.3));

export const upsetCanoe: PubSign = (kit, y) => {
  bracket(kit, y, { wide: 1.3 });
  straps(kit, y, REACH, [
    [-0.52, 0.5],
    [0.52, 0.5],
  ]);
  kit.at(0, y - 0.32, REACH, 0, () => {
    kit.within(OVER, () => canoe(kit, 0xc8372f));
    if (!kit.fine) return;
    for (const [x, drop] of [
      [-0.38, 0.48],
      [0.42, 0.42],
    ])
      peg(kit, 'solid', 0x2a2628, [x, -0.26, 0], [x, -drop, 0], 0.007);
    kit.within(LYING, () => {
      peg(kit, 'solid', 0xb98a4c, [0, 0.1, 0], [0, 0.62, 0], 0.017);
      kit.shape(BALL, 'solid', 0xb98a4c, [0, 0.63, 0], [0.032, 0.028, 0.032]);
      kit.shape(sawn('canoe paddle', BLADE, 0.03), 'solid', 0xf2b632, [0, 0, 0], WHOLE);
    });
  });
};
