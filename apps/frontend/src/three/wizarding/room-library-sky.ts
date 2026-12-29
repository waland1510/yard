import { line, oval, type Spot, tone } from '../painted-people';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';

export const FIELD = { wide: 2.37, tall: 1.48 };
const NIGHT = '#39499c';
const PALE = '#d9d0f2';

export type Sign = 'kettle' | 'glove' | 'snail';
export const NAMED_AT: Record<Sign, number> = { kettle: 0.14, glove: 0.075, snail: 0.17 };

interface Constellation {
  drawing: readonly (readonly Spot[])[];
  lines: readonly (readonly Spot[])[];
  stars: readonly (readonly [x: number, y: number, size: number])[];
}

const coil = ([x, y]: Spot, from: number, size: number, turns: number, steps: number): Spot[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const [share, turn] = [1 - i / steps, from + (i / steps) * turns * Math.PI * 2];
    return [x + Math.cos(turn) * size * (0.12 + 0.88 * share), y + Math.sin(turn) * size * (0.12 + 0.88 * share)];
  });

export const SIGNS: Record<Sign, Constellation> = {
  kettle: {
    drawing: [
      [
        [-0.36, 0.3],
        [0.28, 0.3],
        [0.44, 0.5],
        [0.4, 0.76],
        [0.24, 0.94],
        [-0.24, 0.96],
        [-0.44, 0.76],
        [-0.48, 0.5],
        [-0.36, 0.3],
      ],
      [
        [0.43, 0.56],
        [0.62, 0.68],
        [0.72, 0.92],
        [0.84, 0.98],
        [0.74, 1.02],
        [0.6, 0.88],
        [0.41, 0.74],
      ],
      [
        [-0.32, 0.9],
        [-0.42, 1.14],
        [-0.22, 1.33],
        [0.06, 1.37],
        [0.32, 1.26],
        [0.32, 0.88],
      ],
      [
        [-0.18, 0.96],
        [-0.12, 1.05],
        [0.12, 1.04],
        [0.18, 0.95],
      ],
    ],
    lines: [
      [
        [-0.36, 0.3],
        [0.28, 0.3],
        [0.42, 0.62],
        [0.24, 0.94],
        [-0.24, 0.96],
        [-0.46, 0.62],
        [-0.36, 0.3],
      ],
      [
        [0.42, 0.62],
        [0.64, 0.78],
        [0.8, 1.0],
      ],
      [
        [-0.24, 0.96],
        [-0.36, 1.2],
        [0.06, 1.37],
        [0.32, 1.2],
        [0.24, 0.94],
      ],
    ],
    stars: [
      [-0.36, 0.3, 0.9],
      [0.28, 0.3, 0.7],
      [0.42, 0.62, 1],
      [0.24, 0.94, 0.7],
      [-0.24, 0.96, 0.8],
      [-0.46, 0.62, 0.7],
      [0.64, 0.78, 0.6],
      [0.8, 1.0, 1.3],
      [-0.36, 1.2, 0.6],
      [0.06, 1.37, 1],
      [0.32, 1.2, 0.6],
    ],
  },
  glove: {
    drawing: [
      [
        [-0.3, 0.2],
        [0.24, 0.17],
        [0.27, 0.4],
        [0.5, 0.56],
        [0.62, 0.78],
        [0.53, 0.86],
        [0.27, 0.68],
        [0.31, 1.06],
        [0.21, 1.13],
        [0.13, 1.06],
        [0.1, 0.8],
        [0.08, 1.21],
        [-0.02, 1.28],
        [-0.1, 1.2],
        [-0.09, 0.8],
        [-0.17, 1.13],
        [-0.27, 1.18],
        [-0.33, 1.08],
        [-0.24, 0.74],
        [-0.39, 0.94],
        [-0.49, 0.96],
        [-0.51, 0.86],
        [-0.31, 0.44],
        [-0.3, 0.2],
      ],
      [
        [-0.31, 0.33],
        [0.25, 0.3],
      ],
    ],
    lines: [
      [
        [-0.3, 0.2],
        [0.24, 0.17],
        [0.27, 0.44],
        [0.57, 0.8],
        [0.27, 0.68],
        [0.21, 1.1],
        [0.1, 0.8],
        [-0.02, 1.25],
        [-0.09, 0.8],
        [-0.26, 1.15],
        [-0.24, 0.74],
        [-0.47, 0.93],
        [-0.3, 0.46],
        [-0.3, 0.2],
      ],
    ],
    stars: [
      [-0.3, 0.2, 0.9],
      [0.24, 0.17, 0.8],
      [0.27, 0.44, 0.6],
      [0.57, 0.8, 1.2],
      [0.21, 1.1, 0.8],
      [-0.02, 1.25, 1.1],
      [-0.26, 1.15, 0.8],
      [-0.47, 0.93, 0.9],
      [-0.3, 0.46, 0.6],
      [0.0, 0.8, 0.5],
    ],
  },
  snail: {
    drawing: [
      [
        [-1.06, 0.36],
        [-0.7, 0.44],
        [-0.36, 0.42],
        [0.2, 0.44],
        [0.62, 0.52],
        [0.8, 0.74],
        [0.94, 0.8],
        [1.02, 0.7],
        [0.96, 0.52],
        [0.78, 0.38],
        [0.3, 0.32],
        [-1.06, 0.36],
      ],
      [
        [0.86, 0.78],
        [0.84, 1.02],
      ],
      [
        [0.95, 0.79],
        [1.02, 1.0],
      ],
      coil([-0.5, 0.7], -1.9, 0.32, 1.9, 34),
    ],
    lines: [
      [
        [-1.06, 0.36],
        [-0.5, 0.38],
        [0.12, 0.38],
        [0.66, 0.46],
        [0.92, 0.72],
        [0.84, 1.02],
      ],
      [
        [0.92, 0.72],
        [1.02, 1.0],
      ],
      [
        [-0.5, 0.38],
        [-0.2, 0.62],
        [-0.36, 0.96],
        [-0.72, 0.92],
        [-0.76, 0.58],
        [-0.48, 0.68],
      ],
    ],
    stars: [
      [-1.06, 0.36, 0.8],
      [-0.5, 0.38, 0.7],
      [0.12, 0.38, 0.9],
      [0.66, 0.46, 0.7],
      [0.92, 0.72, 1.2],
      [0.84, 1.02, 0.7],
      [1.02, 1.0, 0.7],
      [-0.2, 0.62, 0.7],
      [-0.36, 0.96, 0.9],
      [-0.72, 0.92, 0.7],
      [-0.76, 0.58, 0.6],
      [-0.48, 0.68, 1.1],
    ],
  },
};

const CLOUDS = [
  [138, 104, 206, 0.24],
  [70, 140, 206, 0.24],
  [176, 104, 170, 0.16],
] as const;

export function paintField(ctx: Ctx, seed: number, [wide, tall]: readonly [number, number], sign?: Sign) {
  const rng = makeRng(seed);
  ctx.fillStyle = NIGHT;
  ctx.fillRect(-wide / 2, 0, wide, tall);
  for (let i = 0; i < 24; i++) {
    const size = (0.14 + rng() * 0.3) * Math.min(1, tall);
    const [x, y] = [(rng() - 0.5) * (wide - size * 2), size + rng() * (tall - size * 2)];
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, size);
    const [r, g, b, most] = CLOUDS[i % CLOUDS.length];
    cloud.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${most})`);
    cloud.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = cloud;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  for (let i = 0; i < wide * tall * 62; i++) {
    const size = 0.0028 + rng() ** 3 * 0.0062;
    const at: Spot = [(rng() - 0.5) * (wide - 0.03), 0.015 + rng() * (tall - 0.03)];
    oval(ctx, tone('#fff1cf', 1, 0.45 + rng() * 0.5), at, size, size);
  }
  if (!sign) return;
  const { drawing, stars } = SIGNS[sign];
  for (const figure of drawing) line(ctx, tone(PALE, 1, 0.34), 0.022, figure);
  for (const [x, y, size] of stars) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 0.07 * size);
    halo.addColorStop(0, 'rgba(255, 232, 170, .8)');
    halo.addColorStop(1, 'rgba(255, 232, 170, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 0.08, y - 0.08, 0.16, 0.16);
    oval(ctx, '#fff3cf', [x, y], 0.012 * size, 0.012 * size);
  }
}
