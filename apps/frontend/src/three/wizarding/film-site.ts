import * as THREE from 'three';
import type { Clearing } from '../city-look';
import { makeRng, pickFloat } from '../rng';

export const GROUND = 0x1a1a24;

/** Seen north-west of nearly every stop, which is where the film looks first. */
export const CASTLE = { x: -66, z: -45, turn: 0.98 };
export const LAKE = { x: -67, z: -44, wide: 12.6, deep: 12.4 };

export const RAIL_HEIGHT = 2.2;
/** From the castle, along the north edge of the town and away into the trees. */
export const TRACK = new THREE.CatmullRomCurve3(
  [
    [-63.2, -48],
    [-54, -51],
    [-42, -52],
    [-28, -50.5],
    [-10, -49],
    [12, -49.5],
    [34, -48],
    [56, -49],
    [76, -55],
    [98, -68],
    [116, -84],
  ].map(([x, z]) => new THREE.Vector3(x, RAIL_HEIGHT, z))
);

export const COMMON: Clearing = { x: -34.5, z: 1, radius: 4.3 };
export const LAIR: Clearing = { x: 45, z: -19.5, radius: 3.3 };
export const OBSERVATORY: Clearing = { x: 10, z: 27, radius: 3.1 };
export const CAULDRON: Clearing = { x: -28.5, z: 13.5, radius: 3.4 };

export const ABBEY: Clearing = { x: 0, z: 13, radius: 3 };
export const CLOCK: Clearing = { x: 10, z: -2, radius: 3 };
export const FORTRESS: Clearing = { x: 28, z: 10, radius: 2.5 };
export const MARKET: Clearing = { x: 25, z: 23, radius: 3.1 };
export const WANDS: Clearing = { x: -10, z: -17, radius: 2.4 };
export const GLASSHOUSE: Clearing = { x: 45, z: 7, radius: 3.4 };
export const LANDMARKS: readonly Clearing[] = [
  COMMON,
  LAIR,
  OBSERVATORY,
  CAULDRON,
  ABBEY,
  CLOCK,
  FORTRESS,
  MARKET,
  WANDS,
  GLASSHOUSE,
];

const railside = () => {
  const steps = Math.round(TRACK.getLength() / 1.4);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const { x, z } = TRACK.getPointAt(i / steps);
    return { x, z, radius: 0.95 };
  });
};

/** Everything outside the town, in rounds that leave it a ragged edge. */
export const WOODS: readonly Clearing[] = (() => {
  const rng = makeRng(0x30d);
  const rounds: Clearing[] = [];
  for (let x = -120; x <= 120; x += 12) {
    for (let z = -102; z <= 102; z += 12) {
      if (Math.abs(x) < 76 && Math.abs(z) < 62) continue;
      rounds.push({ x: x + pickFloat(rng, -1.5, 1.5), z: z + pickFloat(rng, -1.5, 1.5), radius: 9.6 });
    }
  }
  return rounds;
})();

export const CLEARINGS: readonly Clearing[] = [
  { x: LAKE.x, z: LAKE.z, radius: LAKE.wide + 0.7 },
  ...LANDMARKS,
  ...WOODS,
  ...railside(),
];
