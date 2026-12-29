import * as THREE from 'three';
import { bridge, bridgePrints } from './ferry-bridge';
import {
  AFT_DOOR,
  BRIDGE,
  BULKHEAD,
  CEILING,
  DECK,
  deckAt,
  deckHalf,
  FLOOR,
  SIDE_DOOR,
  SIDES,
  SILL,
  STAIRS,
  WALL,
} from './ferry-plan';
import { type FerryPrint, ferryPrints } from './ferry-prints';
import { BEAMS, BENCH, type Hang, LAMPS, RIDERS, saloon, saloonPrints } from './ferry-saloon';
import type { Interior } from './interior';
import { SITTING } from './saloon-kit';
import { tubeLight } from './tube-light';
import { block, type Room } from './vehicle-kit';
import { every } from './vehicle-shell';

const DIALS: Partial<Record<FerryPrint, number>> = { compass: 0.1, telegraph: 0.14, weather: 0.11 };

function printed(draw: (hang: Hang) => void): THREE.BufferGeometry[] {
  const made: THREE.BufferGeometry[] = [];
  draw((name, at, turn = [0, 0, 0], size = 1) => {
    const place = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(size, size, size)
    );
    const round = DIALS[name];
    const sheet = round ? ferryPrints.printed(new THREE.CircleGeometry(round, 26), name) : ferryPrints.printSheet(name);
    made.push(sheet.applyMatrix4(place));
  });
  return made;
}

const REACH = 11;
export const FERRY_VIEW = [REACH - 0.4, REACH - 1.4] as const;
const DAYLIGHT = 0xa9a28f;
const lamp = { gap: 0, first: 0 };

export const ferryInterior: Interior = {
  key: 'ferry',
  reach: REACH,
  print: { picture: ferryPrints.picture, gloss: 0.3 },
  parts: [
    {
      light: () =>
        tubeLight(
          [
            {
              at: [0, CEILING - 0.14],
              ...LAMPS,
              span: [LAMPS.first, LAMPS.first + LAMPS.gap],
              colour: 0xffd6a0,
              power: 1.15,
              reach: 1.2,
            },
            { ...lamp, at: [-0.95, SILL + 0.14], span: [0.38, 0.42], colour: 0xff9a4a, power: 0.8, reach: 0.4 },
          ],
          0x5f4f3c,
          [0, 100, 1]
        ),
      daylight: DAYLIGHT,
      build: saloon,
      prints: () => printed(saloonPrints),
    },
    {
      light: () =>
        tubeLight(
          [
            { ...lamp, at: [0.05, 3.3], span: [1.18, 1.26], colour: 0xffc68c, power: 1.2, reach: 1.3 },
            { ...lamp, at: [-0.36, 2.42], span: [1.9, 1.93], colour: 0xffd08a, power: 0.9, reach: 0.34 },
          ],
          0x5a4d3c,
          [0, 100, 1]
        ),
      daylight: DAYLIGHT,
      build: bridge,
      prints: () => printed(bridgePrints),
    },
  ],
};

const SOLE = DECK + 0.02;
const RAIL = 1.5;
const [AFT, FORE] = [-2.5, 3.85];
const OUT = 2.2;
export const GANGWAY = { from: -3.6, to: -2.42 };
/** Its walls count as thinner than they look, or nobody could pass between them and the rail. */
const [HOUSE, WALLS] = [0.86, 0.8];
const NARROW = 1.0;
export const BOW_BENCH = { from: 2.16, to: 2.6, half: 0.62 };

const both = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  SIDES.map((side) => block(side * x0, y0, z0, side * x1, y1, z1));

const foredeck = every(NARROW, FORE - 0.15, 0.15).flatMap((z) => {
  const [half, floor] = [deckHalf(z + 0.15), deckAt(z + 0.075) + 0.01];
  return [
    block(-half - 0.2, -0.3, z, half + 0.2, floor, z + 0.151),
    ...both(half, floor, z, OUT, floor + RAIL, z + 0.151),
  ];
});

const { from: DOOR_FROM, to: DOOR_TO, high: LINTEL } = AFT_DOOR;

export const FERRY_ROOM: Room = {
  bounds: block(-OUT, -0.5, -4.1, 1.46, 4.6, 4.7),
  solids: [
    block(-1.5, -0.3, -3.85, 1.46, SOLE, AFT + 0.05),
    block(-1.7, SOLE, -4.1, 1.46, SOLE + RAIL, -3.7),
    block(-OUT, SOLE, -3.9, -1.37, SOLE + RAIL, -2.4),
    block(1.36, SOLE, -4.1, OUT, SOLE + RAIL, GANGWAY.from),
    ...both(1.16, SOLE, -2.6, OUT, SOLE + RAIL, -2.3),

    block(-1.2, -0.3, -2.61, DOOR_FROM, CEILING, AFT + 0.03),
    block(DOOR_TO, -0.3, -2.61, 1.2, CEILING, AFT + 0.03),
    block(DOOR_FROM, LINTEL, -2.61, DOOR_TO, CEILING, AFT + 0.03),
    block(-1.28, CEILING, -2.76, 1.28, 2.8, BULKHEAD + 0.12),
    block(DOOR_FROM - 0.07, -0.3, AFT, DOOR_TO + 0.07, (SOLE + FLOOR) / 2, AFT + 0.32),
    block(-1.12, -0.3, AFT, -0.36, 1.07, AFT + 0.3),
    block(0.48, -0.3, AFT, 1.12, 1.07, AFT + 0.28),

    block(-1.14, -0.3, AFT, 1.14, FLOOR, STAIRS.foot),
    ...both(WALL, 0, AFT, 1.3, CEILING, BULKHEAD),
    ...BEAMS.map((z) => block(-WALL, CEILING - 0.08, z - 0.035, WALL, CEILING, z + 0.035)),
    ...RIDERS.map(({ side, z }) => block(side * 0.4, FLOOR, z - 0.24, side * WALL, 1.9, z + 0.24)),
    block(STAIRS.to, -0.3, 0.07, 1.14, SILL, BULKHEAD + 0.1),
    block(-1.14, -0.3, STAIRS.foot, STAIRS.from, SILL, BULKHEAD + 0.1),
    ...[1, 2].map((i) =>
      block(STAIRS.from, -0.3, STAIRS.foot + (i - 1) * 0.26, STAIRS.to, FLOOR + i * STAIRS.rise, BULKHEAD)
    ),
    block(STAIRS.to, SILL, BULKHEAD - 0.03, 1.2, 3.6, BULKHEAD + 0.12),
    block(-1.2, SILL, BULKHEAD - 0.03, STAIRS.from, 3.6, BULKHEAD + 0.12),
    block(STAIRS.from, CEILING - 0.035, BULKHEAD - 0.03, STAIRS.to, 3.6, BULKHEAD + 0.13),

    block(-HOUSE, -0.3, BULKHEAD, HOUSE, BRIDGE, 2.15),
    block(0.78, BRIDGE, BULKHEAD, WALLS, 3.6, 2.15),
    block(-WALLS, BRIDGE, BULKHEAD, -0.78, 3.6, SIDE_DOOR.from),
    block(-WALLS, BRIDGE, SIDE_DOOR.to, -0.78, 3.6, 2.15),
    block(-WALLS, BRIDGE, 1.77, WALLS, 3.6, 2.15),
    block(-HOUSE, 3.44, BULKHEAD, HOUSE, 3.6, 2.15),
    block(-0.24, BRIDGE, 1.1, 0.8, 3, 1.8),

    ...both(HOUSE, SOLE, 0.7, OUT, SOLE + RAIL, NARROW),
    block(-1.14, -0.3, 1.18, -HOUSE, 1.05, 1.8),
    ...foredeck,
    block(-OUT, 1, FORE, OUT, 3, 4.7),
  ],
  seats: [
    block(-1.15, SOLE, -3.52, -0.7, SOLE + SITTING, -2.58),
    ...both(BENCH.front, FLOOR, BENCH.from, WALL, FLOOR + SITTING, BENCH.to),
    block(-BOW_BENCH.half, SOLE, BOW_BENCH.from, BOW_BENCH.half, deckAt(BOW_BENCH.from) + SITTING, BOW_BENCH.to),
  ],
  gates: [block(1.32, SOLE, GANGWAY.from - 0.05, OUT, SOLE + RAIL, GANGWAY.to)],
  gait: 'water',
};
