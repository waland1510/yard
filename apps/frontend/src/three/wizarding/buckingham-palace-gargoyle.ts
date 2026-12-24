import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { lit, type Point, type StreetKit } from '../street-kit';

const STONE = 0x8d8798;
const DARK = 0x5f5a6c;

interface Perch {
  yaw: number;
  size: number;
  /** One of them sleeps, and does it properly. */
  asleep?: boolean;
}

/** Sits facing z, with its claws over the edge at the point given. */
export function gargoyle(kit: StreetKit, at: Point, { yaw, size, asleep = false }: Perch) {
  const place = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(size, size, size)
  );
  kit.within(place, () => {
    kit.clump('solid', STONE, [0, 0.42, 0], [0.25, 0.36, 0.25]);
    const [y, z] = asleep ? [0.72, 0.2] : [0.86, 0.12];
    kit.clump('solid', STONE, [0, y, z], [0.18, 0.165, 0.18]);
    kit.clump('solid', STONE, [0, y - 0.07, z + 0.16], [0.115, 0.08, 0.1]);
    for (const side of [-1, 1]) {
      kit.shape(CONE, 'solid', DARK, [side * 0.09, y + 0.1, z - 0.02], [0.05, 0.26, 0.05], [-0.5, 0, -side * 0.4]);
      kit.shape(CONE, 'solid', STONE, [side * 0.14, y + 0.02, z], [0.06, 0.2, 0.03], [0, 0, -side * 1.25]);
      if (asleep) kit.slab('solid', DARK, [side * 0.075, y + 0.03, z + 0.16], [0.07, 0.014, 0.03], [0, 0, side * 0.2]);
      else kit.ball('glow', lit(0xffab3d, 2.6), [side * 0.073, y + 0.035, z + 0.145], [0.03, 0.024, 0.03]);
      kit.rod('solid', STONE, [side * 0.19, 0.62, 0.08], [side * 0.14, 0.06, 0.25], 0.055);
      kit.clump('solid', DARK, [side * 0.14, 0.05, 0.29], [0.08, 0.055, 0.12]);
      kit.clump('solid', STONE, [side * 0.24, 0.24, 0.06], [0.12, 0.22, 0.18]);
      const [spread, lift] = asleep ? [0.35, 0.8] : [0.75, 1.15];
      kit.shape(CONE, 'solid', DARK, [side * 0.12, 0.45, -0.17], [0.24, lift, 0.03], [-0.25, 0, -side * spread]);
      kit.shape(
        CONE,
        'solid',
        STONE,
        [side * 0.16, 0.42, -0.13],
        [0.15, lift * 0.8, 0.04],
        [-0.2, 0, -side * (spread + 0.35)]
      );
    }
    kit.rod('solid', DARK, [0, 0.12, -0.2], [0.3, 0.04, -0.34], 0.045);
    kit.rod('solid', DARK, [0.3, 0.04, -0.34], [0.42, 0.16, -0.24], 0.035);
    if (!asleep) return;
    kit.shape(CONE, 'solid', 0x8e2440, [0, y + 0.1, z - 0.02], [0.17, 0.34, 0.17], [-0.35, 0, 0.3]);
    kit.rod('solid', 0x8e2440, [-0.09, y + 0.4, z - 0.13], [-0.25, y + 0.24, z - 0.16], 0.03);
    kit.ball('solid', 0xf0e6d0, [-0.27, y + 0.2, z - 0.16], [0.055, 0.055, 0.055]);
  });
}
