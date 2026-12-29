import { flatUv, made, type Quad } from './front-shapes';
import type { Point } from './street-kit';

type Spot = readonly [x: number, y: number];

/** The outline must run anticlockwise and never turn inwards, because its front is one fan. */
export function raised(outline: readonly Spot[], out: number): Quad[] {
  const front = ([x, y]: Spot): Point => [x, y, out];
  const back = ([x, y]: Spot): Point => [x, y, 0];
  const [first] = outline;
  return [
    ...outline.slice(1, -1).map((from, i): Quad => {
      const to = front(outline[i + 2]);
      return [front(first), front(from), to, to];
    }),
    ...outline.map((from, i): Quad => {
      const to = outline[(i + 1) % outline.length];
      return [back(from), back(to), front(to), front(from)];
    }),
  ];
}

const JOINT = 0.008;

export function voussoir(radius: number, high: number, count: number) {
  const half = Math.PI / count / 2;
  const [low, top] = [radius, radius + high].map((r) => Math.tan(half) * r - JOINT);
  return made(
    raised(
      [
        [-low, 0],
        [low, 0],
        [top, high],
        [-top, high],
      ],
      1
    ),
    flatUv
  );
}
