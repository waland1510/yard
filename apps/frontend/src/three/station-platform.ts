import { DISC } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { lit, type Point, type Shade, type StreetKit } from './street-kit';

const BRASS = 0xa9803c;
/** Lighter stone turns as white as snow in Toronto's paint. */
export const FLAGS = 0x7b7164;

export function castColumn(kit: StreetKit, iron: Shade, [x, y, z]: Point, height: number) {
  kit.box('iron', iron, [x, y, z], [0.62, 0.3, 0.62]);
  kit.post('iron', iron, [x, y + 0.3, z], 0.24, 0.5);
  kit.post('iron', iron, [x, y + 0.8, z], 0.15, height - 1);
  for (const at of [0.8, 4.6, height - 1]) kit.post('iron', BRASS, [x, y + at, z], 0.2, 0.09);
  kit.box('iron', iron, [x, y + height - 0.28, z], [0.5, 0.28, 0.5]);
  for (const end of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const [a, b] = [k, k + 1].map((step): Point => {
        const turn = (step / 5) * (Math.PI / 2);
        return [x, y + height - 1.4 + Math.sin(turn) * 1.35, z + end * (0.12 + (1 - Math.cos(turn)) * 1.35)];
      });
      kit.rod('iron', iron, a, b, 0.045);
    }
}

export function platformLamp(kit: StreetKit, iron: Shade, [x, y, z]: Point, signs: readonly UvRect[] = []) {
  kit.post('iron', iron, [x, y, z], 0.17, 0.5);
  kit.post('iron', iron, [x, y + 0.5, z], 0.085, 4.1);
  for (const up of [0.5, 2.6, 4.2]) kit.post('iron', BRASS, [x, y + up, z], 0.12, 0.07);
  for (const side of [-1, 1]) {
    const tip = x + side * 0.85;
    kit.rod('iron', iron, [x, y + 3.7, z], [tip, y + 4.15, z], 0.03);
    kit.rod('iron', iron, [tip, y + 4.15, z], [tip, y + 4.35, z], 0.05);
    kit.ball('glow', lit(0xffd49a, 3.4), [tip, y + 4.52, z], [0.2, 0.23, 0.2]);
    const sign = signs[side < 0 ? 0 : 1];
    if (!sign) continue;
    const middle = x + side * 0.72;
    kit.box('iron', 0x101412, [middle, y + 2.62, z], [0.94, 0.94, 0.08]);
    kit.pane(sign, middle, y + 2.66, z + 0.045, 0.86, 0.86);
    kit.at(middle, y + 2.66, z - 0.045, Math.PI, () => kit.pane(sign, 0, 0, 0, 0.86, 0.86));
  }
  kit.light({ colour: 0xffc98a, intensity: 0.75, reach: 9, size: 0.5 }, [x, y + 4.3, z]);
}

export function luggage(kit: StreetKit, iron: Shade, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', 0x5b3a26, [0, 0.36, 0], [1.7, 0.07, 0.86]);
    for (const dx of [-0.6, 0.6])
      for (const side of [-1, 1]) {
        kit.at(dx, 0.19, side * 0.36, 0, () => {
          kit.shape(DISC, 'iron', 0x24262a, [0, 0, 0.02], [0.18, 0.18, 1]);
          kit.shape(DISC, 'iron', 0x24262a, [0, 0, -0.02], [0.18, 0.18, 1], [0, Math.PI, 0]);
        });
        kit.box('iron', 0x24262a, [dx, 0.19, side * 0.36], [0.06, 0.18, 0.04]);
      }
    for (const side of [-1, 1]) kit.rod('iron', iron, [0.84, 0.4, side * 0.38], [1.02, 1.12, side * 0.38], 0.022);
    kit.rod('iron', iron, [1.02, 1.12, -0.38], [1.02, 1.12, 0.38], 0.022);
    for (const [colour, dx, up, dz, w, h, d] of [
      [0x6e4a2c, -0.36, 0.43, 0, 0.86, 0.34, 0.62],
      [0x30455e, 0.44, 0.43, 0.05, 0.6, 0.42, 0.5],
      [0x7d2f2a, -0.3, 0.77, 0.02, 0.62, 0.22, 0.44],
      [0x8a6a3e, 0.42, 0.85, 0, 0.46, 0.3, 0.3],
    ]) {
      kit.box('solid', colour, [dx, up, dz], [w, h, d]);
      for (const at of [-0.3, 0.3]) kit.box('solid', 0x2c1c12, [dx + at * w, up, dz], [0.04, h + 0.006, d + 0.012]);
      kit.box('iron', BRASS, [dx, up + h * 0.62, dz + d / 2 + 0.008], [0.07, 0.05, 0.012]);
    }
  });
}
