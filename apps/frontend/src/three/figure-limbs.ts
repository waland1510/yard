import { DYES, FINGERS, FOOT, FORE, RIGHT, SHOULDER_X } from './figure-bones';
import { creased, legPulls, type Pattern, sleevePulls } from './figure-pattern';
import { around, type Grain, mix, Sculpt, type Station, smooth, station, type Tone } from './figure-sculpt';
import { shaft, shoe } from './figure-shoes';

export class LimbTailor {
  readonly sculpt = new Sculpt();
  readonly near: boolean;

  constructor(
    protected readonly pattern: Pattern,
    grain: Grain
  ) {
    this.near = grain === 'near';
  }

  sleeves(short?: number, dye: number = DYES.coat) {
    const { sleeve, cuff } = this.pattern;
    const quilted = this.pattern.collar === 'stand';
    type Row = readonly [y: number, r: number, shift: number];
    const full: readonly Row[] = this.near
      ? [
          [1.4, 0.008, -0.034],
          [1.396, 0.03, -0.022],
          [1.376, sleeve * 0.74, -0.012],
          [1.325, sleeve * 0.94, -0.004],
          [1.27, sleeve * 0.95, 0],
          [1.175, sleeve * 0.85, 0],
          [1.135, sleeve * 0.87, 0],
          [1.1, sleeve * 0.83, 0],
          [1.06, sleeve * 0.85, 0],
          [0.96, mix(sleeve, cuff, 0.7), 0],
          [0.885, cuff, 0],
          [0.876, cuff, 0],
          [0.905, cuff * 0.74, 0],
        ]
      : [
          [1.42, 0.02, -0.026],
          [1.36, sleeve, 0],
          [1.13, sleeve * 0.87, 0],
          [0.885, cuff, 0],
          [0.9, cuff * 0.7, 0],
        ];
    const rows: readonly Row[] =
      short === undefined
        ? full
        : [...full.filter(([y]) => y > short + 0.02), [short, sleeve * 1.02, 0], [short + 0.02, sleeve * 0.8, 0]];
    if (short !== undefined) this.arms(short + 0.03);
    const columns = this.near ? 8 : 6;
    for (const [i, side] of [1, -1].entries()) {
      this.sculpt.sheet(rows.length, columns, (r, c) => {
        const [y, wide, shift] = rows[r];
        const angle = (c / columns) * Math.PI * 2;
        const inner = -side * Math.sin(angle);
        const puff = quilted ? 1 + 0.05 * Math.cos(y * 62) : creased(y, 1.115, 0.05, 0.05);
        const last = r === rows.length - 1;
        return {
          x: side * (SHOULDER_X + shift) + Math.sin(angle) * wide * puff,
          y,
          z: -0.005 + Math.cos(angle) * wide * puff * 1.04,
          tone: last ? 0.2 : 0.96 - 0.3 * Math.max(0, inner) * smooth(0.95, 1.25, y) - (r === 0 ? 0.1 : 0),
          dye,
          pulls: sleevePulls(y, i * RIGHT),
        };
      });
    }
    return this;
  }

  arms(top: number) {
    const rows: readonly (readonly [y: number, wide: number, deep: number])[] = [
      [0.89, 0.022, 0.027],
      [0.96, 0.028, 0.032],
      [1.05, 0.038, 0.041],
      [1.115, 0.037, 0.039],
      [1.2, 0.042, 0.046],
      [1.3, 0.044, 0.05],
      [1.365, 0.046, 0.052],
      [1.402, 0.03, 0.036],
      [1.418, 0.006, 0.008],
    ];
    const used = rows.filter(([y], r) => y <= top && (this.near || r % 2 === 0 || r === rows.length - 1));
    const columns = this.near ? 8 : 5;
    for (const [i, side] of [1, -1].entries()) {
      this.sculpt.sheet(used.length, columns, (r, c) => {
        const [y, wide, deep] = used[r];
        const angle = (c / columns) * Math.PI * 2;
        const inner = Math.max(0, -side * Math.sin(angle));
        return {
          x: side * (SHOULDER_X - 0.02 * smooth(1.34, 1.42, y)) + Math.sin(angle) * wide,
          y,
          z: -0.005 + Math.cos(angle) * deep,
          tone: 1 - 0.22 * inner * smooth(1, 1.3, y),
          dye: DYES.skin,
          pulls: sleevePulls(y, i * RIGHT),
        };
      });
    }
    return this;
  }

  cuffs(top: number, dye: number, tone: Tone = 1, out = 0.006) {
    const { sleeve, cuff } = this.pattern;
    const wide = (y: number) => mix(cuff, sleeve * 0.86, smooth(0.885, 1.1, y)) + out;
    const heights = [0.872, 0.874, top, top - 0.002];
    const columns = this.near ? 9 : 6;
    for (const [i, side] of [1, -1].entries()) {
      this.sculpt.sheet(heights.length, columns, (r, c) => {
        const angle = (c / columns) * Math.PI * 2;
        const reach = r === 0 || r === 3 ? wide(heights[r]) - out * 1.6 : wide(heights[r]);
        return {
          x: side * SHOULDER_X + Math.sin(angle) * reach,
          y: heights[r],
          z: -0.005 + Math.cos(angle) * reach * 1.04,
          tone,
          dye,
          pulls: sleevePulls(heights[r], i * RIGHT),
        };
      });
    }
    return this;
  }

  hands() {
    const palm: readonly (readonly [y: number, thick: number, wide: number, inward: number, forward: number])[] = this
      .near
      ? [
          [0.905, 0.021, 0.026, 0, 0],
          [0.862, 0.019, 0.029, 0, 0.002],
          [0.825, 0.0185, 0.039, 0.002, 0.006],
          [0.784, 0.0165, 0.043, 0.004, 0.006],
          [0.744, 0.013, 0.038, 0.01, 0.005],
          [0.708, 0.011, 0.033, 0.02, 0.003],
          [0.686, 0.006, 0.02, 0.028, 0.002],
        ]
      : [
          [0.9, 0.023, 0.028, 0, 0],
          [0.8, 0.018, 0.042, 0.003, 0.006],
          [0.72, 0.012, 0.034, 0.016, 0.004],
          [0.69, 0.005, 0.016, 0.026, 0.002],
        ];
    const columns = this.near ? 8 : 5;
    for (const [i, side] of [1, -1].entries()) {
      const held = FORE + i * RIGHT;
      this.sculpt.sheet(palm.length, columns, (r, c) => {
        const [y, thick, wide, inward, forward] = palm[r];
        const angle = (c / columns) * Math.PI * 2;
        return {
          x: side * (SHOULDER_X - inward) + Math.sin(angle) * thick,
          y,
          z: forward - 0.005 + Math.cos(angle) * wide,
          tone: 1 - 0.24 * smooth(0.79, 0.7, y) * (c % 2) - 0.25 * smooth(0.86, 0.9, y),
          dye: DYES.hands,
          pulls: [
            [held, smooth(0.765, 0.8, y)],
            [FINGERS + i, smooth(0.8, 0.765, y)],
          ],
        };
      });
      if (!this.near) continue;
      const thumb: readonly (readonly [number, number, number, number])[] = [
        [0.004, 0.848, 0.022, 0.015],
        [0.008, 0.815, 0.05, 0.0135],
        [0.014, 0.782, 0.058, 0.0115],
        [0.018, 0.757, 0.057, 0.004],
      ];
      this.sculpt.sheet(thumb.length, 5, (r, c) => {
        const [inward, y, z, wide] = thumb[r];
        const angle = (c / 5) * Math.PI * 2;
        return {
          x: side * (SHOULDER_X - inward) + Math.sin(angle) * wide,
          y,
          z: z + Math.cos(angle) * wide,
          tone: 0.94,
          dye: DYES.hands,
          pulls: [[held, 1]],
        };
      });
    }
    return this;
  }

  legs() {
    const { leg } = this.pattern;
    if (leg === 'none') return this;
    const hem = this.pattern.body[0][0];
    const top = hem + 0.16;
    type Row = readonly [y: number, wide: number, front: number, back: number];
    const trousers: readonly Row[] = this.near
      ? [
          [0.93, 0.066, 0.078, 0.092],
          [0.84, 0.08, 0.086, 0.098],
          [0.7, 0.082, 0.086, 0.09],
          [0.58, 0.072, 0.078, 0.076],
          [0.505, 0.067, 0.076, 0.066],
          [0.44, 0.064, 0.064, 0.072],
          [0.32, 0.062, 0.058, 0.078],
          [0.17, 0.057, 0.054, 0.068],
          [0.095, 0.06, 0.066, 0.066],
          [0.03, 0.058, 0.068, 0.066],
          [0.06, 0.04, 0.045, 0.045],
        ]
      : [
          [0.93, 0.07, 0.08, 0.095],
          [0.72, 0.082, 0.086, 0.092],
          [0.49, 0.066, 0.072, 0.066],
          [0.3, 0.061, 0.056, 0.076],
          [0.035, 0.058, 0.068, 0.066],
        ];
    const tights: readonly Row[] = this.near
      ? [
          [0.93, 0.064, 0.07, 0.088],
          [0.82, 0.078, 0.08, 0.09],
          [0.7, 0.07, 0.072, 0.074],
          [0.58, 0.06, 0.062, 0.062],
          [0.505, 0.051, 0.055, 0.05],
          [0.43, 0.047, 0.045, 0.054],
          [0.34, 0.05, 0.042, 0.064],
          [0.22, 0.041, 0.037, 0.046],
          [0.1, 0.034, 0.034, 0.038],
        ]
      : [
          [0.93, 0.064, 0.07, 0.088],
          [0.7, 0.07, 0.072, 0.074],
          [0.49, 0.051, 0.054, 0.052],
          [0.33, 0.049, 0.042, 0.062],
          [0.1, 0.035, 0.034, 0.038],
        ];
    const rows = (leg === 'trousers' ? trousers : tights).filter(([y]) => y <= top);
    const columns = this.near ? 8 : 6;
    for (const [i, side] of [1, -1].entries()) {
      this.sculpt.sheet(rows.length, columns, (r, c) => {
        const [y, wide, front, back] = rows[r];
        const angle = (c / columns) * Math.PI * 2;
        const [x, z] = around([y, wide, front, back], angle, 1);
        const inner = Math.max(0, -side * Math.sin(angle)) * smooth(0.45, 0.8, y);
        const lip = this.near && leg === 'trousers' && r === rows.length - 1;
        const crease = leg === 'trousers' ? creased(y, 0.1, 0.07, 0.07) * creased(y, 0.49, 0.05, 0.05) : 1;
        const fit = crease * (1 - 0.16 * smooth(hem, hem + 0.07, y));
        return {
          x: side * 0.09 + x * fit,
          y: y + (y < 0.05 && c === 0 ? 0.016 : 0),
          z: z - 0.004,
          tone: lip ? 0.2 : 0.98 - 0.4 * inner - 0.35 * smooth(0.6, 0.86, y),
          dye: DYES.legs,
          pulls: legPulls(y, i * RIGHT),
        };
      });
    }
    return this;
  }

  stripe(dye: number, tone: Tone = 1, wide = 0.2) {
    const rows = [0.05, 0.2, 0.32, 0.44, 0.505, 0.58, 0.7, 0.84];
    const girth: readonly Station[] = [
      [0.03, 0.058, 0.068, 0.066],
      [0.17, 0.057, 0.054, 0.068],
      [0.32, 0.062, 0.058, 0.078],
      [0.44, 0.064, 0.064, 0.072],
      [0.505, 0.067, 0.076, 0.066],
      [0.58, 0.072, 0.078, 0.076],
      [0.7, 0.082, 0.086, 0.09],
      [0.93, 0.066, 0.078, 0.092],
    ];
    for (const [i, side] of [1, -1].entries()) {
      this.sculpt.sheet(
        rows.length,
        2,
        (r, c) => {
          const y = rows[r];
          const [x, z] = around(station(girth, y), side * (Math.PI / 2) + (c - 0.5) * wide, 1);
          return { x: side * 0.09 + x * 1.045, y, z: z - 0.004, tone, dye, pulls: legPulls(y, i * RIGHT) };
        },
        false
      );
    }
    return this;
  }

  shoes(boots = this.pattern.leg === 'tights') {
    for (const [i, side] of [1, -1].entries()) {
      shoe(this.sculpt, this.near, [side * 0.09, 0, 0], side, { dye: DYES.shoes, pulls: [[FOOT + i * RIGHT, 1]] });
      if (!boots) continue;
      shaft(this.sculpt, this.near, [side * 0.09, 0, -0.004], (y) => ({
        dye: DYES.shoes,
        pulls: legPulls(y, i * RIGHT),
      }));
    }
    return this;
  }
}
