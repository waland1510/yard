import type { UvRect } from '../mesh-batch';
import type { Point, StreetKit } from '../street-kit';

const [HALF, TALL, DEPTH] = [3.5, 0.86, -9.95];
const [BENDS, THICK, IRON] = [28, 0.07, 0x23272b];

export const gateArch = (x: number) => 5.3 - 0.091 * x * x;

export function gateName(kit: StreetKit, [u0, v0, u1, v1]: UvRect) {
  const u = (share: number) => u0 + (u1 - u0) * share;
  for (let i = 0; i < BENDS; i++) {
    const [a, b] = [i, i + 1].map((k) => k / BENDS);
    const [x0, x1] = [a, b].map((t) => (t * 2 - 1) * HALF);
    const [y0, y1] = [gateArch(x0) - TALL / 2, gateArch(x1) - TALL / 2];
    const [along, back]: [Point, Point] = [
      [x1 - x0, y1 - y0, 0],
      [x0 - x1, y0 - y1, 0],
    ];
    const up: Point = [0, TALL, 0];
    kit.sheet('pane', 0xffffff, [x0, y0, DEPTH], along, up, 0xffffff, [u(a), v0, u(b), v1]);
    kit.sheet('pane', 0xffffff, [x1, y1, DEPTH - THICK], back, up, 0xffffff, [u(1 - b), v0, u(1 - a), v1]);
    kit.sheet('solid', IRON, [x0, y0 + TALL, DEPTH], along, [0, 0, -THICK]);
    kit.sheet('solid', IRON, [x0, y0, DEPTH - THICK], along, [0, 0, THICK]);
  }
  for (const side of [-1, 1]) {
    const y = gateArch(HALF) - TALL / 2;
    kit.sheet('solid', IRON, [side * HALF, y, DEPTH - (side < 0 ? THICK : 0)], [0, 0, -side * THICK], [0, TALL, 0]);
  }
}
