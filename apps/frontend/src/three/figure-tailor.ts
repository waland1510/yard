import { CHEST, DYES } from './figure-bones';
import { LimbTailor } from './figure-limbs';
import { between, trunkPulls } from './figure-pattern';
import { around, hill, mix, smooth, station, type Tone } from './figure-sculpt';

export class Tailor extends LimbTailor {
  surface(angle: number, y: number, out = 0): { x: number; y: number; z: number } {
    const [depth, count] = this.pattern.pleats;
    const shape = station(this.pattern.body, y);
    const [x, z] = around(shape, angle);
    const hem = this.pattern.body[0][0];
    const loose = depth * smooth(1.0, hem, y);
    const pleat = 1 + loose * (Math.sin(angle * count + 0.6) * 0.6 + Math.sin(angle * (count * 2 - 1) + 2) * 0.4);
    const size = Math.hypot(x, z) || 1;
    const grow = pleat + out / size;
    return { x: x * grow, y, z: z * grow };
  }

  private shade(y: number, angle: number) {
    const hem = this.pattern.body[0][0];
    const armpit = hill(y, 1.24, 0.13) * Math.abs(Math.sin(angle)) ** 4 * 0.42;
    const chin = smooth(1.4, 1.47, y) * 0.25;
    const waist = hill(y, 1.03, 0.06) * 0.12;
    const low = smooth(hem + 0.12, hem, y) * 0.14;
    const [depth, count] = this.pattern.pleats;
    const pleat = depth * 1.6 * smooth(1.0, hem, y) * Math.sin(angle * count + 0.6);
    return 1 - armpit - chin - waist - low + pleat;
  }

  trunk(bare = Infinity) {
    const { body } = this.pattern;
    const [bottom, top] = [body[0][0], body[body.length - 1][0]];
    const heights = this.near
      ? [...between(bottom, 1.05, bottom < 0.3 ? 8 : bottom < 0.6 ? 6 : 4), 1.12, 1.19, 1.26, 1.32, 1.36, 1.4, 1.435]
      : [...between(bottom, 1.05, bottom < 0.6 ? 3 : 2), 1.19, 1.31, 1.4, 1.435];
    const columns = this.near ? 16 : 10;
    const covered = [...heights, top].filter((y) => y < bare);
    const edge = bare < top ? [bare] : [];
    const uncovered = [...edge, ...heights, top].filter((y) => y >= bare);
    const rows = [null, ...covered, ...edge, ...uncovered];
    this.sculpt.sheet(rows.length, columns, (r, c) => {
      const angle = (c / columns) * Math.PI * 2;
      const y = rows[r];
      const skin = r > covered.length + edge.length;
      if (y === null) {
        const lip = this.surface(angle, bottom);
        return {
          x: lip.x * 0.9,
          y: bottom + 0.05,
          z: lip.z * 0.9,
          tone: 0.16,
          dye: DYES.coat,
          pulls: trunkPulls(lip.x, bottom),
        };
      }
      const spot = this.surface(angle, y, skin ? -0.006 : 0);
      return {
        ...spot,
        tone: skin ? 1 : this.shade(y, angle),
        dye: skin ? DYES.skin : DYES.coat,
        pulls: trunkPulls(spot.x, y),
      };
    });
    return this;
  }

  lay(rows: readonly { y: number; from: number; to: number }[], columns: number, out: number, dye: number, tone: Tone) {
    this.sculpt.sheet(
      rows.length,
      columns,
      (r, c) => {
        const { y, from, to } = rows[r];
        const spot = this.surface(mix(from, to, c / (columns - 1)), y, out);
        return { ...spot, tone, dye, pulls: trunkPulls(spot.x, y) };
      },
      false
    );
    return this;
  }

  front() {
    const { neckline, collar, body } = this.pattern;
    const hem = body[0][0];
    if (!neckline) {
      if (this.near)
        this.lay(
          [hem + 0.01, 1.05, 1.44].map((y) => ({ y, from: -0.05, to: 0.05 })),
          2,
          0.004,
          1,
          0.62
        );
      return this;
    }
    const [half, foot] = neckline;
    const open = (y: number) => half * smooth(foot - 0.02, 1.47, y) ** 0.8;
    const heights = this.near ? between(foot, 1.468, 7) : [foot, ...[1.19, 1.31, 1.4].filter((y) => y > foot), 1.468];
    this.lay(
      heights.map((y) => ({ y, from: -open(y) - 0.04, to: open(y) + 0.04 })),
      this.near ? 5 : 3,
      0.006,
      DYES.shirt,
      0.96
    );
    if (this.near && collar === 'lapels') {
      this.lay(
        between(foot + 0.03, 1.46, 7).map((y) => {
          const wide = y > 1.43 ? 0.085 : mix(0.09, 0.05, smooth(foot, 1.42, y));
          return { y, from: -wide, to: wide };
        }),
        3,
        0.014,
        DYES.trim,
        1
      );
    }
    for (const side of [-1, 1]) {
      const rows = heights.map((y) => {
        const inner = open(y);
        const outer = inner + 0.06 + 0.3 * Math.sin(Math.PI * Math.min(1, ((y - foot) / (1.468 - foot)) * 0.86)) ** 1.5;
        return side > 0 ? { y, from: inner, to: outer } : { y, from: -outer, to: -inner };
      });
      this.lay(rows, 3, 0.017, DYES.coat, 1.12);
    }
    if (this.near) {
      this.lay(
        between(hem + 0.01, foot, 9).map((y) => ({ y, from: 0.05, to: 0.085 })),
        2,
        0.003,
        1,
        0.5
      );
      for (const y of [foot - 0.015, foot - 0.12, ...(hem < 0.6 ? [foot - 0.23] : [])]) {
        this.lay(
          [y - 0.011, y + 0.011].map((row) => ({ y: row, from: -0.045, to: 0.055 })),
          2,
          0.008,
          1,
          0.28
        );
      }
    }
    return this;
  }

  pockets(y: number, tall: number) {
    if (!this.near) return this;
    for (const side of [-1, 1]) {
      const [from, to] = side > 0 ? [0.62, 1.15] : [-1.15, -0.62];
      this.lay(
        [y, y + tall].map((row) => ({ y: row, from, to })),
        3,
        0.009,
        DYES.coat,
        0.86
      );
      this.lay(
        [y - 0.008, y].map((row) => ({ y: row, from, to })),
        3,
        0.004,
        DYES.coat,
        0.4
      );
    }
    return this;
  }

  belt(y: number, tall = 0.036, dye: number = DYES.coat, tone: Tone = 0.55) {
    const columns = this.near ? 16 : 10;
    this.sculpt.sheet(2, columns, (r, c) => {
      const spot = this.surface((c / columns) * Math.PI * 2, y + r * tall, 0.007);
      return { ...spot, tone, dye, pulls: trunkPulls(spot.x, spot.y) };
    });
    return this;
  }

  drape() {
    const rows = this.near ? 9 : 5;
    const columns = this.near ? 5 : 3;
    for (const back of [false, true]) {
      this.sculpt.sheet(
        rows,
        columns,
        (r, c) => {
          const up = r / (rows - 1);
          const across = c / (columns - 1);
          const low = back ? across : 1 - across;
          const y = mix(0.92, 1.45, up) - low * 0.14 * (1 - up * 0.7);
          const centre = mix(-1.15, 1.05, up ** 0.8);
          const angle = (back ? Math.PI - centre * 0.9 : centre) + (across - 0.5) * mix(1.5, 0.85, up);
          const fold = Math.sin(across * 9);
          const spot = this.surface(angle, y, 0.02 - 0.006 * up + 0.006 * fold);
          return { ...spot, tone: 0.94 + 0.1 * fold, dye: DYES.trim, pulls: trunkPulls(spot.x, y) };
        },
        false
      );
    }
    return this;
  }

  neck() {
    const heights = this.near ? [1.43, 1.48, 1.53, 1.58] : [1.43, 1.58];
    this.sculpt.sheet(heights.length, this.near ? 9 : 6, (r, c) => {
      const y = heights[r];
      const angle = (c / (this.near ? 9 : 6)) * Math.PI * 2;
      const wide = mix(0.056, 0.05, smooth(1.43, 1.53, y));
      return {
        x: Math.sin(angle) * wide,
        y,
        z: Math.cos(angle) * wide - 0.018 + (y - 1.45) * 0.14,
        tone: 0.78 - 0.24 * smooth(1.5, 1.58, y) * Math.max(0, Math.cos(angle)) - 0.3 * smooth(1.47, 1.43, y),
        dye: DYES.skin,
        pulls: [[CHEST, 1]],
      };
    });
    return this;
  }

  collar() {
    const { collar } = this.pattern;
    if (this.near && collar === 'lapels') this.band();
    const columns = this.near ? 13 : 7;
    const gap = collar === 'lapels' ? 0.55 : collar === 'stand' ? 0.16 : 0.02;
    const dye = collar === 'high' ? DYES.shirt : DYES.coat;
    const section: readonly (readonly [number, number, number, number])[] =
      collar === 'lapels'
        ? [
            [1.425, 0.116, 0.088, 1.02],
            [1.494, 0.075, 0.07, 1.14],
            [1.486, 0.064, 0.06, 0.6],
          ]
        : collar === 'stand'
          ? [
              [1.45, 0.096, 0.09, 0.9],
              [1.53, 0.088, 0.086, 1.1],
              [1.525, 0.074, 0.072, 0.42],
            ]
          : collar === 'high'
            ? [
                [1.448, 0.09, 0.074, 0.9],
                [1.532, 0.066, 0.068, 1.1],
                [1.528, 0.057, 0.058, 0.5],
              ]
            : [
                [1.452, 0.106, 0.076, 1],
                [1.49, 0.066, 0.058, 1.1],
                [1.485, 0.056, 0.05, 0.6],
              ];
    this.sculpt.sheet(
      section.length,
      columns,
      (r, c) => {
        const [y, wide, deep, tone] = section[r];
        const angle = mix(gap, Math.PI * 2 - gap, c / (columns - 1));
        const dip = collar === 'lapels' ? 0.028 * Math.max(0, Math.cos(angle)) : 0.012 * Math.cos(angle);
        return {
          x: Math.sin(angle) * wide,
          y: y - dip,
          z: Math.cos(angle) * deep - 0.012,
          tone,
          dye,
          pulls: [[CHEST, 1]],
        };
      },
      false
    );
    return this;
  }

  private band() {
    const columns = 9;
    this.sculpt.sheet(3, columns, (r, c) => {
      const angle = (c / columns) * Math.PI * 2;
      const wide = [0.066, 0.06, 0.05][r];
      return {
        x: Math.sin(angle) * wide,
        y: [1.44, 1.505, 1.498][r] - 0.024 * Math.max(0, Math.cos(angle)),
        z: Math.cos(angle) * wide - 0.012,
        tone: [0.8, 1.04, 0.5][r],
        dye: DYES.shirt,
        pulls: [[CHEST, 1]],
      };
    });
  }

  hood() {
    const [rows, columns] = this.near ? [7, 9] : [4, 6];
    this.sculpt.sheet(rows, columns, (r, c) => {
      const along = (r / (rows - 1) - 0.5) * 2;
      const angle = Math.PI - along * 1.9;
      const end = Math.max(0.05, Math.cos(along * 1.45));
      const turn = (c / columns) * Math.PI * 2;
      const [u, v] = [Math.sin(turn) * 0.05 * end, Math.cos(turn) * 0.056 * end];
      const reach = 0.108 + u;
      const sag = 0.03 * Math.cos(along * 1.5);
      return {
        x: Math.sin(angle) * reach,
        y: 1.485 - sag + v,
        z: Math.cos(angle) * reach * 0.95 - 0.02,
        tone: 0.92 + 0.16 * Math.cos(turn) - 0.4 * hill(Math.sin(turn), -1, 0.6),
        dye: DYES.coat,
        pulls: [[CHEST, 1]],
      };
    });
    return this;
  }
}
