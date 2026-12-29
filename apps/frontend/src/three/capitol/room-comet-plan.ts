import * as THREE from 'three';
import { rectangle, rounded, Shell } from '../vehicle-shell';

export const ARCH = { half: 1.45, spring: 1.95, floor: 0.24, deep: 0.42 };

export const COMET_BLUE = 0x2d5fbe;

export const HALL = { half: 2.88, front: -ARCH.deep, edge: -3.3, back: -4.28, ceiling: 4.34 };

export const TRAIN = new Shell({
  width: 2,
  bottom: 0.08,
  top: 3.02,
  rear: -4.6,
  front: 2.62,
  round: [0.5, 0.55, 1.4],
  shape: (p) => {
    const fore = THREE.MathUtils.clamp((p.z - 1.1) / 1.5, 0, 1);
    p.y -= 0.7 * THREE.MathUtils.clamp((p.y - 1.3) / 1.7, 0, 1) * fore ** 2;
  },
});
const CENTRE = -4.38;
export const SKIN = CENTRE + 1;
export const BERTH = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, CENTRE);

export const TRAIN_DOOR = { half: 0.6, head: 2.26 };
const TRAIN_LIGHT = [0.98, 2.12] as const;
export const TRAIN_PANES = [
  [0.86, 1.46],
  [-2.62, -0.86],
] as const;
export const paneOf = ([from, to]: readonly [number, number], curve: number) =>
  rounded(rectangle(from, TRAIN_LIGHT[0], to, TRAIN_LIGHT[1]), 0.17, curve, 0.6);

export const COLUMNS = [-3.12, -0.6] as const;
export const PORTAL = 3.1;
