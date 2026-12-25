import type { Painter } from '../street-atlas';
import { lit, type StreetKit } from '../street-kit';
import { emblem } from './emblem';
import { GILT, PEACEKEEPER, SOOT } from './pieces';

/** A bill for the towers: the mark, three lines and the small print. */
export const playbill =
  ([above, title, below]: readonly [string, string, string], small: string): Painter =>
  (ctx, glow, w, h) => {
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#5d1216' : '#2a080a';
      layer.fillRect(0, 0, w, h);
      layer.strokeStyle = '#e7c15a';
      layer.lineWidth = w * 0.02;
      layer.strokeRect(w * 0.05, w * 0.05, w * 0.9, h - w * 0.1);
      emblem(layer, w / 2, h * 0.24, w * 0.27);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      for (const [text, size, y, ink] of [
        [above, 0.07, 0.5, '#f6efe0'],
        [title, 0.115, 0.625, '#f4dc9a'],
        [below, 0.07, 0.75, '#f6efe0'],
        [small, 0.034, 0.9, '#ffb84a'],
      ] as const) {
        layer.fillStyle = ink;
        layer.font = `700 ${h * size}px Georgia, serif`;
        layer.fillText(text, w / 2, h * y, w * 0.8);
      }
    }
  };

/** Two chairs and a microphone, on a floor at `y`. The chairs half face each other and the crowd. */
export function interviewSet(kit: StreetKit, y: number, z: number) {
  for (const side of [-1, 1]) {
    kit.at(side * 0.8, y, z, -side * 0.5, () => {
      kit.box('solid', PEACEKEEPER, [0, 0.18, 0], [0.62, 0.3, 0.6]);
      kit.box('solid', PEACEKEEPER, [0, 0.18, -0.26], [0.62, 0.95, 0.12]);
      for (const arm of [-0.31, 0.31]) kit.box('solid', GILT, [arm, 0.18, 0.02], [0.07, 0.5, 0.56]);
      for (const [lx, lz] of [
        [-0.26, -0.24],
        [0.26, -0.24],
        [-0.26, 0.24],
        [0.26, 0.24],
      ])
        kit.post('solid', GILT, [lx, 0, lz], 0.025, 0.18);
    });
  }
  kit.post('solid', SOOT, [0, y, z + 0.75], 0.13, 0.03);
  kit.post('solid', SOOT, [0, y + 0.03, z + 0.75], 0.014, 1.32);
  kit.ball('solid', 0xc9d2da, [0, y + 1.4, z + 0.75], [0.045, 0.07, 0.045]);
  kit.ball('glow', lit(0xff4a3a, 1.8), [0, y + 1.3, z + 0.77], [0.016, 0.016, 0.016]);
}
