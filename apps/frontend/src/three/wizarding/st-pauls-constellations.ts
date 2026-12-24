export type Spot = readonly [x: number, y: number];

interface Constellation {
  stars: readonly Spot[];
  /** Pairs of places in `stars`. */
  lines: readonly Spot[];
}

const HAT: Constellation = {
  stars: [
    [-3, 0],
    [3, 0.2],
    [-1.4, 0.7],
    [1.5, 0.8],
    [-0.7, 2.6],
    [0.8, 2.9],
    [0.6, 4.6],
    [2, 5.2],
  ],
  lines: [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [2, 4],
    [3, 5],
    [4, 6],
    [5, 7],
    [6, 7],
  ],
};
const BROOM: Constellation = {
  stars: [
    [-3.4, 0],
    [-1, 1.5],
    [1, 2.8],
    [2.2, 2.5],
    [3.7, 3.2],
    [3.4, 4.4],
    [1.5, 4],
  ],
  lines: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 2],
    [2, 4],
    [2, 5],
  ],
};
const OWL: Constellation = {
  stars: [
    [-1.5, 5],
    [1.5, 5],
    [-0.6, 4],
    [0.6, 4],
    [0, 3.4],
    [-1.9, 2.4],
    [1.9, 2.4],
    [-0.8, 0],
    [0.8, 0],
  ],
  lines: [
    [0, 2],
    [2, 4],
    [4, 3],
    [3, 1],
    [0, 5],
    [1, 6],
    [5, 7],
    [6, 8],
    [7, 8],
  ],
};
const KEY: Constellation = {
  stars: [
    [0, 5.4],
    [1.2, 4.4],
    [0, 3.4],
    [-1.2, 4.4],
    [0, 0],
    [1.3, 0],
    [0, 1.1],
    [1, 1.1],
  ],
  lines: [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [2, 6],
    [6, 4],
    [4, 5],
    [6, 7],
  ],
};
export const FIGURES = [HAT, OWL, BROOM, KEY];
