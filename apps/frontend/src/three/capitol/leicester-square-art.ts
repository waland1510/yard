import type { Painter } from '../street-atlas';
import { lit, type StreetKit } from '../street-kit';
import { emblem } from './emblem';
import { GILT, PEACEKEEPER, SOOT } from './pieces';

interface Bill {
  above: string;
  title: readonly string[];
  below: readonly string[];
  small: readonly string[];
}

const IN_SIGHT = 0.6;

export const playbill =
  ({ above, title, below, small }: Bill, side: -1 | 1): Painter =>
  (ctx, glow, w, h) => {
    const wide = w * IN_SIGHT;
    const middle = side < 0 ? wide / 2 : w - wide / 2;
    const inner = side < 0 ? wide : w - wide;
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#5d1216' : '#2a080a';
      layer.fillRect(0, 0, w, h);
      layer.fillStyle = layer === ctx ? '#8f1d1b' : '#45100f';
      layer.fillRect(side < 0 ? inner : 0, 0, w - wide, h);
      layer.fillStyle = '#e7c15a';
      for (let i = 0; i < 4; i++) layer.fillRect(inner - side * w * (0.03 + i * 0.09) - w * 0.008, 0, w * 0.016, h);
      layer.strokeStyle = '#e7c15a';
      layer.lineWidth = w * 0.02;
      layer.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08);
      emblem(layer, middle, h * 0.17, w * 0.17);
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      const words = [
        ...[above].map((text) => ({ text, size: 0.05, ink: '#f6efe0' })),
        ...title.map((text) => ({ text, size: 0.064, ink: '#f4dc9a' })),
        ...below.map((text) => ({ text, size: 0.05, ink: '#f6efe0' })),
        ...small.map((text) => ({ text, size: 0.032, ink: '#ffb84a' })),
      ];
      let y = h * 0.34;
      for (const { text, size, ink } of words) {
        y += h * size * 0.72;
        layer.fillStyle = ink;
        layer.font = `700 ${h * size}px Georgia, serif`;
        layer.fillText(text, middle, y, wide - w * 0.13);
        y += h * size * 0.72;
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
