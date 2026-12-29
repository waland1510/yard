import { makeRng, pickFloat } from '../rng';
import type { Outline } from './whirl-strides-cut';

type Point = readonly [x: number, y: number];

export const box = (w: number, h: number, x = 0, y = 0): Outline => [
  [x - w / 2, y],
  [x + w / 2, y],
  [x + w / 2, y + h],
  [x - w / 2, y + h],
];

export const disc = (r: number, x = 0, y = 0, many = 24): Outline =>
  Array.from({ length: many }, (_, i) => {
    const turn = (i / many) * Math.PI * 2;
    return [x + Math.cos(turn) * r, y + Math.sin(turn) * r];
  });

export const star = (r: number): Outline =>
  Array.from({ length: 10 }, (_, i) => {
    const turn = (i / 10 + 0.25) * Math.PI * 2;
    const far = i % 2 ? r * 0.46 : r;
    return [Math.cos(turn) * far, Math.sin(turn) * far];
  });

export type Gable = 'pointed' | 'stepped' | 'bell' | 'hipped' | 'spire';

export function house(gable: Gable, w: number, eaves: number, rise: number): Outline {
  const half = w / 2;
  const top = eaves + rise;
  const mirrored = (right: readonly Point[]): Outline => [
    ...right,
    ...right
      .filter(([x]) => x > 0)
      .map(([x, y]): Point => [-x, y])
      .reverse(),
  ];
  const walls: Point[] = [
    [half, 0],
    [half, eaves],
  ];
  if (gable === 'stepped') {
    const steps = 4;
    const stairs = Array.from({ length: steps }, (_, i): Point[] => {
      const x = half * (1 - i / steps);
      const [low, high] = [eaves + (rise * i) / steps, eaves + (rise * (i + 1)) / steps];
      return [
        [x, low],
        [x, high],
      ];
    });
    return mirrored([...walls.slice(0, 1), ...stairs.flat()]);
  }
  if (gable === 'bell') {
    const curve: Point[] = [
      [half + 0.1, eaves],
      [half + 0.06, eaves + 0.16],
      [half * 0.78, eaves + rise * 0.18],
      [half * 0.7, eaves + rise * 0.42],
      [half * 0.6, eaves + rise * 0.62],
      [half * 0.36, eaves + rise * 0.7],
      [half * 0.3, eaves + rise * 0.86],
      [half * 0.13, top],
    ];
    return mirrored([...walls, ...curve]);
  }
  if (gable === 'hipped') {
    const flue: Point[] = [
      [half * 0.72, eaves + rise * 0.62],
      [half * 0.72, top + 0.4],
      [half * 0.46, top + 0.4],
      [half * 0.46, eaves + rise * 0.8],
    ];
    return mirrored([...walls, [half + 0.16, eaves], ...flue, [half * 0.42, eaves + rise * 0.8]]);
  }
  if (gable === 'spire') {
    const cone: Point[] = [
      [half + 0.18, eaves],
      [half * 0.5, eaves + rise * 0.42],
      [half * 0.12, top],
      [half * 0.12, top + 0.25],
      [half * 0.26, top + 0.36],
      [half * 0.12, top + 0.48],
    ];
    return mirrored([...walls, ...cone, [0.0001, top + 0.8]]);
  }
  const over = half + 0.16;
  const slope = (x: number) => eaves + rise * (1 - x / over);
  const [out, in2] = [half * 0.66, half * 0.36];
  return [
    [half, 0],
    [half, eaves],
    [over, eaves],
    [out, slope(out)],
    [out, slope(in2) + 0.5],
    [in2, slope(in2) + 0.5],
    [in2, slope(in2)],
    [0, top],
    [-over, eaves],
    [-half, eaves],
    [-half, 0],
  ];
}

export function tree(kind: number, h: number, bumps: number): Outline {
  const trunk = h * 0.035 + 0.03;
  if (kind % 3 === 0) {
    const tiers = 4;
    const right = Array.from({ length: tiers }, (_, i): Point[] => {
      const wide = h * 0.24 * (1 - i / (tiers + 0.6));
      const y = h * (0.16 + (0.84 * i) / tiers);
      return [
        [wide, y],
        [wide * 0.42, y + (h * 0.84) / tiers],
      ];
    }).flat();
    right[right.length - 1] = [0.0001, h];
    return [
      [-trunk, 0],
      [trunk, 0],
      [trunk, h * 0.16],
      ...right,
      ...right.map(([x, y]): Point => [-x, y]).reverse(),
      [-trunk, h * 0.16],
    ];
  }
  const slim = kind % 3 === 1;
  const [wide, tall] = slim ? [h * 0.13, h * 0.44] : [h * 0.33, h * 0.33];
  const middle = h - tall;
  const crown = Array.from({ length: bumps * 2 + 1 }, (_, i): Point => {
    const turn = -Math.PI / 2 + 0.16 + (i / (bumps * 2)) * (Math.PI * 2 - 0.32);
    const swell = i % 2 ? 1.07 : 0.9;
    return [Math.cos(turn) * wide * swell, middle + Math.sin(turn) * tall * swell];
  });
  return [[-trunk, 0], [trunk, 0], ...crown];
}

export function contour(r: number, seed: number, many: number, stretch = 1): Outline {
  const rng = makeRng(seed);
  const waves = [2, 3, 5].map((k) => ({ k, much: pickFloat(rng, 0.03, 0.1) / Math.sqrt(k), at: rng() * 6.3 }));
  return Array.from({ length: many }, (_, i) => {
    const turn = (i / many) * Math.PI * 2;
    const swell = waves.reduce((sum, { k, much, at }) => sum + much * Math.sin(k * turn + at), 1);
    return [Math.cos(turn) * r * swell * stretch, Math.sin(turn) * r * swell];
  });
}

export function cloud(w: number, seed: number, bumps: number, points: number): Outline {
  const rng = makeRng(seed);
  const top: Point[] = [];
  for (let i = 0; i < bumps; i++) {
    const share = (i + 0.5) / bumps;
    const r = (w / bumps) * pickFloat(rng, 0.62, 0.82);
    const x = w / 2 - share * w;
    const y = w * 0.17 * Math.sin(share * Math.PI) * pickFloat(rng, 0.85, 1.25);
    for (let k = 0; k <= points; k++) {
      const turn = 0.12 * Math.PI + (k / points) * 0.76 * Math.PI;
      top.push([x + Math.cos(turn) * r, y + Math.sin(turn) * r]);
    }
  }
  const each = Math.max(2, Math.floor(points / 2));
  const under = Array.from({ length: bumps * each + 1 }, (_, i): Point => {
    const along = i / each;
    return [(along / bumps - 0.5) * w * 1.04, -w * 0.035 * Math.sin((along % 1) * Math.PI)];
  });
  return [...under, ...top];
}

export function strip(from: number, to: number, low: number, pitch: number, crest: readonly Point[]): Outline {
  const many = Math.round((to - from) / pitch);
  const top = Array.from({ length: many }, (_, i) => crest.map(([x, y]): Point => [from + (i + x) * pitch, y])).flat();
  return [[from, low], ...top, [to, low]];
}

export function skyline(from: number, to: number, seed: number, high: number): Outline {
  const rng = makeRng(seed);
  const top: Point[] = [];
  for (let x = from; x < to - 1; ) {
    const w = Math.min(pickFloat(rng, 2.2, 4.4), to - x);
    const eaves = high * pickFloat(rng, 0.6, 1);
    const rise = w * pickFloat(rng, 0.3, 0.75);
    top.push([x, eaves], [x + w / 2, eaves + rise], [x + w, eaves]);
    if (rng() < 0.3) {
      const y = eaves + rise * 0.5;
      top.splice(
        -1,
        0,
        [x + w * 0.72, y],
        [x + w * 0.72, y + rise * 0.7],
        [x + w * 0.84, y + rise * 0.7],
        [x + w * 0.84, y - rise * 0.2]
      );
    }
    x += w;
  }
  return [[from, -0.5], ...top, [to, -0.5]];
}

export function ridges(from: number, to: number, seed: number, high: number, many: number): Outline {
  const rng = makeRng(seed);
  const at = [rng() * 6.3, rng() * 6.3, rng() * 6.3];
  const top = Array.from({ length: many + 1 }, (_, i): Point => {
    const share = i / many;
    const turn = share * Math.PI * 2;
    const y = 1 + 0.34 * Math.sin(turn + at[0]) + 0.24 * Math.sin(2 * turn + at[1]) + 0.12 * Math.sin(5 * turn + at[2]);
    return [from + share * (to - from), high * y];
  });
  return [[from, -0.5], ...top, [to, -0.5]];
}

export function bunting(long: number, sag: number, pitch: number): Outline {
  const flags = Math.max(2, Math.round(long / pitch));
  const down = (share: number) => -sag * (1 - (2 * share - 1) ** 2);
  const cord = Array.from({ length: flags + 1 }, (_, i): Point => [(i / flags) * long, down(i / flags) + 0.05]);
  const under = Array.from({ length: flags }, (_, i): Point[] => {
    const [from, middle, to] = [0.08, 0.5, 0.92].map((off) => (i + off) / flags);
    return [
      [from * long, down(from) - 0.02],
      [middle * long, down(middle) - pitch * 0.72],
      [to * long, down(to) - 0.02],
    ];
  }).flat();
  return [...under, ...cord.reverse()];
}

export function chain(many: number, h: number): Outline {
  const half: Point[] = [
    [0.03, 0],
    [0.11, 0],
    [0.1, 0.3],
    [0.24, 0.32],
    [0.1, 0.66],
    [0.29, 0.56],
  ];
  const hands: Point[] = [
    [0.29, 0.62],
    [0.08, 0.76],
    [0.06, 0.79],
    [0.13, 0.86],
    [0.11, 0.96],
    [0.05, 1],
  ];
  const step = 0.58;
  const at = (i: number, [x, y]: Point): Point => [(i * step + x) * h, y * h];
  const under: Point[] = [];
  const over: Point[] = [];
  for (let i = 0; i < many; i++) {
    const left = half.map(([x, y]): Point => [-x, y]).reverse();
    under.push(...[...left, ...half].map((point) => at(i, point)));
    over.push(...[...hands.map(([x, y]): Point => [-x, y]), ...[...hands].reverse()].map((point) => at(i, point)));
  }
  return [...under, ...over.reverse()];
}

const FLEECE = 11;

export const sheep = (h: number, grazes: boolean): { fleece: Outline; face: Outline } => {
  const fleece = Array.from({ length: FLEECE * 2 }, (_, i): Point => {
    const turn = (i / (FLEECE * 2)) * Math.PI * 2;
    const swell = i % 2 ? 1.08 : 0.92;
    return [Math.cos(turn) * h * 0.62 * swell, h * 0.62 + Math.sin(turn) * h * 0.36 * swell];
  });
  const [x, y] = grazes ? [h * 0.86, h * 0.36] : [h * 0.8, h * 0.9];
  const face: Outline = [
    [-h * 0.36, 0],
    [-h * 0.28, 0],
    [-h * 0.28, h * 0.4],
    [h * 0.24, h * 0.4],
    [h * 0.24, 0],
    [h * 0.32, 0],
    [h * 0.34, h * 0.4],
    [x - h * 0.12, y - h * 0.1],
    [x + h * 0.14, y - h * 0.16],
    [x + h * 0.2, y - h * 0.02],
    [x + h * 0.02, y + h * 0.16],
    [x - h * 0.16, y + h * 0.2],
    [x - h * 0.13, y + h * 0.09],
    [-h * 0.36, h * 0.5],
  ];
  return { fleece, face };
};

export const cat = (h: number): Outline =>
  (
    [
      [-0.21, 0],
      [0.2, 0],
      [0.24, -0.16],
      [0.36, -0.34],
      [0.31, -0.46],
      [0.38, -0.5],
      [0.45, -0.34],
      [0.33, -0.12],
      [0.29, 0.14],
      [0.23, 0.36],
      [0.13, 0.56],
      [0.18, 0.68],
      [0.19, 0.82],
      [0.2, 1],
      [0.08, 0.89],
      [-0.06, 0.89],
      [-0.18, 1],
      [-0.17, 0.82],
      [-0.16, 0.68],
      [-0.11, 0.56],
      [-0.22, 0.36],
      [-0.28, 0.14],
    ] as const
  ).map(([x, y]) => [x * h, y * h]);

export const gull = (w: number): Outline =>
  (
    [
      [0, -0.06],
      [0.13, 0.02],
      [0.3, 0.13],
      [0.5, 0.02],
      [0.31, 0.21],
      [0.12, 0.12],
      [0.02, 0.05],
      [-0.02, 0.05],
      [-0.12, 0.12],
      [-0.31, 0.21],
      [-0.5, 0.02],
      [-0.3, 0.13],
      [-0.13, 0.02],
    ] as const
  ).map(([x, y]) => [x * w, y * w]);

export const tuft = (h: number): Outline => [
  [-h * 0.22, 0],
  [h * 0.22, 0],
  [h * 0.62, h * 0.72],
  [h * 0.16, h * 0.3],
  [h * 0.06, h],
  [-h * 0.08, h * 0.34],
  [-h * 0.5, h * 0.8],
];

export const bloom = (r: number, x: number, y: number): Outline =>
  Array.from({ length: 15 }, (_, i) => {
    const turn = (i / 15) * Math.PI * 2;
    const far = r * (0.76 + 0.3 * Math.cos(5 * turn));
    return [x + Math.sin(turn) * far, y + Math.cos(turn) * far];
  });

export const slab = (w: number, h: number): Outline => [
  [-w / 2, 0],
  [w / 2, 0],
  ...Array.from({ length: 9 }, (_, i): Point => {
    const turn = (i / 8) * Math.PI;
    return [(Math.cos(turn) * w) / 2, h - w / 2 + (Math.sin(turn) * w) / 2];
  }),
];

export const SEVEN: readonly Outline[] = [
  [
    [0.2, 0],
    [0.29, 0],
    [0.5, 1],
    [0.38, 1],
    [0.245, 0.26],
    [0.11, 1],
    [0, 1],
  ],
  box(0.12, 1, 0.66),
  box(0.12, 1, 0.92),
];
