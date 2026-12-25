import * as THREE from 'three';
import type { UvRect } from '../mesh-batch';
import { lit, type Point, type StreetKit } from '../street-kit';
import { raccoon } from './pieces';

const ROUND = new THREE.SphereGeometry(1, 18, 10);
const CAP = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const SLICES = [
  [-0.12, 0.05],
  [0.14, -0.04],
  [-0.05, 0.1],
  [0.1, 0.06],
] as const;

/** Peameal bacon on a bun, about two and a half units across when `size` is 1. */
export function baconBun(kit: StreetKit, [x, y, z]: Point, size: number) {
  const s = size;
  kit.at(x, y, z, 0, () => {
    kit.shape(ROUND, 'solid', 0xe0ab66, [0, 0.2 * s, 0], [1.08 * s, 0.24 * s, 1.02 * s]);
    SLICES.forEach(([dx, dz], i) => {
      const at = (0.42 + i * 0.13) * s;
      const tilt: Point = [0.05 * (i - 1.5), 0, 0.04 * (1.5 - i)];
      kit.shape(ROUND, 'solid', 0xf0bd3a, [dx * s, at, dz * s], [1.24 * s, 0.075 * s, 1.14 * s], tilt);
      kit.shape(ROUND, 'solid', 0xe8857c, [dx * s, at + 0.02 * s, dz * s], [1.17 * s, 0.085 * s, 1.08 * s], tilt);
    });
    kit.shape(CAP, 'solid', 0xcd8a43, [0, 0.9 * s, 0], [1.12 * s, 0.68 * s, 1.06 * s]);
  });
}

/** A counter under a striped awning, with its whole menu standing on the roof. */
export function baconStall(kit: StreetKit, sign: UvRect, bare: UvRect, [x, y, z]: Point, yaw: number) {
  const [w, roof] = [3.7, 2.45];
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', 0xb3262a, [0, 0, 0], [w - 0.3, 1.02, 0.9], 0xe9dcc2);
    kit.slab('solid', 0xf2e6c8, [0, 0.55, 0.46], [w - 0.7, 0.62, 0.03]);
    kit.box('glow', lit(0xffc98a, 0.5), [0, 1.02, -0.9], [w - 0.5, 1.4, 0.04]);
    for (const side of [-1, 1])
      for (const pz of [-0.9, 0.9]) kit.post('solid', 0x2a2d31, [side * (w / 2 - 0.1), 0, pz], 0.05, roof);
    const stripes = 9;
    for (let i = 0; i < stripes; i++) {
      const [tone, each] = [i % 2 ? 0xf2e6c8 : 0xb3262a, w / stripes];
      kit.sheet('cloth', tone, [-w / 2 + i * each, roof - 0.24, 1.15], [each, 0, 0], [0, 0.5, -1], tone, bare);
      kit.sheet('cloth', tone, [-w / 2 + i * each, roof + 0.26, 0.15], [each, 0, 0], [0, 0, -1.2], tone, bare);
      kit.sheet('cloth', tone, [-w / 2 + i * each, roof - 0.46, 1.15], [each, 0, 0], [0, 0.23, 0], tone, bare);
    }
    kit.pane(sign, 0, 0.28, 0.49, w - 0.8, 0.54);
    baconBun(kit, [0, roof + 0.2, -0.35], 0.74);
    for (const side of [-1, 0, 1]) baconBun(kit, [side * 0.75, 1.03, 0.12], 0.2);
    kit.ball('glow', lit(0xffd9a0, 2), [0, roof - 0.35, 0.2], [0.13, 0.13, 0.13]);
  });
}

/** The bun on show, and somebody who has come about it. */
export function showpiece(kit: StreetKit, sign: UvRect, [x, y, z]: Point) {
  kit.at(x, y, z, 0, () => {
    kit.post('solid', 0x7d1f26, [0, 0, 0], 2.1, 0.12);
    kit.box('solid', 0xf2e6c8, [0, 0.12, 0], [2.7, 0.95, 1.7], 0xb3262a);
    kit.pane(sign, 0, 0.24, 0.87, 2.4, 0.72);
    baconBun(kit, [0, 1.07, 0], 1.12);
    raccoon(kit, [1.75, 0.12, 0.75], { size: 1.35, yaw: -0.7 });
    kit.at(1.44, 0.6, 1.16, -0.7, () => baconBun(kit, [0, 0, 0], 0.16));
  });
}
