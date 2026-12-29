import type * as THREE from 'three';
import { Sculpt } from './figure-sculpt';

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const kept = (make: () => Sculpt) => {
  let known: THREE.BufferGeometry | undefined;
  return () => {
    known ??= make().finish();
    return known;
  };
};

export const headForm = kept(() =>
  new Sculpt().tube(
    [
      { at: [0, 0.2, 0], rx: 0.075, ry: 0.075, tone: 0.62 },
      { at: [0, 0.215, 0], rx: 0.075, ry: 0.075, tone: 0.7 },
      { at: [0, 0.235, -0.005], rx: 0.044, ry: 0.048, tone: 0.72 },
      { at: [0, 0.29, -0.008], rx: 0.04, ry: 0.046, tone: 0.8 },
      { at: [0, 0.312, 0.012], rx: 0.058, ry: 0.07, tone: 0.9 },
      { at: [0, 0.36, 0.012], rx: 0.079, ry: 0.092 },
      { at: [0, 0.42, 0.006], rx: 0.088, ry: 0.101 },
      { at: [0, 0.475, 0], rx: 0.08, ry: 0.094 },
      { at: [0, 0.52, -0.004], rx: 0.046, ry: 0.054 },
      { at: [0, 0.532, -0.004], rx: 0, ry: 0 },
    ],
    12
  )
);

export const rolledTower = kept(() => {
  const [rows, columns] = [20, 12];
  return new Sculpt().sheet(rows, columns, (r, c) => {
    const up = r / (rows - 1);
    const turn = (c / columns) * TAU;
    const roll = Math.abs(Math.sin(up * Math.PI * 5 + turn * 0.5));
    const lean = 1 - up * 0.62;
    const wide = r === 0 ? 0.082 : r === rows - 1 ? 0 : (0.088 + 0.05 * roll) * lean + 0.012;
    const front = Math.max(0, Math.cos(turn));
    return {
      x: Math.sin(turn) * wide,
      y: 0.4 + up * 0.58 + front * 0.055 * (1 - up),
      z: Math.cos(turn) * wide * 1.1 - 0.022 + up * 0.03,
      tone: mix(0.5, 1.12, roll) * (c % 2 ? 1 : 0.9),
    };
  });
});

const parted = (y: number) => (y > 0.47 ? 0.12 : mix(1.05, 0.5, Math.max(0, (y - 0.4) / 0.07)));

export const rolledBob = kept(() => {
  const line = [
    [0.105, 0.252, 0.55],
    [0.142, 0.262, 0.8],
    [0.158, 0.29, 1.1],
    [0.138, 0.318, 1],
    [0.112, 0.35, 0.78],
    [0.108, 0.41, 0.9],
    [0.107, 0.46, 1],
    [0.096, 0.505, 1.12],
    [0.062, 0.542, 1.16],
    [0, 0.556, 1.1],
  ] as const;
  return new Sculpt().sheet(
    line.length,
    21,
    (r, c) => {
      const [wide, y, light] = line[r];
      const open = parted(y);
      const turn = mix(open, TAU - open, c / 20);
      return {
        x: Math.sin(turn) * wide,
        y: y + (r > 4 ? 0 : Math.cos(turn * 3) * 0.006),
        z: Math.cos(turn) * wide * 1.12 - 0.006,
        tone: light * (c % 2 ? 1 : 0.84),
      };
    },
    false
  );
});

export const ringlets = kept(() => {
  const sculpt = new Sculpt().sheet(6, 16, (r, c) => {
    const [wide, y, light] = [
      [0.092, 0.425, 0.6],
      [0.112, 0.44, 0.85],
      [0.112, 0.48, 1],
      [0.09, 0.525, 1.1],
      [0.05, 0.553, 1.14],
      [0, 0.562, 1.1],
    ][r];
    const turn = (c / 16) * TAU;
    return {
      x: Math.sin(turn) * wide,
      y: y + Math.max(0, Math.cos(turn)) * 0.03 * (1 - r / 5),
      z: Math.cos(turn) * wide * 1.12 - 0.008,
      tone: light * (c % 2 ? 1 : 0.86),
    };
  });
  const falls = 9;
  for (let k = 0; k < falls; k++) {
    const turn = mix(0.95, TAU - 0.95, k / (falls - 1));
    const [x, z] = [Math.sin(turn) * 0.108, Math.cos(turn) * 0.12 - 0.008];
    const long = 0.24 + (k % 2) * 0.05;
    sculpt.sheet(9, 5, (r, c) => {
      const down = r / 8;
      const around = (c / 5) * TAU;
      const wave = Math.sin(down * TAU * 2.6 + around + k);
      const wide = r === 0 || r === 8 ? 0 : 0.026 + 0.007 * wave;
      const sway = Math.sin(down * TAU * 1.3 + k) * 0.007;
      return {
        x: x * (1 + down * 0.16) + Math.sin(around) * wide + sway,
        y: 0.46 - down * long,
        z: z * (1 + down * 0.12) + Math.cos(around) * wide,
        tone: 0.86 + 0.3 * wave,
      };
    });
  }
  return sculpt;
});

const PLATFORM = 0.055;

const HIDE = [
  [0.036, 0.158, 0, 0, 0, 0.9],
  [0.038, 0.15, 0.026, 0.022, 0, 0.95],
  [0.041, 0.122, 0.041, 0.034, 0, 1.05],
  [0.046, 0.075, 0.045, 0.042, 4, 1.05],
  [0.06, 0.03, 0.04, 0.056, 18, 1],
  [0.084, -0.022, 0.038, 0.072, 46, 0.96],
  [0.14, -0.046, 0.037, 0.05, 78, 0.92],
  [0.2, -0.05, 0.042, 0.05, 90, 0.96],
  [0.3, -0.052, 0.054, 0.061, 90, 1.02],
  [0.4, -0.052, 0.059, 0.066, 90, 1.06],
  [0.425, -0.052, 0.063, 0.07, 90, 1.25],
  [0.445, -0.052, 0.063, 0.07, 90, 1.25],
  [0.445, -0.052, 0.054, 0.061, 90, 0.7],
  [0.34, -0.052, 0.046, 0.053, 90, 0.22],
  [0.33, -0.052, 0, 0, 90, 0.16],
] as const;

export const boot = kept(() =>
  new Sculpt().sheet(HIDE.length, 12, (r, c) => {
    const [y, z, rx, ry, lift, tone] = HIDE[r];
    const [turn, steep] = [(c / 12) * TAU, (lift * Math.PI) / 180];
    const over = Math.cos(turn) * ry;
    return {
      x: Math.sin(turn) * rx,
      y: PLATFORM + Math.max(0.001, y - 0.004 + over * Math.cos(steep)),
      z: z + over * Math.sin(steep),
      tone,
    };
  })
);

const FOOTPRINT = [
  [0, 0.172],
  [0.026, 0.162],
  [0.045, 0.125],
  [0.049, 0.078],
  [0.04, 0.02],
  [0.036, -0.035],
  [0.04, -0.085],
  [0.028, -0.112],
  [0, -0.12],
] as const;

export const bootSole = kept(() => {
  const outline = [
    ...FOOTPRINT,
    ...FOOTPRINT.slice(1, -1)
      .map(([x, z]) => [-x, z] as const)
      .reverse(),
  ];
  const slab = (sculpt: Sculpt, low: number, high: number, near: number, far: number) =>
    sculpt.sheet(4, outline.length, (r, c) => {
      const [x, z] = outline[c];
      const wide = r === 0 || r === 3 ? 0 : 1;
      return {
        x: x * wide,
        y: r < 2 ? low : high,
        z: Math.min(near, Math.max(far, z)) * wide + (1 - wide) * ((near + far) / 2),
        tone: r < 2 ? 0.8 : 1.1,
      };
    });
  const sole = slab(new Sculpt(), 0, PLATFORM * 0.72, 0.172, 0.0);
  slab(sole, 0, PLATFORM * 0.72, -0.045, -0.12);
  return slab(sole, PLATFORM * 0.7, PLATFORM + 0.008, 0.172, -0.12);
});

export const bootLaces = kept(() => {
  const spots = [
    [0.115, 0.018],
    [0.15, 0.012],
    [0.19, 0.005],
    [0.23, 0.008],
    [0.275, 0.012],
    [0.32, 0.016],
  ] as const;
  const lace = new Sculpt();
  for (const [i, [y, z]] of spots.entries()) {
    if (i === 0) continue;
    const [below, behind] = spots[i - 1];
    for (const side of [-1, 1])
      lace.bar(
        [side * 0.019, PLATFORM + below, behind + 0.001],
        [-side * 0.021, PLATFORM + y, z + 0.001],
        0.0036,
        0.0036,
        4
      );
  }
  for (const side of [-1, 1])
    lace.bar([0, PLATFORM + 0.32, 0.02], [side * 0.04, PLATFORM + 0.29, 0.03], 0.006, 0.003, 4);
  return lace;
});

export const prizeCup = kept(() => {
  const line = [
    [0.17, 0, 0.7],
    [0.17, 0.03, 1],
    [0.11, 0.06, 1.1],
    [0.045, 0.13, 0.85],
    [0.034, 0.24, 1],
    [0.055, 0.28, 1.15],
    [0.034, 0.32, 0.85],
    [0.1, 0.4, 0.8],
    [0.19, 0.52, 1],
    [0.215, 0.68, 1.12],
    [0.2, 0.82, 1],
    [0.235, 0.92, 1.2],
    [0.22, 0.925, 1.1],
    [0.18, 0.8, 0.45],
    [0.17, 0.6, 0.3],
    [0, 0.55, 0.25],
  ] as const;
  const cup = new Sculpt().tube(
    line.map(([r, y, tone]) => ({ at: [0, y, 0] as const, rx: r, ry: r, tone })),
    12
  );
  for (const side of [-1, 1])
    cup.sheet(8, 4, (r, c) => {
      const swing = mix(-1.9, 1.7, r / 7);
      const [x, y] = [0.2 + Math.cos(swing) * 0.13, 0.69 + Math.sin(swing) * 0.15];
      const around = (c / 4) * TAU;
      const thick = 0.017 + 0.008 * Math.cos(swing);
      const out = Math.cos(around) * thick;
      return {
        x: side * (x + Math.cos(swing) * out),
        y: y + Math.sin(swing) * out,
        z: Math.sin(around) * thick,
        tone: 0.95,
      };
    });
  return cup;
});
