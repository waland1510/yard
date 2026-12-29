import * as THREE from 'three';
import { block, type Entrance, type Room } from '../vehicle-kit';

const UPRIGHT = 1.7;
const ROAD = 0.08;
/** The same as in stroll.ts, or the eyes would not settle at the height of `RIDER`. */
const OVER_HEAD = 0.12;

export const RIDER = new THREE.Vector3(-0.84, 1.53, -1.87);
export const EYES_AT = -0.42;
export const PARKED = { yaw: 0.12, lean: -0.07 };

export const DOCKS = { stands: [-0.18, 0.5, 1.18, 1.86], x: 0.92, bikes: 0.3, turn: 1.02 } as const;
export const TERMINAL = { x: 0.42, z: -1.0 } as const;

const bikeAt = RIDER.z - EYES_AT;
const FRONT = [bikeAt + 0.24, bikeAt + 0.84] as const;
const TAIL = [bikeAt - 0.94, bikeAt - 0.76] as const;
const [LEFT, RIGHT] = [RIDER.x + 0.23, RIDER.x - 0.15];
/** At least 0.4 m round the bike, because the street lets nobody come any closer to it. */
const BOUNDS = { x: [-1.42, -0.2], z: [-2.5, -1.02] } as const;
const HELD = 0.2;

const bike = (z: readonly [number, number], high: number) => block(RIGHT, 0, z[0], LEFT, high, z[1]);
const floor = block(BOUNDS.x[0] - 0.3, -0.12, BOUNDS.z[0] - 0.3, BOUNDS.x[1] + 0.3, ROAD, BOUNDS.z[1] + 0.3);

function around({ x, z }: THREE.Vector3): THREE.Box3[] {
  const { min, max } = floor;
  return [
    block(min.x, ROAD, min.z, x - HELD, 2.2, max.z),
    block(x + HELD, ROAD, min.z, max.x, 2.2, max.z),
    block(x - HELD, ROAD, min.z, x + HELD, 2.2, z - HELD),
    block(x - HELD, ROAD, z + HELD, x + HELD, 2.2, max.z),
  ];
}

export const BIKE_ROOM: Room = {
  bounds: block(BOUNDS.x[0], -0.1, BOUNDS.z[0], BOUNDS.x[1], 2.4, BOUNDS.z[1]),
  solids: [floor, bike(FRONT, 1.2), bike(TAIL, 0.9)],
  seats: [block(RIDER.x - 0.27, 0, RIDER.z - 0.3, RIDER.x + 0.27, RIDER.y + OVER_HEAD, RIDER.z + 0.46)],
  gates: around(RIDER),
  gait: 'cycle',
};

const BESIDE = 0.62;
const eyes = (x: number, z: number) => new THREE.Vector3(x, UPRIGHT, z);
const sideOf = ({ x, z }: THREE.Vector3) => (x < RIDER.x || (z > 0 && x < 1.2) ? -1 : 1);

export const BIKE_ENTRANCE: Entrance = {
  way(from) {
    const side = sideOf(from);
    const beside = eyes(RIDER.x + side * BESIDE, RIDER.z);
    if (side < 0) return from.x > -1.3 && from.z > 0 ? [eyes(-1.5, Math.min(from.z, 2.7)), beside] : [beside];
    return from.z > -1.5 ? [eyes(0.95, -1.8), beside] : [beside];
  },
  inside: (from) => [new THREE.Vector3(RIDER.x + sideOf(from) * 0.3, 1.64, RIDER.z), RIDER.clone()],
  within: block(RIDER.x - 0.45, 0, RIDER.z - 0.45, RIDER.x + 0.45, 2.4, RIDER.z + 0.45),
  // A centimetre inside the 0.2 m squares of footing.ts, or they would fill the next ones too.
  solids: [
    block(0.21, 0, -1.19, 0.79, 2, -0.81),
    block(-0.39, 0, -0.79, 1.19, 1.1, 2.19),
    block(-0.99, 0, -1.19, -0.61, 1.1, -0.61),
    block(-0.99, 0, -2.39, -0.61, 0.9, -2.21),
  ],
};
