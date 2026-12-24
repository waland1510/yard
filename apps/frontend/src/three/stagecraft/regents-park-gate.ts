import type { UvRect } from '../mesh-batch';
import type { StreetKit } from '../street-kit';

const [HALF, TALL, DEPTH] = [3.5, 0.86, -9.95];
const BENDS = 28;

export const gateArch = (x: number) => 5.3 - 0.091 * x * x;

/** Bends a flat picture along the iron arch, where London's nameplate was. */
export function gateName(kit: StreetKit, [u0, v0, u1, v1]: UvRect) {
  for (let i = 0; i < BENDS; i++) {
    const [a, b] = [i, i + 1].map((k) => k / BENDS);
    const [x0, x1] = [a, b].map((t) => (t * 2 - 1) * HALF);
    const [y0, y1] = [gateArch(x0) - TALL / 2, gateArch(x1) - TALL / 2];
    const cell = [u0 + (u1 - u0) * a, v0, u0 + (u1 - u0) * b, v1] as const;
    kit.sheet('pane', 0xffffff, [x0, y0, DEPTH], [x1 - x0, y1 - y0, 0], [0, TALL, 0], 0xffffff, cell);
  }
}
