import * as THREE from 'three';
import { lathed } from '../lathe';
import type { StreetKit } from '../street-kit';

const [GOLD, PEARL] = [0xf2be58, 0xfff2f6];

const CASE = [
  [2.02, 0],
  [2.1, 0.16],
  [2.1, 3.5],
  [1.98, 3.72],
  [1.66, 3.74],
] as const;
const TUBE = [
  [1.66, 3.7],
  [1.66, 3.95],
  [1.78, 4.05],
  [1.78, 4.35],
  [1.66, 4.45],
  [1.62, 6.8],
  [1.72, 6.9],
  [1.72, 7.25],
  [1.58, 7.35],
  [1.34, 7.3],
] as const;
const [STICK, FOOT, SHOULDER, SLANT] = [1.4, 7, 13.6, 1.15];

/** Cut at a slant and rounded by use, as every lipstick is. */
function bullet(sides: number, steps: number) {
  const skin = new THREE.PlaneGeometry(1, 1, sides, steps + 2);
  const { position, uv } = skin.attributes;
  for (let i = 0; i < position.count; i++) {
    const [angle, row] = [uv.getX(i) * Math.PI * 2, Math.round((1 - uv.getY(i)) * (steps + 2))];
    const share = row < 2 ? 1 : Math.cos(((row - 1) / (steps + 1)) * Math.PI * 0.5);
    const dome = row < 2 ? 0 : Math.sin(((row - 1) / (steps + 1)) * Math.PI * 0.5);
    const [x, z] = [Math.sin(angle) * STICK * share, Math.cos(angle) * STICK * share];
    const y = row === 0 ? FOOT : SHOULDER + dome * 1.15 + x * SLANT * (0.55 + 0.45 * dome);
    position.setXYZ(i, x, y, z);
  }
  skin.computeVertexNormals();
  return skin;
}

export interface Lipstick {
  at: readonly [x: number, y: number, z: number];
  enamel: number;
  shade: number;
  /** Which way the slant falls, in radians. */
  turn: number;
}

export function lipsticks(kit: StreetKit, sticks: readonly Lipstick[]) {
  const sides = kit.fine ? 40 : 20;
  const [box, tube, stick] = [lathed(CASE, sides), lathed(TUBE, sides), bullet(sides, kit.fine ? 9 : 5)];
  for (const { at, enamel, shade, turn } of sticks)
    kit.at(...at, turn, () => {
      kit.shape(box, 'solid', enamel, [0, 0, 0], [1, 1, 1]);
      kit.shape(tube, 'solid', GOLD, [0, 0, 0], [1, 1, 1]);
      kit.shape(stick, 'solid', shade, [0, 0, 0], [1, 1, 1]);
      for (const y of [0.42, 3.05])
        kit.shape(
          lathed(
            [
              [2.14, 0],
              [2.14, 0.2],
            ],
            sides
          ),
          'solid',
          y < 1 ? GOLD : PEARL,
          [0, y, 0],
          [1, 1, 1]
        );
    });
  for (const made of [box, tube, stick]) made.dispose();
}
