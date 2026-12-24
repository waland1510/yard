import type * as THREE from 'three';
import { type Grain, mix, Sculpt, type Tone } from './figure-sculpt';

type Point = readonly [x: number, y: number, z: number];

/** Metres, for a roadster that heads along +x and stands on y = 0. */
export const WHEEL = 0.394;
export const AXLES = [-0.55, 0.59] as const;
export const CRANK = { x: -0.09, y: 0.4, reach: 0.172, side: 0.115 } as const;
export const SADDLE = { x: -0.33, y: 1.05 } as const;
export const GRIP = { x: 0.2, y: 1.19, side: 0.29 } as const;
export const BASKET = { x: 0.66, y: 0.915 } as const;

const TAU = Math.PI * 2;
const [STEEL, LEATHER, RUBBER, RUBY, BRASS]: Tone[] = [
  [0.5, 0.52, 0.55],
  [0.16, 0.062, 0.028],
  [0.02, 0.02, 0.022],
  [0.5, 0.01, 0.015],
  [0.55, 0.38, 0.13],
];

function pipe(sculpt: Sculpt, path: readonly Point[], r: number, sides: number, tone: Tone) {
  for (let i = 1; i < path.length; i++) sculpt.bar(path[i - 1], path[i], r, r, sides, tone);
}

function mudguard(sculpt: Sculpt, x: number, from: number, to: number, near: boolean, tone: Tone) {
  const steps = near ? 14 : 6;
  const profile = [
    [-0.034, -0.012],
    [-0.02, 0.004],
    [0.02, 0.004],
    [0.034, -0.012],
  ] as const;
  for (const under of [false, true]) {
    sculpt.sheet(
      steps,
      profile.length,
      (r, c) => {
        const angle = mix(from, to, r / (steps - 1));
        const [z, out] = profile[under ? c : profile.length - 1 - c];
        const wide = WHEEL + 0.024 + out - (under ? 0.003 : 0);
        return { x: x + Math.cos(angle) * wide, y: WHEEL + Math.sin(angle) * wide, z, tone: under ? RUBBER : tone };
      },
      false
    );
  }
}

export function townFrame(grain: Grain, paint: readonly [number, number, number]): THREE.BufferGeometry {
  const near = grain === 'near';
  const sides = near ? 8 : 5;
  const [back, front] = AXLES;
  const [neck, crown]: Point[] = [
    [0.44, 0.96, 0],
    [0.475, 0.78, 0],
  ];
  const hub: Point = [CRANK.x, CRANK.y, 0];
  const seat: Point = [-0.27, 0.9, 0];
  const casing: Tone = [paint[0] * 0.6, paint[1] * 0.6, paint[2] * 0.6];
  const sculpt = new Sculpt();
  pipe(sculpt, [crown, neck], 0.026, sides, paint);
  pipe(sculpt, [hub, seat], 0.02, sides, paint);
  pipe(sculpt, [[0.47, 0.81, 0], [0.33, 0.61, 0], [0.13, 0.465, 0], hub], 0.022, sides, paint);
  pipe(
    sculpt,
    [
      [0.455, 0.9, 0],
      [0.3, 0.72, 0],
      [0.09, 0.6, 0],
      [-0.165, 0.61, 0],
    ],
    0.016,
    sides,
    paint
  );
  pipe(sculpt, [seat, [SADDLE.x + 0.02, SADDLE.y - 0.04, 0]], 0.013, sides, STEEL);
  pipe(sculpt, [neck, [0.415, GRIP.y - 0.02, 0]], 0.014, sides, STEEL);
  for (const side of [1, -1]) {
    pipe(sculpt, [hub, [back, WHEEL, side * 0.055]], 0.01, sides, paint);
    pipe(sculpt, [seat, [back, WHEEL, side * 0.055]], 0.009, sides, paint);
    pipe(
      sculpt,
      [
        [0.476, 0.77, side * 0.03],
        [0.51, 0.62, side * 0.052],
        [front, WHEEL, side * 0.05],
      ],
      0.011,
      sides,
      paint
    );
    pipe(
      sculpt,
      [
        [0.415, GRIP.y - 0.02, 0],
        [0.43, GRIP.y + 0.015, side * 0.13],
        [0.34, GRIP.y + 0.01, side * 0.265],
        [GRIP.x + 0.07, GRIP.y, side * GRIP.side],
      ],
      0.011,
      sides,
      STEEL
    );
    sculpt.bar(
      [GRIP.x + 0.075, GRIP.y, side * GRIP.side],
      [GRIP.x - 0.06, GRIP.y - 0.01, side * (GRIP.side + 0.006)],
      0.016,
      0.017,
      sides,
      LEATHER
    );
    pipe(
      sculpt,
      [
        [-0.42, 0.835, side * 0.07],
        [-0.87, 0.835, side * 0.065],
      ],
      0.007,
      sides,
      STEEL
    );
    pipe(
      sculpt,
      [
        [-0.8, 0.835, side * 0.066],
        [back, WHEEL, side * 0.062],
      ],
      0.006,
      sides,
      STEEL
    );
  }
  for (const side of [1, -1]) {
    pipe(
      sculpt,
      [
        [0.45, 0.93, side * 0.02],
        [0.5, BASKET.y - 0.008, side * 0.09],
        [0.8, BASKET.y - 0.008, side * 0.09],
      ],
      0.007,
      sides,
      STEEL
    );
    pipe(
      sculpt,
      [
        [0.72, BASKET.y - 0.008, side * 0.09],
        [front, WHEEL, side * 0.062],
      ],
      0.006,
      sides,
      STEEL
    );
  }
  for (const x of near ? [-0.45, -0.55, -0.65, -0.75, -0.86] : [-0.5, -0.8]) {
    sculpt.bar([x, 0.837, -0.07], [x, 0.837, 0.07], 0.006, 0.006, 4, STEEL);
  }
  mudguard(sculpt, back, -0.25, 2.75, near, paint);
  mudguard(sculpt, front, 0.35, 2.6, near, paint);

  const [long, low] = near ? [16, 0.05] : [8, 0.05];
  const chain = Array.from({ length: long }, (_, i) => {
    const angle = (i / long) * TAU;
    const ahead = Math.cos(angle) > 0;
    return [
      (ahead ? CRANK.x : back) + Math.cos(angle) * (ahead ? 0.105 : 0.06),
      (ahead ? CRANK.y : WHEEL) + Math.sin(angle) * (ahead ? 0.105 : 0.06),
    ] as const;
  });
  sculpt.plate(chain, low, low + 0.026, 0.004, casing);

  sculpt.sheet(near ? 9 : 5, near ? 10 : 6, (r, c) => {
    const rows = near ? 8 : 4;
    const u = r / rows;
    const angle = (c / (near ? 10 : 6)) * TAU;
    const wide = 0.105 * Math.sin(Math.min(1, u * 1.25 + 0.05) * Math.PI * 0.5) * (1 - 0.78 * u ** 1.6) + 0.004;
    const closed = r === 0 || r === rows ? 0 : 1;
    return {
      x: SADDLE.x - 0.12 + 0.27 * u,
      y: SADDLE.y + 0.012 * Math.cos(u * 5) + Math.cos(angle) * (Math.cos(angle) > 0 ? 0.012 : 0.036) * closed,
      z: Math.sin(angle) * wide * closed,
      tone: LEATHER,
    };
  });
  return sculpt
    .ball(0.57, 0.86, 0, 0.045, 0.04, 0.04, near ? 10 : 6, near ? 7 : 4, STEEL)
    .ball(0.6, 0.86, 0, 0.022, 0.033, 0.033, 8, 5, [0.9, 0.86, 0.7])
    .ball(back - 0.405, 0.56, 0, 0.012, 0.022, 0.022, 6, 4, RUBY)
    .ball(0.385, GRIP.y + 0.03, 0.2, 0.025, 0.02, 0.025, near ? 8 : 5, near ? 5 : 3, BRASS)
    .finish();
}

export function townWheel(grain: Grain): THREE.BufferGeometry {
  const near = grain === 'near';
  const [steps, sides, spokes] = near ? [40, 6, 28] : [18, 4, 10];
  const sculpt = new Sculpt();
  for (const [wide, r, tone] of [
    [WHEEL - 0.018, 0.018, RUBBER],
    [WHEEL - 0.04, 0.011, STEEL],
  ] as const) {
    sculpt.sheet(steps + 1, sides, (row, c) => {
      const [turn, angle] = [((row % steps) / steps) * TAU, (c / sides) * TAU];
      const out = wide + Math.cos(angle) * r;
      return {
        x: Math.cos(turn) * out,
        y: Math.sin(turn) * out,
        z: Math.sin(angle) * r * (tone === STEEL ? 1.3 : 1),
        tone,
      };
    });
  }
  for (let i = 0; i < spokes; i++) {
    const turn = (i / spokes) * TAU;
    const from = turn + (i % 4 < 2 ? 0.9 : -0.9);
    const side = i % 2 ? 0.026 : -0.026;
    sculpt.bar(
      [Math.cos(from) * 0.02, Math.sin(from) * 0.02, side],
      [Math.cos(turn) * (WHEEL - 0.045), Math.sin(turn) * (WHEEL - 0.045), 0],
      near ? 0.0016 : 0.003,
      near ? 0.0016 : 0.003,
      3,
      STEEL
    );
  }
  return sculpt.bar([0, 0, -0.055], [0, 0, 0.055], 0.021, 0.021, near ? 10 : 6, STEEL).finish();
}

export function townPedal(grain: Grain): THREE.BufferGeometry {
  return new Sculpt()
    .block([0, -0.012, 0], [0.09, 0.024, 0.085], { tone: RUBBER, top: 1, belly: 0 })
    .bar([0, 0, -0.05], [0, 0, 0.05], 0.007, 0.007, grain === 'near' ? 6 : 4, STEEL)
    .finish();
}

export function wickerBasket(grain: Grain): THREE.BufferGeometry {
  const near = grain === 'near';
  const [weaves, columns] = near ? [11, 36] : [4, 12];
  const [height, wide, long] = [0.27, 0.185, 0.165];
  const [straw, dark]: [number, number, number][] = [
    [0.42, 0.24, 0.09],
    [0.2, 0.1, 0.035],
  ];
  const rows = [
    ...Array.from({ length: weaves }, (_, r) => ({ up: r / (weaves - 1), inside: false })),
    { up: 1.03, inside: false },
    { up: 1.0, inside: true },
    { up: 0.55, inside: true },
  ];
  const sculpt = new Sculpt().sheet(rows.length + 1, columns, (r, c) => {
    const { up, inside } = rows[Math.min(r, rows.length - 1)];
    const angle = (c / columns) * TAU;
    const shut = r === rows.length ? 0 : 1;
    const woven = near && !inside && up <= 1 ? 0.0045 * ((r + Math.floor(c / 2)) % 2 ? 1 : -1) : 0;
    const flare = mix(0.84, 1.03, up) - (inside ? 0.07 : 0);
    const round = 1 / (Math.abs(Math.cos(angle)) ** 3.2 + Math.abs(Math.sin(angle)) ** 3.2) ** (1 / 3.2);
    const k = mix(0.55, 1, woven > 0 ? 1 : 0.25) * (inside ? 0.4 : 1);
    return {
      x: Math.sin(angle) * round * (long * flare + woven) * shut,
      y: up * height,
      z: Math.cos(angle) * round * (wide * flare + woven) * shut,
      tone: [mix(dark[0], straw[0], k), mix(dark[1], straw[1], k), mix(dark[2], straw[2], k)],
    };
  });
  return sculpt.finish();
}
