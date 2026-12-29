import { CROWN, skullPoint } from './figure-heads';
import { type Grain, hill, mix, Sculpt, type Spot, smooth, type Tone } from './figure-sculpt';

type Ring = readonly [y: number, out: number, tone: Tone];

function fitted(
  sculpt: Sculpt,
  rings: readonly Ring[],
  columns: number,
  bend: (angle: number, ring: number) => number = () => 0
) {
  return sculpt.sheet(rings.length, columns, (r, c) => {
    const [y, out, tone] = rings[r];
    const angle = (c / columns) * Math.PI * 2;
    const closed = out <= -0.08;
    return {
      x: closed ? 0 : Math.sin(angle) * (0.084 + out),
      y: y + bend(angle, r),
      z: (closed ? 0 : Math.cos(angle) * (0.106 + out)) - 0.007,
      tone,
    };
  });
}

const around2 = (grain: Grain) => (grain === 'near' ? 20 : 10);

const LINED = -0.045;

export function bowler(grain: Grain) {
  const sculpt = fitted(
    new Sculpt(),
    [
      [0.128, 0.004, 0.45],
      [0.15, 0.0045, 0.45],
      [0.151, 0.003, 1],
      [0.19, 0.003, 1],
      [0.222, -0.01, 1.04],
      [0.243, -0.035, 1.08],
      [0.25, -0.08, 1.1],
    ],
    around2(grain)
  );
  return brimmed(sculpt, grain, 0.052, 0.02, 0.012);
}

function brimmed(sculpt: Sculpt, grain: Grain, wide: number, curl: number, dip: number, tone?: Tone) {
  const tilt = (angle: number, ring: number) =>
    ring === 0 || ring === 3 ? 0 : curl * Math.abs(Math.sin(angle)) ** 2 - dip * Math.cos(angle) ** 2;
  return fitted(
    sculpt,
    [
      [0.126, LINED, tone ?? 0.7],
      [0.126, wide, tone ?? 0.78],
      [0.131, wide, tone ?? 1.08],
      [0.131, 0.002, tone ?? 0.95],
    ],
    around2(grain),
    tilt
  ).finish();
}

/** Its colours are in the tones, so its piece has to be white. */
export function topHat(grain: Grain) {
  const [silk, ribbon]: Tone[] = [
    [0.016, 0.015, 0.02],
    [0.3, 0.035, 0.06],
  ];
  const sculpt = fitted(
    new Sculpt(),
    [
      [0.128, 0.004, ribbon],
      [0.16, 0.0045, ribbon],
      [0.161, 0.002, silk],
      [0.21, -0.001, silk],
      [0.26, 0.003, silk],
      [0.292, 0.009, silk],
      [0.296, 0.003, silk],
      [0.297, -0.08, silk],
    ],
    around2(grain)
  );
  return brimmed(sculpt, grain, 0.05, 0.022, 0.008, silk);
}

export function brim(grain: Grain) {
  const pinch = (angle: number, ring: number) =>
    ring < 4 ? 0 : -0.022 * Math.max(0, Math.cos(angle)) ** 3 - (ring >= 6 ? 0.012 : 0);
  const sculpt = fitted(
    new Sculpt(),
    [
      [0.128, 0.004, 0.4],
      [0.154, 0.0035, 0.4],
      [0.155, 0.001, 1],
      [0.19, -0.006, 1],
      [0.224, -0.014, 1.05],
      [0.234, -0.026, 1.08],
      [0.226, -0.08, 0.86],
    ],
    around2(grain),
    pinch
  );
  return brimmed(sculpt, grain, 0.068, 0.016, 0.02);
}

export function beanie(grain: Grain) {
  const columns = around2(grain);
  const rib = (angle: number, ring: number) => (ring < 3 ? 0.0012 * Math.cos(angle * 10) : 0);
  const sculpt = fitted(
    new Sculpt(),
    [
      [0.1, LINED, 0.4],
      [0.095, 0.0125, 0.85],
      [0.139, 0.0135, 0.95],
      [0.141, 0.006, 0.62],
      [0.175, 0.003, 1],
      [0.206, -0.018, 1.03],
      [0.222, -0.05, 1.05],
      [0.226, -0.08, 1.05],
    ],
    columns,
    (angle, ring) => rib(angle, ring) + 0.018 * Math.max(0, -Math.cos(angle)) * (ring < 4 ? -1 : 0)
  );
  return sculpt.finish();
}

export function cap(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [6, 18] : [4, 10];
  const sculpt = new Sculpt().sheet(rows + 1, columns, (r, c) => {
    const angle = (c / columns) * Math.PI * 2;
    const up = Math.max(0, r - 1) / (rows - 1);
    const ahead = Math.max(0, Math.cos(angle));
    const out = r === 0 ? LINED : 0.016 * Math.sin(Math.PI * Math.min(1, up * 1.5 + 0.18)) + 0.022 * ahead * (1 - up);
    const shrink = Math.cos((up * Math.PI) / 2) ** 0.62;
    return {
      x: Math.sin(angle) * (0.081 + out) * shrink,
      y: r === 0 ? 0.124 : mix(0.126, 0.216, Math.sin((up * Math.PI) / 2)) - 0.026 * ahead * up,
      z: Math.cos(angle) * (0.103 + out) * shrink - 0.006 + 0.012 * up,
      tone: r === 0 ? 0.5 : 0.96 + 0.06 * Math.sin(angle * 8) * (1 - up),
    };
  });
  return peak(sculpt, grain, 0.052).finish();
}

function peak(sculpt: Sculpt, grain: Grain, reach: number) {
  const columns = grain === 'near' ? 9 : 5;
  for (const face of [0, 1]) {
    sculpt.sheet(
      2,
      columns,
      (r, c) => {
        const angle = ((c / (columns - 1)) * 2 - 1) * 1.12;
        const far = face === 0 ? r : 1 - r;
        const out = 0.002 + reach * far * Math.cos(angle * 0.95);
        const crown = 0.004 + 0.022 * Math.cos(angle);
        const beyond = Math.max(0, out - crown);
        return {
          x: Math.sin(angle) * (0.083 + out * 0.4),
          y: 0.134 - 0.55 * beyond - (face ? 0.004 : 0),
          z: Math.cos(angle) * (0.106 + out) - 0.004,
          tone: face ? 0.4 : 0.85,
        };
      },
      false
    );
  }
  return sculpt;
}

export function helmet(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [8, 20] : [5, 10];
  return new Sculpt()
    .sheet(rows + 1, columns, (r, c) => {
      const angle = (c / columns) * Math.PI * 2;
      const up = Math.max(0, r - 1) / (rows - 1);
      const vent = Math.max(0, Math.cos(angle * 5)) ** 2 * Math.sin(Math.PI * up) ** 2;
      const shrink = Math.cos((up * Math.PI) / 2) ** 0.72 * (1 - vent * 0.08);
      return {
        x: Math.sin(angle) * (r === 0 ? 0.04 : 0.094) * shrink,
        y: r === 0 ? 0.118 : mix(0.112 - 0.012 * Math.cos(angle), 0.236, Math.sin((up * Math.PI) / 2)),
        z: Math.cos(angle) * (r === 0 ? 0.06 : 0.124) * shrink - 0.012,
        tone: r === 0 ? 0.3 : 1.05 - vent * 0.45,
      };
    })
    .finish();
}

type Lap = readonly [behind: number, out: number, tone: Tone];

interface Wrap {
  laps: readonly Lap[];
  columns: number;
  opening: readonly [brow: number, cheek: number, chin: number];
  shape: (at: { x: number; y: number; z: number; high: number; ahead: number }, lap: number) => Spot;
}

function wrapped(sculpt: Sculpt, { laps, columns, opening: [brow, cheek, chin], shape }: Wrap) {
  return sculpt.sheet(laps.length, columns, (r, c) => {
    const [behind, out, tone] = laps[r];
    const turn = (c / columns) * Math.PI * 2;
    const [up, side] = [Math.cos(turn), Math.sin(turn)];
    const edge = mix(cheek, up > 0 ? brow : chin, up * up);
    const away = mix(edge, Math.PI, behind);
    const [high, ahead] = [up * Math.sin(away), Math.cos(away)];
    const y = 0.062 + high * (high > 0 ? CROWN - 0.062 : 0.106);
    const [x, , z] = skullPoint(Math.atan2(side * Math.sin(away), ahead), Math.max(y, 0.012), out);
    const [px, py, pz] = shape({ x, y: y + out * high, z, high, ahead }, r);
    return { x: px, y: py, z: pz, tone };
  });
}

export function hood(grain: Grain) {
  const near = grain === 'near';
  const laps: readonly Lap[] = near
    ? [
        [0, 0.0015, 0.24],
        [0.08, 0.02, 0.2],
        [-0.03, 0.03, 0.42],
        [-0.045, 0.036, 0.95],
        [-0.02, 0.043, 1.12],
        [0.2, 0.036, 0.98],
        [0.44, 0.037, 1.03],
        [0.59, 0.041, 1],
        [0.74, 0.043, 0.98],
        [1, 0.044, 1],
      ]
    : [
        [0, 0.002, 0.24],
        [-0.04, 0.034, 0.7],
        [0.05, 0.042, 1.06],
        [0.48, 0.047, 1],
        [1, 0.045, 0.98],
      ];
  return wrapped(new Sculpt(), {
    laps,
    columns: near ? 16 : 9,
    opening: [0.62, 1.08, 1.42],
    shape: ({ x, y, z, high, ahead }, lap) => {
      const low = Math.max(0, -high);
      const crease = near && lap > 3 ? 1 + 0.02 * Math.sin(high * 9 + ahead * 5) : 1;
      const flare = 0.36 * smooth(0.1, 1, low) * smooth(0.25, -0.5, ahead);
      return [
        x * crease * (1 + 0.1 * low + flare),
        y - 0.055 * low ** 2 * (lap > 2 ? 1 : 0.4),
        z * crease * (ahead > 0 ? 1 - 0.2 * low : 1 + 0.1 * low + flare),
      ];
    },
  }).finish();
}

export function cowl(grain: Grain) {
  const near = grain === 'near';
  const laps: readonly Lap[] = near
    ? [
        [0, 0.001, 0.5],
        [-0.02, 0.0075, 0.92],
        [0.03, 0.0145, 1.1],
        [0.12, 0.012, 0.9],
        [0.36, 0.017, 1.02],
        [0.6, 0.021, 0.97],
        [0.79, 0.022, 1],
        [1, 0.02, 1],
      ]
    : [
        [0, 0.002, 0.6],
        [0.03, 0.0165, 1.06],
        [0.32, 0.024, 1],
        [0.66, 0.03, 1],
        [1, 0.022, 0.98],
      ];
  const sculpt = wrapped(new Sculpt(), {
    laps,
    columns: near ? 16 : 9,
    opening: [0.56, 1.12, 1.4],
    shape: ({ x, y, z, high }, lap) => [
      x * (1 + 0.12 * hill(y, 0.066, 0.045) * hill(z, -0.012, 0.055) * Math.min(1, lap / 3)),
      y - 0.012 * Math.max(0, -high),
      z,
    ],
  });
  const drape: readonly (readonly [y: number, wide: number, deep: number, back: number, tone: number])[] = near
    ? [
        [0.012, 0.072, 0.07, 0.016, 0.7],
        [-0.045, 0.09, 0.092, 0.014, 0.92],
        [-0.09, 0.134, 0.122, 0.018, 1.02],
        [-0.148, 0.188, 0.144, 0.022, 1.06],
        [-0.142, 0.172, 0.13, 0.022, 0.4],
      ]
    : [
        [0.012, 0.074, 0.072, 0.016, 0.8],
        [-0.07, 0.118, 0.112, 0.016, 0.96],
        [-0.148, 0.19, 0.146, 0.022, 1.02],
      ];
  const columns = near ? 15 : 8;
  return sculpt
    .sheet(drape.length, columns, (r, c) => {
      const [y, wide, deep, back, tone] = drape[r];
      const angle = (c / columns) * Math.PI * 2;
      const fold = Math.sin(angle * 5 + y * 26 + 0.8) * smooth(0, -0.1, y);
      const point = 0.035 * hill(angle, 0.35, 0.5) * smooth(-0.09, -0.14, y);
      return {
        x: Math.sin(angle) * wide * (1 + 0.035 * fold),
        y: y - point,
        z: Math.cos(angle) * deep * (1 + 0.05 * fold) - back + 0.012,
        tone: tone * (1 + 0.1 * fold),
      };
    })
    .finish();
}

export function wizard(grain: Grain) {
  const sculpt = fitted(
    new Sculpt(),
    [
      [0.122, 0.005, 0.4],
      [0.15, 0.002, 0.4],
      [0.151, 0, 1],
      [0.22, -0.026, 0.95],
      [0.29, -0.044, 1.05],
      [0.35, -0.056, 0.92],
      [0.4, -0.064, 1.05],
      [0.445, -0.071, 0.95],
      [0.47, -0.08, 1],
    ],
    around2(grain),
    (angle, ring) => 0.008 * ring * Math.sin(ring * 1.7 + angle) * 0.4
  );
  return brimmed(sculpt, grain, 0.075, 0.012, 0.014);
}
