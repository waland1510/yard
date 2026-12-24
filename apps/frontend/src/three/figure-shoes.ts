import { around, type Grain, type Pulls, Sculpt, type Spot, smooth } from './figure-sculpt';
import type { Prop } from './street-puppets';

interface Leather {
  dye?: number;
  pulls?: Pulls;
}

export function shoe(sculpt: Sculpt, near: boolean, [x, y, z]: Spot, side = 0, leather: Leather = {}) {
  const plan: readonly (readonly [z: number, half: number, tall: number])[] = near
    ? [
        [-0.072, 0, 0.05],
        [-0.066, 0.03, 0.074],
        [-0.02, 0.036, 0.092],
        [0.035, 0.036, 0.086],
        [0.085, 0.044, 0.062],
        [0.135, 0.046, 0.05],
        [0.178, 0.034, 0.038],
        [0.192, 0.018, 0.03],
        [0.194, 0, 0.022],
      ]
    : [
        [-0.07, 0, 0.06],
        [-0.02, 0.036, 0.09],
        [0.08, 0.045, 0.064],
        [0.15, 0.044, 0.046],
        [0.192, 0, 0.024],
      ];
  const section: readonly (readonly [across: number, up: number, tone: number])[] = near
    ? [
        [-0.98, 0, 0.22],
        [0.98, 0, 0.22],
        [1.08, 0.016, 0.3],
        [1, 0.022, 0.92],
        [0.78, 0.68, 1],
        [0, 1, 1.12],
        [-0.78, 0.68, 1],
        [-1, 0.022, 0.92],
        [-1.08, 0.016, 0.3],
      ]
    : [
        [-1, 0, 0.3],
        [1, 0, 0.3],
        [0.85, 0.66, 1],
        [0, 1, 1.1],
        [-0.85, 0.66, 1],
      ];
  return sculpt.sheet(plan.length, section.length, (r, c) => {
    const [ahead, half, tall] = plan[r];
    const [across, up, tone] = section[c];
    const lift = up <= 0.1 ? up : 0.022 + (up - 0.022) * tall;
    return { x: x + side * 0.05 * Math.max(0, ahead) + across * half, y: y + lift, z: z + ahead, tone, ...leather };
  });
}

export function shaft(sculpt: Sculpt, near: boolean, [x, up, z]: Spot, leather: (y: number) => Leather = () => ({})) {
  const rings: readonly (readonly [y: number, wide: number])[] = near
    ? [
        [0.05, 0.04],
        [0.12, 0.041],
        [0.24, 0.047],
        [0.335, 0.056],
        [0.33, 0.05],
      ]
    : [
        [0.05, 0.041],
        [0.33, 0.056],
      ];
  const columns = near ? 8 : 6;
  return sculpt.sheet(rings.length, columns, (r, c) => {
    const [y, wide] = rings[r];
    const angle = (c / columns) * Math.PI * 2;
    const [u, v] = around([y, wide, wide, wide + 0.012 * smooth(0.1, 0.3, y)], angle, 1);
    return { x: x + u, y: up + y, z: z + v, tone: r === 4 ? 0.3 : 0.95, ...leather(y) };
  });
}

/** The origin is the ankle, 0.08 above the sole. */
export const footwear = (name: string, extra: (sculpt: Sculpt, near: boolean) => unknown = () => undefined): Prop => ({
  name,
  model: (grain: Grain) => {
    const near = grain === 'near';
    const sculpt = shoe(new Sculpt(), near, [0, -0.08, 0.01]);
    extra(sculpt, near);
    return sculpt.finish();
  },
});
