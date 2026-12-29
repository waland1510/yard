import { type Shade, type StreetKit, shade } from './street-kit';

type Spot = readonly [x: number, z: number];

/** Its front looks to the right of whoever walks from one end to the other. */
export function curtain(
  kit: StreetKit,
  colour: Shade,
  from: Spot,
  to: Spot,
  [low, high]: Spot,
  each = 0.14,
  deep = 0.04
) {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dz);
  const folds = Math.max(2, Math.round(long / each));
  const at = (i: number): Spot => {
    const out = ((i % 2 ? 0.5 : -0.5) * deep) / long;
    return [from[0] + (dx * i) / folds - dz * out, from[1] + (dz * i) / folds + dx * out];
  };
  for (let i = 0; i < folds; i++) {
    const [[x0, z0], [x1, z1]] = [at(i), at(i + 1)];
    const tone = shade(colour)
      .clone()
      .multiplyScalar(i % 2 ? 0.72 : 1);
    const foot = tone.clone().multiplyScalar(0.7);
    kit.sheet('solid', foot, [x0, low, z0], [x1 - x0, 0, z1 - z0], [0, high - low, 0], tone);
  }
}
