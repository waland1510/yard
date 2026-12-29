import { DYES, FINGERS, FOOT, FORE, RIGHT, SHOULDER_X } from './figure-bones';
import { creased, onLeg, onSleeve, type Pattern } from './figure-pattern';
import {
  around,
  type Grain,
  mix,
  type Pulls,
  Sculpt,
  type Spot,
  type Station,
  smooth,
  station,
  type Tone,
} from './figure-sculpt';
import { shaft, shoe } from './figure-shoes';

const WRIST = 0.016;

const FINGERTIPS: readonly (readonly [z: number, long: number, wide: number])[] = [
  [-0.0295, 0.07, 0.0102],
  [-0.0105, 0.092, 0.0116],
  [0.0095, 0.1, 0.012],
  [0.029, 0.088, 0.0115],
];

export class LimbTailor {
  readonly sculpt = new Sculpt();
  readonly near: boolean;

  constructor(
    protected readonly pattern: Pattern,
    grain: Grain
  ) {
    this.near = grain === 'near';
  }

  get sits() {
    return this.pattern.sits !== undefined;
  }

  sleeves(short?: number, dye: number = DYES.coat) {
    const { sleeve, cuff } = this.pattern;
    const quilted = this.pattern.collar === 'stand';
    type Row = readonly [y: number, r: number, shift: number];
    const full: readonly Row[] = this.near
      ? [
          [1.408, 0, -0.036],
          [1.4, 0.03, -0.024],
          [1.38, sleeve * 0.79, -0.012],
          [1.338, sleeve * 0.96, -0.004],
          [1.27, sleeve * 0.95, 0],
          [1.175, sleeve * 0.85, 0],
          [1.128, sleeve * 0.87, 0],
          [1.115, sleeve * 0.87, 0],
          [1.078, sleeve * 0.84, 0],
          [0.96, mix(sleeve, cuff, 0.7), 0],
          [0.88, cuff, 0],
          [0.898, WRIST, 0],
        ]
      : [
          [1.41, 0, -0.034],
          [1.388, sleeve * 0.74, -0.014],
          [1.338, sleeve * 0.97, -0.003],
          [1.13, sleeve * 0.87, 0],
          [0.885, cuff, 0],
          [0.897, WRIST, 0],
        ];
    const rows: readonly Row[] =
      short === undefined
        ? full
        : [...full.filter(([y]) => y > short + 0.02), [short, sleeve * 1.02, 0], [short + 0.012, 0.044, 0]];
    if (short !== undefined) this.arms(short + (this.near ? 0.07 : 0.05));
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
          tone: last ? 0.2 : 0.96 - 0.3 * Math.max(0, inner) * smooth(0.95, 1.25, y),
          dye,
          ...onSleeve(y, i * RIGHT),
        };
      });
    }
    return this;
  }

  /** Without `top` they end in a round shoulder of their own. */
  arms(top?: number) {
    type Row = readonly [y: number, wide: number, deep: number, inward: number];
    const whole: readonly Row[] = this.near
      ? [
          [0.89, 0.022, 0.027, 0],
          [0.96, 0.028, 0.032, 0],
          [1.05, 0.038, 0.041, 0],
          [1.115, 0.037, 0.039, 0],
          [1.2, 0.042, 0.046, 0],
          [1.3, 0.045, 0.051, 0.001],
          [1.345, 0.0455, 0.052, 0.005],
          [1.378, 0.0385, 0.045, 0.013],
          [1.401, 0.023, 0.029, 0.025],
          [1.41, 0, 0, 0.034],
        ]
      : [
          [0.89, 0.022, 0.027, 0],
          [1.06, 0.038, 0.041, 0],
          [1.3, 0.046, 0.052, 0.001],
          [1.375, 0.04, 0.046, 0.012],
          [1.412, 0, 0, 0.034],
        ];
    const used: readonly Row[] =
      top === undefined ? whole : [...whole.filter(([y]) => y < top - 0.06), [top, 0.042, 0.047, 0]];
    const columns = this.near ? 8 : 5;
    for (const [i, side] of [1, -1].entries()) {
      this.sculpt.sheet(used.length, columns, (r, c) => {
        const [y, wide, deep, inward] = used[r];
        const angle = (c / columns) * Math.PI * 2;
        const inner = Math.max(0, -side * Math.sin(angle));
        return {
          x: side * (SHOULDER_X - inward) + Math.sin(angle) * wide,
          y,
          z: -0.005 + Math.cos(angle) * deep,
          tone: 1 - 0.22 * inner * smooth(1, 1.2, y) * smooth(1.4, 1.34, y),
          dye: DYES.skin,
          ...onSleeve(y, i * RIGHT),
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
          ...onSleeve(heights[r], i * RIGHT),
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
          [0.862, 0.0185, 0.028, 0, 0.002],
          [0.826, 0.0175, 0.0385, 0.002, 0.005],
          [0.796, 0.0155, 0.0425, 0.004, 0.005],
          [0.779, 0, 0.034, 0.008, 0.005],
        ]
      : [
          [0.9, 0.023, 0.028, 0, 0],
          [0.8, 0.018, 0.042, 0.003, 0.006],
          [0.715, 0.013, 0.034, 0.019, 0.004],
          [0.695, 0, 0, 0.026, 0.002],
        ];
    const columns = this.near ? 8 : 5;
    for (const [i, side] of [1, -1].entries()) {
      const held = FORE + i * RIGHT;
      const pulls = (y: number): Pulls => [
        [held, smooth(0.765, 0.8, y)],
        [FINGERS + i, smooth(0.8, 0.765, y)],
      ];
      this.sculpt.sheet(palm.length, columns, (r, c) => {
        const [y, thick, wide, inward, forward] = palm[r];
        const angle = (c / columns) * Math.PI * 2;
        return {
          x: side * (SHOULDER_X - inward) + Math.sin(angle) * thick,
          y,
          z: forward - 0.005 + Math.cos(angle) * wide,
          tone: 1 - 0.25 * smooth(0.86, 0.9, y),
          dye: DYES.hands,
          pulls: pulls(y),
        };
      });
      if (!this.near) continue;
      for (const [z, long, wide] of FINGERTIPS) {
        this.finger(side, wide, pulls, [
          [0.003, 0.802, z],
          [0.0035 + long * 0.09, 0.802 - long * 0.5, z * 0.99 + 0.0001],
          [0.0035 + long * 0.33, 0.802 - long * 0.86, z * 0.95 + 0.0003],
          [0.0035 + long * 0.4, 0.802 - long * 0.93, z * 0.95 + 0.0003],
        ]);
      }
      this.finger(side, 0.0128, () => [[held, 1]], [
        [0.004, 0.852, 0.018],
        [0.009, 0.815, 0.049],
        [0.017, 0.776, 0.058],
        [0.0195, 0.768, 0.057],
      ]);
    }
    return this;
  }

  private finger(side: number, wide: number, pulls: (y: number) => Pulls, joints: readonly Spot[]) {
    const girth = [1, 0.96, 0.78, 0];
    this.sculpt.sheet(joints.length, 4, (r, c) => {
      const [inward, y, z] = joints[r];
      const angle = ((c + 0.5) / 4) * Math.PI * 2;
      return {
        x: side * (SHOULDER_X - inward) + Math.sin(angle) * wide * girth[r],
        y,
        z: z + Math.cos(angle) * wide * girth[r],
        tone: r === 0 ? 0.78 : 1,
        dye: DYES.hands,
        pulls: pulls(y),
      };
    });
  }

  legs(boots = this.pattern.leg === 'tights') {
    const { leg } = this.pattern;
    if (leg === 'none') return this;
    const hem = this.pattern.body[0][0];
    const { sits } = this;
    const top = hem + (sits ? 0.06 : 0.16);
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
    const whole = leg === 'trousers' ? trousers : tights;
    const cut = whole.findIndex(([y]) => y <= top);
    const inside = station([...whole.filter((_, r) => r < 9 && r <= cut)].reverse(), top);
    const bare = cut > 0 && (this.near || sits || whole[cut][0] < hem + 0.05);
    const rows = [...(bare ? [inside] : []), ...whole.slice(cut)].filter(([y]) => !boots || y > 0.25);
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
          ...onLeg(sits ? Math.min(y, 0.7) : y, i * RIGHT),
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
          return { x: side * 0.09 + x * 1.045, y, z: z - 0.004, tone, dye, ...onLeg(y, i * RIGHT) };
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
        ...onLeg(y, i * RIGHT),
      }));
    }
    return this;
  }
}
