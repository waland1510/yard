import { CROWN, skullPoint } from './figure-heads';
import { type Grain, mix, Sculpt, smooth, type Tone } from './figure-sculpt';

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
      [0.126, 0.002, tone ?? 0.7],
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
      [0.096, 0.004, 0.55],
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
    const out = r === 0 ? 0.003 : 0.016 * Math.sin(Math.PI * Math.min(1, up * 1.5 + 0.18)) + 0.022 * ahead * (1 - up);
    const shrink = Math.cos((up * Math.PI) / 2) ** 0.62;
    return {
      x: Math.sin(angle) * (0.081 + out) * shrink,
      y: r === 0 ? 0.118 : mix(0.13, 0.216, Math.sin((up * Math.PI) / 2)) - 0.026 * ahead * up,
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
        return {
          x: Math.sin(angle) * (0.083 + out * 0.4),
          y: 0.13 - 0.016 * far - 0.02 * Math.sin(angle) ** 2 - (face ? 0.004 : 0),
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
      const shrink = Math.cos((up * Math.PI) / 2) ** 0.72 * (1 - vent * 0.05);
      return {
        x: Math.sin(angle) * (r === 0 ? 0.08 : 0.094) * shrink,
        y: r === 0 ? 0.112 : mix(0.112 - 0.012 * Math.cos(angle), 0.236, Math.sin((up * Math.PI) / 2)),
        z: Math.cos(angle) * (r === 0 ? 0.1 : 0.124) * shrink - 0.012,
        tone: r === 0 ? 0.3 : 1.05 - vent * 0.9,
      };
    })
    .finish();
}

export function cowl(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [10, 19] : [6, 10];
  return new Sculpt()
    .sheet(
      rows,
      columns,
      (r, c) => {
        const up = r / (rows - 1);
        const open = mix(0.05, 0.95, smooth(0.2, 0.42, up)) * (1 - smooth(0.74, 0.9, up));
        const angle = mix(open, Math.PI * 2 - open, c / (columns - 1));
        const y = mix(-0.155, CROWN + 0.014, up ** 0.9) - (r === rows - 1 ? 0.006 : 0);
        const fold = 1 + 0.03 * Math.sin(angle * 5 + up * 7) * (1 - up);
        if (up < 0.42) {
          const wide = mix(0.13, 0.082, smooth(0, 0.42, up)) * fold;
          return {
            x: Math.sin(angle) * wide,
            y,
            z: Math.cos(angle) * wide * mix(0.82, 1.02, up / 0.42) + mix(-0.02, 0.002, up / 0.42),
            tone: 0.84 + 0.14 * Math.sin(angle * 5 + up * 7),
          };
        }
        const [x, , z] = r === rows - 1 ? [0, 0, -0.01] : skullPoint(angle, Math.min(y, CROWN - 0.012), 0.017);
        return { x: x * fold, y, z: z * fold, tone: 1 - 0.1 * (c === 0 || c === columns - 1 ? 1 : 0) };
      },
      false
    )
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
