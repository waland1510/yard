import * as THREE from 'three';
import type { Clearing } from '../city-look';

/** Every sight stands on ground that no road, stop or river touches. */
export const SITES = {
  residence: { x: 0, z: 12.8, radius: 3.4 },
  parade: { x: -28, z: 14.4, radius: 5.5 },
  maze: { x: -35.2, z: 1.6, radius: 4.9 },
  screens: { x: 45.6, z: 7.2, radius: 4.5 },
  amphitheatre: { x: 45.6, z: -19.2, radius: 4 },
  sundial: { x: -16, z: 7.2, radius: 3.2 },
  needle: { x: 10.4, z: 25.6, radius: 3.1 },
  cascade: { x: 0, z: -32.8, radius: 3 },
  mast: { x: -8.8, z: -45.6, radius: 6 },
  mint: { x: -32, z: -34.4, radius: 4.4 },
  bells: { x: 24.8, z: 23.2, radius: 3.2 },
  pavilion: { x: 10.4, z: -1.6, radius: 3.1 },
} as const satisfies Record<string, Clearing>;

export type Site = keyof typeof SITES;

/** The snow globe stands outside the town, in the direction the film looks first. */
export const GLOBE = { x: -65, z: -47, radius: 13 } as const;

/** The dam closes the valley where the river comes in. */
export const DAM = { x: -80, z: 38, radius: 9.5 } as const;

export const RAIL_HEIGHT = 2.1;
/** Once round the town, and through the mountain in the north-east. */
export const RING_LINE = new THREE.CatmullRomCurve3(
  [
    [66, 0],
    [65, 24],
    [58, 42],
    [38, 48.5],
    [10, 50],
    [-22, 49.5],
    [-48, 48],
    [-62, 39],
    [-65, 18],
    [-64, -8],
    [-58, -26],
    [-52, -43],
    [-34, -46.5],
    [-20, -53.5],
    [2, -54],
    [18, -47.5],
    [40, -47.5],
    [58, -45],
    [70, -37],
    [71.5, -22],
  ].map(([x, z]) => new THREE.Vector3(x, RAIL_HEIGHT, z)),
  true
);

/** Where the ring line is inside the mountain, in shares of its length. */
export const TUNNEL = [0.862, 0.922] as const;

/** The promenades run round the residence. */
export const RINGS = [13, 25, 36.5] as const;
export const RING_WIDTH = 0.52;

/** The hill it goes through. */
export const SPUR = { x: 71, z: -36, radius: 11.5 } as const;

const MARGIN = 0.3;
const HALF = { x: 118, z: 98 };

const along = (steps: number, at: (share: number) => { x: number; z: number }, radius: number): Clearing[] =>
  Array.from({ length: steps }, (_, i) => {
    const { x, z } = at(i / steps);
    return { x, z, radius };
  });

/** How far out of town a place is: 1 is where the mountains begin. */
export const outOfTown = (x: number, z: number) =>
  Math.hypot(Math.abs(x / 84) ** 1.5, Math.abs(z / 66) ** 1.5) ** (2 / 3);

const mountains = (): Clearing[] => {
  const rounds: Clearing[] = [];
  for (let x = -HALF.x; x <= HALF.x; x += 8)
    for (let z = -HALF.z; z <= HALF.z; z += 8) if (outOfTown(x, z) > 1.04) rounds.push({ x, z, radius: 6 });
  return rounds;
};

export const CLEARINGS: readonly Clearing[] = [
  ...Object.values(SITES).map(({ x, z, radius }) => ({ x, z, radius: radius + MARGIN })),
  { x: GLOBE.x, z: GLOBE.z, radius: GLOBE.radius + 1 },
  { x: DAM.x, z: DAM.z, radius: DAM.radius },
  ...RINGS.flatMap((radius) =>
    along(
      Math.round((Math.PI * 2 * radius) / 0.9),
      (share) => ({
        x: SITES.residence.x + Math.cos(share * Math.PI * 2) * radius,
        z: SITES.residence.z + Math.sin(share * Math.PI * 2) * radius,
      }),
      0.5
    )
  ),
  SPUR,
  ...along(300, (share) => RING_LINE.getPointAt(share), 0.9),
  ...mountains(),
];
