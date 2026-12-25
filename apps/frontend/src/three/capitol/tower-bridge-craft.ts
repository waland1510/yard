import { DISC, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { lit, type StreetKit, tinted } from '../street-kit';
import { CRIMSON, GILT, PEACEKEEPER, SOOT, STEEL } from './pieces';

/** Nose towards +z, as London's boats point, so it can ride their courses. */
export function hoverLiner(kit: StreetKit) {
  kit.ball('solid', STEEL, [0, 0, 0], [1.5, 0.62, 3.4]);
  kit.ball('solid', 0x1c2430, [0, 0.26, 2.2], [0.9, 0.36, 0.9]);
  kit.slab('solid', tinted(STEEL, 0.86), [0, 0.02, -0.5], [7.6, 0.16, 2.1]);
  for (const side of [-1, 1]) {
    kit.slab('solid', CRIMSON, [side * 3, 0.03, -0.5], [1, 0.17, 2.12]);
    kit.slab('solid', tinted(STEEL, 0.8), [side * 3.9, 0.3, -0.9], [0.14, 0.75, 1.5], [0, 0, side * 0.3]);
    kit.ball('solid', 0x4a525c, [side * 2.4, -0.2, -0.5], [0.52, 0.32, 0.9]);
    kit.ball('glow', lit(0x9fd8ff, 2.4), [side * 2.4, -0.5, -0.5], [0.3, 0.07, 0.5]);
    kit.ball('glow', lit(side < 0 ? 0xff4a3a : 0x6aff8a, 2.2), [side * 3.8, 0.02, -0.4], [0.08, 0.08, 0.08]);
  }
  kit.slab('solid', tinted(STEEL, 0.8), [0, 0.6, -2.7], [0.14, 1, 1.1], [-0.3, 0, 0]);
  kit.slab('solid', CRIMSON, [0, 0.95, -2.86], [0.15, 0.3, 0.9], [-0.3, 0, 0]);
  kit.ball('glow', lit(0xfff2d0, 2.2), [0, -0.5, 1.6], [0.2, 0.08, 0.2]);
}

/** A floating pad with the seal on it and lamps round its rim. */
export function landingPad(kit: StreetKit, seal: UvRect, x: number, z: number, radius: number) {
  kit.post('solid', 0x3a3d44, [x, -0.3, z], radius, 0.72);
  kit.post('solid', SOOT, [x, 0.42, z], radius * 0.93, 0.07);
  kit.shape(RING, 'solid', GILT, [x, 0.5, z], [radius * 0.78, radius * 0.78, 1.2], [Math.PI / 2, 0, 0]);
  kit.shape(DISC, 'pane', 0xffffff, [x, 0.5, z], [radius * 0.62, radius * 0.62, 1], [-Math.PI / 2, 0, 0], seal);
  for (let i = 0; i < 8; i++) {
    const turn = ((i + 0.5) / 8) * Math.PI * 2;
    const [lx, lz] = [x + Math.cos(turn) * radius * 0.86, z + Math.sin(turn) * radius * 0.86];
    kit.post('solid', SOOT, [lx, 0.49, lz], 0.07, 0.16);
    kit.ball('glow', lit(0x9fd8ff, 2), [lx, 0.7, lz], [0.09, 0.09, 0.09]);
  }
}

/** Runs out from the quay along -z. */
export function gangway(kit: StreetKit, x: number, from: number, to: number) {
  const [middle, length] = [(from + to) / 2, Math.abs(to - from)];
  kit.box('solid', 0x4a4e57, [x, -0.1, middle], [1.7, 0.5, length], 0x5c616b);
  for (const side of [-0.8, 0.8]) {
    kit.rod('solid', PEACEKEEPER, [x + side, 1.3, from], [x + side, 1.3, to], 0.03);
    for (let i = 0; i <= 3; i++) {
      const z = from + ((to - from) * i) / 3;
      kit.post('solid', PEACEKEEPER, [x + side, 0.4, z], 0.035, 0.9);
      kit.ball('glow', lit(0xffb84a, 1.8), [x + side, 0.46, z], [0.06, 0.06, 0.06]);
    }
  }
}
