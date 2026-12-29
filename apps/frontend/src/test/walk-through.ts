import type * as THREE from 'three';
import type { Footing } from '../three/footing';
import { createRoomFooting } from '../three/room-footing';
import { createStroll } from '../three/stroll';
import type { Room } from '../three/vehicle-kit';

const STEP = 0.02;
const LONGEST = 6 / STEP;

export type Places = readonly (readonly [x: number, z: number])[];

export interface Stop {
  eye: THREE.Vector3;
  off: number;
}

export const walkThrough = (room: Room, start: THREE.Vector3, places: Places) =>
  walkOver(createRoomFooting(room.solids, room.seats), start, places);

export function walkOver(footing: Footing, start: THREE.Vector3, places: Places): Stop[] {
  const eye = start.clone();
  const stroll = createStroll({
    eye,
    getFooting: () => footing,
    getState: () => 'aboard',
    turnBy: () => undefined,
    isSteady: () => true,
  });
  const seen = places.map(([x, z]) => {
    const off = () => Math.hypot(x - eye.x, z - eye.z);
    for (let i = 0; i < LONGEST && off() > 0.06; i++) {
      stroll.steer(Math.min(0.9, off() * 3), 0);
      stroll.tick(STEP, Math.atan2(eye.x - x, eye.z - z));
    }
    stroll.steer(0, 0);
    for (let i = 0; i < 1 / STEP; i++) stroll.tick(STEP, 0);
    return { eye: eye.clone(), off: off() };
  });
  stroll.detach();
  return seen;
}
