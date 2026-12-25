export type Flat = readonly [x: number, y: number];
export type Drawing = readonly (readonly Flat[])[];

/** A running fox, about one unit long, nose to the right. */
export const FOX: Drawing = [
  [
    [0.5, 0.06],
    [0.42, 0.14],
    [0.37, 0.27],
    [0.32, 0.16],
    [0.22, 0.13],
    [0.05, 0.14],
    [-0.12, 0.13],
    [-0.24, 0.1],
    [-0.36, 0.17],
    [-0.52, 0.2],
    [-0.62, 0.13],
    [-0.5, 0.05],
    [-0.36, 0.02],
    [-0.26, 0],
  ],
  [
    [0.5, 0.06],
    [0.38, 0.02],
    [0.29, 0],
    [0.24, -0.04],
    [0.36, -0.13],
    [0.47, -0.15],
  ],
  [
    [0.24, -0.04],
    [0.18, -0.06],
    [0.24, -0.17],
    [0.34, -0.24],
  ],
  [
    [0.18, -0.06],
    [0.02, -0.03],
    [-0.1, -0.04],
    [-0.2, -0.14],
    [-0.34, -0.2],
  ],
  [
    [-0.26, 0],
    [-0.27, -0.08],
    [-0.38, -0.1],
    [-0.48, -0.18],
  ],
  [
    [0.4, 0.09],
    [0.42, 0.09],
  ],
];

/** The Regent's own emblem. It never gets further than this. */
export const CROWN: Drawing = [
  [
    [-0.36, -0.2],
    [-0.42, 0.18],
    [-0.2, 0],
    [0, 0.28],
    [0.2, 0],
    [0.42, 0.18],
    [0.36, -0.2],
    [-0.36, -0.2],
  ],
];

/** `count` places at equal distances along the lines. */
export function trace(drawing: Drawing, count: number): Flat[] {
  const edges = drawing.flatMap((line) => line.slice(1).map((to, i) => ({ from: line[i], to })));
  const long = edges.map(({ from, to }) => Math.hypot(to[0] - from[0], to[1] - from[1]));
  const whole = long.reduce((sum, one) => sum + one, 0);
  const places: Flat[] = [];
  let [edge, before] = [0, 0];
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count) * whole;
    while (edge < edges.length - 1 && along > before + long[edge]) before += long[edge++];
    const { from, to } = edges[edge];
    const t = (along - before) / long[edge];
    places.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
  }
  return places;
}
