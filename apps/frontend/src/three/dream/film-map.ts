import * as THREE from 'three';
import type { Clearing } from '../city-look';

/** Radius of the painted evening behind the sea, round the middle of the board. */
export const BACKDROP = 128;

/** The shoreline from the north-east, past the river's mouth, to the south-west. The sea lies to its right. */
export const COAST = new THREE.CatmullRomCurve3(
  [
    [114, -58],
    [92, -58],
    [66, -54],
    [44, -50],
    [26, -52.5],
    [8, -48.5],
    [-12, -50.5],
    [-30, -48.5],
    [-46, -50.5],
    [-58, -47.5],
    [-64.5, -38],
    [-62.5, -24],
    [-66, -10],
    [-63.5, 4],
    [-66.5, 18],
    [-66, 30],
    [-68, 37],
    [-66, 45],
    [-70, 58],
    [-82, 74],
    [-100, 80],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z))
);

/** A place on the shore and, with `out`, that far out at sea. */
export function offshore(share: number, out: number): THREE.Vector3 {
  const at = COAST.getPointAt(share);
  const along = COAST.getTangentAt(share);
  return at.add(new THREE.Vector3(-along.z, 0, along.x).normalize().multiplyScalar(out));
}

const SAND = 1.1;

function seaClearings(): Clearing[] {
  const rows: readonly (readonly [count: number, radius: number, out: number])[] = [
    [44, 9, 9 - SAND],
    [22, 17, 24],
    [13, 28, 55],
  ];
  const shore = rows.flatMap(([count, radius, out]) =>
    Array.from({ length: count }, (_, i) => {
      const { x, z } = offshore(i / (count - 1), out);
      return { x, z, radius };
    })
  );
  return [...shore, { x: -78, z: -56, radius: 14 }, { x: -98, z: -73, radius: 30 }, { x: -75, z: -92, radius: 12 }];
}

/** Every toy stands beside the stop it belongs to, on ground that no road, stop or river touches. */
export const SITES = {
  castle: { x: 27.8, z: 10.2, radius: 2.55 },
  cake: { x: 9.4, z: 18.6, radius: 2.95 },
  lipsticks: { x: -33.5, z: 42.4, radius: 3.6 },
  clock: { x: 13.3, z: 6.6, radius: 1.5 },
  crown: { x: 12.2, z: -3.4, radius: 1.15 },
  pig: { x: -6.8, z: 19, radius: 1.3 },
  stiletto: { x: 17.4, z: -10.6, radius: 1.7 },
  teapot: { x: 33.5, z: 42.4, radius: 3.6 },
  cupcake: { x: -12.2, z: -43, radius: 3.4 },
  gelato: { x: 27.4, z: -6.2, radius: 1.3 },
  disco: { x: 16.5, z: -38.4, radius: 3.3 },
  perfume: { x: 10.2, z: 28.4, radius: 3 },
  dancer: { x: 32.4, z: -10.5, radius: 1.7 },
  dollsHouse: { x: -17.6, z: -5.6, radius: 1.7 },
  carousel: { x: -16.2, z: 6.8, radius: 3.1 },
  heart: { x: -27.4, z: -15.2, radius: 1.3 },
  hat: { x: 5, z: -28.2, radius: 2.8 },
  lido: { x: 25.2, z: 23.2, radius: 3.1 },
  fan: { x: 27.6, z: -15.4, radius: 1.5 },
  flowers: { x: 37, z: -10.8, radius: 1.5 },
  star: { x: 42.4, z: -10.4, radius: 1.5 },
  dinosaur: { x: -47.6, z: 1.8, radius: 3.7 },
  cat: { x: 0.2, z: 13.4, radius: 3.3 },
} as const satisfies Record<string, Clearing>;

export type Site = keyof typeof SITES;

const MARGIN = 0.3;

export const CLEARINGS: readonly Clearing[] = [
  ...Object.values(SITES).map(({ x, z, radius }) => ({ x, z, radius: radius + MARGIN })),
  ...seaClearings(),
];
